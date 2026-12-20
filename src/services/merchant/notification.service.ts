import { HttpClient, HttpParams } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject, Injectable, NgZone, OnDestroy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { BehaviorSubject, filter, fromEvent, Subject, Subscription } from 'rxjs';
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';

// A storefront order, as the API pushes it (SignalR, NotificationsHub on the API)
export interface OrderNotification {
  order_id: number;
  order_number: number;
  customer_name: string;
  product_name: string;
  quantity: number;
  total_amount: number;
  created_at: string;
}

// When the hub refuses the connection (signed out, suspended store) or automatic reconnect gives up, try again after this long
const RETRY_AFTER_CLOSED_MS = 30_000;
// The bell panel keeps this many of the latest orders
const RECENT_LIMIT = 10;
// When this user last opened the bell, per user (and store) in this browser
const LAST_SEEN_KEY = 'notifications.lastSeen.';

// The bell of the dashboard top bar: the new orders placed since the user last opened the bell.
// Opening it clears the number; each order a customer places on the store's website adds one, live, over SignalR.
// The connection reconnects by itself after a network drop.
@Injectable({
  providedIn: 'root',
})
export class NotificationService implements OnDestroy {
  private http = inject(HttpClient);
  private urlService = inject(UrlService);
  private router = inject(Router);
  private zone = inject(NgZone);
  private translate = inject(TranslateService);
  private messageService = inject(MessageService);
  private document = inject(DOCUMENT);

  // null until the first answer
  readonly unread$ = new BehaviorSubject<number | null>(null);
  // Every new storefront order (the orders page reloads its list on it)
  readonly newOrder$ = new Subject<OrderNotification>();
  // The latest orders still waiting in the "new" status (from the server, plus those heard live), newest first
  recent: OrderNotification[] = [];

  private connection?: HubConnection;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private subscriptions = new Subscription();
  private started = false;
  private storageKey = '';
  // ISO time the bell was last opened; null: never, so every order still "new" counts
  private lastSeen: string | null = null;
  // Bumped when the bell is opened: a count asked for before that is out of date
  private seenVersion = 0;

  private get baseUrl(): string {
    return this.urlService.URLS.NOTIFICATIONS;
  }

  // The SignalR hub of the API (NotificationsHub.Path): /api/hubs/notifications
  private get hubUrl(): string {
    return `${this.urlService.URLS.BASE_URL}/hubs/notifications`;
  }

