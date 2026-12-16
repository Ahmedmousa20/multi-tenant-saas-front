import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, Subject, takeUntil } from 'rxjs';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';
import { ActivityLogService } from '@/services/merchant/activity-log.service';
import { ActivityLogEntry, ActivityLogFilter } from '@/models/merchant/insights/merchant-insights';
import { getOrderStatusLabelKey } from '@/constants/order-status';

// The actions the API records (ActivityActions on the back end)
export const ACTIVITY_ACTIONS = [
  'login',
  'order_created',
  'order_edited',
  'order_status_changed',
  'order_collection_changed',
  'order_deleted',
  'product_created',
  'product_edited',
  'product_archived',
  'product_restored',
  'user_created',
  'user_edited',
  'user_activated',
  'user_deactivated',
  'user_deleted',
  'shipping_settings_changed',
] as const;

const ACTION_ICONS: Record<string, string> = {
  login: 'pi-sign-in',
  order_created: 'pi-plus-circle',
  order_edited: 'pi-pencil',
  order_status_changed: 'pi-sync',
  order_delivered: 'pi-check-circle',
  order_collection_changed: 'pi-wallet',
  order_deleted: 'pi-trash',
  product_created: 'pi-box',
  product_edited: 'pi-pencil',
  product_archived: 'pi-inbox',
  product_restored: 'pi-replay',
  user_created: 'pi-user-plus',
  user_edited: 'pi-user-edit',
  user_activated: 'pi-user',
  user_deactivated: 'pi-user-minus',
  user_deleted: 'pi-user-minus',
  shipping_settings_changed: 'pi-truck',
};

interface DetailRow {
  key: string;
  value: string;
  isStatus: boolean;
}

@Component({
  selector: 'app-activity-log',
  imports: [FormsModule, RouterModule, TranslateModule, DatePipe, PageHeaderComponent],
  templateUrl: './activity-log.component.html',
  styleUrl: './activity-log.component.scss',
})
export class ActivityLogComponent implements OnInit, OnDestroy {
  private service = inject(ActivityLogService);
  private destroy$ = new Subject<void>();

  readonly actions = ACTIVITY_ACTIONS;
  readonly pageSize = 30;
  filter: ActivityLogFilter = { search: '', action: '', date_from: '', date_to: '' };
  entries: ActivityLogEntry[] = [];
  page = 1;
  totalItems = 0;
  totalPages = 0;
  loading = false;
  loadFailed = false;
  expandedId: number | null = null;
  private detailCache = new Map<number, DetailRow[]>();

  ngOnInit(): void {
    this.load(true);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get hasMore(): boolean {
    return this.page < this.totalPages;
  }

  get hasFilter(): boolean {
    return Object.values(this.filter).some((value) => !!value);
  }

  apply(): void {
    this.load(true);
  }

  clear(): void {
    this.filter = { search: '', action: '', date_from: '', date_to: '' };
    this.load(true);
  }

  loadMore(): void {
    if (!this.hasMore || this.loading) return;
    this.page++;
    this.load(false);
  }

  load(reset: boolean): void {
    if (reset) {
      this.page = 1;
      this.expandedId = null;
    }
    this.loading = true;
    this.loadFailed = false;
    this.service
      .list(this.filter, this.page, this.pageSize)
      .pipe(finalize(() => (this.loading = false)), takeUntil(this.destroy$))
      .subscribe({
        next: (page) => {
          this.entries = reset ? page.list : [...this.entries, ...page.list];
          this.totalItems = page.pagination_info.total_items;
          this.totalPages = page.pagination_info.total_pages;
        },
        error: () => {
          this.loadFailed = true;
          if (!reset) this.page--;
        },
      });
  }

  icon(entry: ActivityLogEntry): string {
    return ACTION_ICONS[entry.action] ?? 'pi-history';
  }

  actionKey(action: string): string {
    return 'ACTIVITY.ACTION_' + action.toUpperCase();
  }

  statusKey(status: string): string {
    return getOrderStatusLabelKey(status);
  }

  toggle(entry: ActivityLogEntry): void {
    this.expandedId = this.expandedId === entry.id ? null : entry.id;
  }

  details(entry: ActivityLogEntry): DetailRow[] {
    if (!entry.details) return [];
    const cached = this.detailCache.get(entry.id);
    if (cached) return cached;
    let rows: DetailRow[] = [];
    try {
      const parsed = JSON.parse(entry.details) as Record<string, unknown>;
      const isStatusChange = entry.action === 'order_status_changed';
      rows = Object.entries(parsed)
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([key, value]) => ({
          key,
          value: typeof value === 'object' ? JSON.stringify(value) : String(value),
          isStatus: isStatusChange && (key === 'from' || key === 'to'),
        }));
    } catch {
      rows = [{ key: 'raw', value: entry.details, isStatus: false }];
    }
    this.detailCache.set(entry.id, rows);
    return rows;
  }

  detailLabelKey(key: string): string {
    return 'ACTIVITY.DETAIL_' + key.toUpperCase();
  }
}