  // userKey: tenant and user, so each account of this browser has its own "last opened"
  start(userKey: string): void {
    if (this.started) return;
    this.started = true;
    this.storageKey = LAST_SEEN_KEY + userKey;
    this.lastSeen = this.readLastSeen();
    this.refreshCount();
    this.loadRecent();
    // The bell opened in another tab clears it here too
    this.subscriptions.add(
      fromEvent<StorageEvent>(window, 'storage')
        .pipe(filter((event) => event.key === this.storageKey))
        .subscribe(() => this.zone.run(() => {
          this.lastSeen = this.readLastSeen();
          this.seenVersion++;
          this.refreshCount();
        })),
    );
    this.connect();
    // A tab in the background keeps its connection (a WebSocket does not take one of the browser's 6 HTTP
    // connections per site). Browsers may still slow its timers down, so on its return read the count again.
    this.subscriptions.add(
      fromEvent(this.document, 'visibilitychange').subscribe(() => {
        if (this.document.visibilityState === 'hidden') return;
        this.refreshCount();
        if (!this.connection) this.connect();
      }),
    );
    // Opening or changing an order changes the number of new ones: ask again after every page change
    this.subscriptions.add(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.refreshCount()),
    );
  }

  stop(): void {
    this.started = false;
    this.disconnect();
    this.recent = [];
    this.subscriptions.unsubscribe();
    this.subscriptions = new Subscription();
  }

  private disconnect(): void {
    clearTimeout(this.retryTimer);
    const connection = this.connection;
    this.connection = undefined;
    connection?.stop().catch(() => {});
  }

  ngOnDestroy(): void {
    this.stop();
  }

  refreshCount(): void {
    const version = this.seenVersion;
    const params = this.lastSeen ? new HttpParams().set('since', this.lastSeen) : undefined;
    this.http
      .get<SingleResponseData<{ count: number }>>(`${this.baseUrl}/new-orders-count`, { params, withCredentials: true })
      .subscribe({
        next: (response) => {
          if (version === this.seenVersion) this.unread$.next(response.data.count);
        },
        error: () => {},
      });
  }

  // The bell panel's list: the latest new orders from the server (also those placed before this page was opened)
  loadRecent(): void {
    const params = new HttpParams().set('take', RECENT_LIMIT);
    this.http
      .get<SingleResponseData<OrderNotification[]>>(`${this.baseUrl}/recent`, { params, withCredentials: true })
      .subscribe({
        next: (response) => {
          const fromServer = response.data ?? [];
          // An order heard live while the list was on its way stays in it
          const live = this.recent.filter((item) => !fromServer.some((other) => other.order_id === item.order_id));
          this.recent = [...live, ...fromServer]
            .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
            .slice(0, RECENT_LIMIT);
        },
        error: () => {},
      });
  }

  // The user opened the bell: the number starts again from zero
  markSeen(): void {
    this.lastSeen = new Date().toISOString();
    this.seenVersion++;
    this.unread$.next(0);
    try {
      localStorage.setItem(this.storageKey, this.lastSeen);
    } catch {
      // Private mode: remembered until the page is closed
    }
  }

  private readLastSeen(): string | null {
    try {
      const value = localStorage.getItem(this.storageKey);
      return value && !Number.isNaN(Date.parse(value)) ? value : null;
    } catch {
      return null;
    }
  }

  private connect(): void {
    if (!this.started || this.connection) return;

    // Outside Angular: the open connection and its timers must not keep the app "unstable"
    this.zone.runOutsideAngular(() => {
      const connection = new HubConnectionBuilder()
        // The session cookie goes with the request, as with every other API call
        .withUrl(this.hubUrl, { withCredentials: true })
        // After a network drop: try again at once, then after 2, 10 and 30 seconds
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Warning)
        .build();
      this.connection = connection;

      connection.on('order', (notification: OrderNotification) => this.zone.run(() => this.onOrder(notification)));

      // An order may have arrived while the connection was down
      connection.onreconnected(() => this.zone.run(() => this.refreshCount()));

      // Automatic reconnect gave up (or the server closed the connection): start again later
      connection.onclose(() => {
        if (this.connection !== connection) return;
        this.connection = undefined;
        this.retryLater();
      });

      connection
        .start()
        .then(() => this.zone.run(() => this.refreshCount()))
        .catch(() => {
          // Refused (signed out, suspended store) or the server is not reachable
          if (this.connection !== connection) return;
          this.connection = undefined;
          this.retryLater();
        });
    });
  }

  private retryLater(): void {
    clearTimeout(this.retryTimer);
    if (!this.started) return;
    this.retryTimer = setTimeout(() => this.connect(), RETRY_AFTER_CLOSED_MS);
  }

  private onOrder(notification: OrderNotification): void {
    this.unread$.next((this.unread$.value ?? 0) + 1);
    this.recent = [notification, ...this.recent.filter((item) => item.order_id !== notification.order_id)].slice(0, RECENT_LIMIT);
    this.newOrder$.next(notification);
    this.messageService.add({
      severity: 'info',
      summary: this.translate.instant('HEADER.NEW_ORDER_TITLE', { number: notification.order_number }),
      detail: this.translate.instant('HEADER.NEW_ORDER_DETAIL', {
        customer: notification.customer_name,
        quantity: notification.quantity,
        product: notification.product_name,
        total: notification.total_amount.toLocaleString(),
      }),
      life: 8000,
    });
  }
}
