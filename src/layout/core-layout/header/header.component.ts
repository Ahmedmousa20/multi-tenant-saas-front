import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { Popover } from 'primeng/popover';
import { Subscription } from 'rxjs';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { ROLES_ENUM, STORE_ROLES } from '@/enums/roles-enum';
import { LanguageService } from '@/services/shared/language.service';
import { SharedService } from '@/services/shared.service';
import { AuthService } from '@/services/auth/auth.service';
import { NotificationService } from '@/services/merchant/notification.service';
import { AppearanceService, BRAND_PRESETS } from '@/services/shared/appearance.service';
import { storefrontUrl as buildStorefrontUrl } from '@/utils/store-url';
import { ORDER_STATUS } from '@/constants/order-status';

@Component({
  selector: 'app-header',
  imports: [TranslatePipe, RouterLink, Menu, Popover, DecimalPipe, DatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent implements OnInit, OnDestroy {
  languageService = inject(LanguageService);
  sharedService = inject(SharedService);
  authService = inject(AuthService);
  appearance = inject(AppearanceService);
  notifications = inject(NotificationService);
  private translate = inject(TranslateService);
  private router = inject(Router);
  private subscriptions = new Subscription();

  readonly brandPresets = BRAND_PRESETS;
  readonly newOrdersParams = { tab: ORDER_STATUS.NEW };
  // Orders still "new", updated live by the storefront (null until the first answer)
  unread: number | null = null;
  userMenu: MenuItem[] = [];

  ngOnInit(): void {
    this.appearance.restore();
    this.buildUserMenu();
    this.subscriptions.add(this.translate.onLangChange.subscribe(() => this.buildUserMenu()));

    // Every account of the store (administrator and staff) hears about storefront orders at once
    if (this.isStoreUser) {
      const user = this.authService.getUser().value;
      this.notifications.start(`${user?.tenant_id ?? ''}:${user?.user_name ?? ''}`);
      this.subscriptions.add(this.notifications.unread$.subscribe((count) => (this.unread = count)));
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.notifications.stop();
  }

  get isArabic(): boolean {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
  }

  get isStoreUser(): boolean {
    return STORE_ROLES.some((role) => this.authService.hasRole(role));
  }

  get name(): string {
    return this.authService.getUser().value?.user_name ?? '';
  }

  get initial(): string {
    return (this.name.trim()[0] ?? '?').toUpperCase();
  }

  get roleLabel(): string {
    if (this.authService.hasRole(ROLES_ENUM.PlatformOwner)) return 'HEADER.ROLE_PLATFORM_OWNER';
    if (this.authService.hasRole(ROLES_ENUM.Merchant)) return 'HEADER.ROLE_MERCHANT';
    return 'HEADER.ROLE_STAFF';
  }

  // The public storefront (store administrator only, like the side menu link)
  get storefrontUrl(): string | null {
    if (!this.authService.hasRole(ROLES_ENUM.Merchant)) return null;
    const subdomain = this.authService.getUser().value?.subdomain;
    return subdomain ? buildStorefrontUrl(subdomain) : null;
  }

  get unreadLabel(): string {
    return this.unread !== null && this.unread > 99 ? '99+' : `${this.unread ?? ''}`;
  }

  // "just now", "5 minutes ago", "2 hours ago"... in the dashboard's language
  timeAgo(iso: string): string {
    const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000);
    if (Number.isNaN(seconds)) return '';
    const format = new Intl.RelativeTimeFormat(this.isArabic ? 'ar-EG-u-nu-latn' : 'en', { numeric: 'auto' });
    const abs = Math.abs(seconds);
    if (abs < 45) return format.format(0, 'second');
    if (abs < 3600) return format.format(Math.round(seconds / 60), 'minute');
    if (abs < 86400) return format.format(Math.round(seconds / 3600), 'hour');
    return format.format(Math.round(seconds / 86400), 'day');
  }

  // Opening the bell clears its number; the next storefront order counts from one again
  openBell(event: Event, panel: Popover): void {
    panel.toggle(event);
    this.notifications.loadRecent();
    this.notifications.markSeen();
  }

  // Arabic <-> English (the language button of the top bar)
  toggleLanguage(): void {
    this.languageService.setLanguage(this.isArabic ? LANGUAGE_ENUM.ENGLISH : LANGUAGE_ENUM.ARABIC);
  }

  toggleDark(): void {
    this.appearance.toggleDark();
    this.buildUserMenu();
  }

  toggleSideMenu(): void {
    this.sharedService.toggleSideMenu();
  }

  private buildUserMenu(): void {
    const t = (key: string) => this.translate.instant(key);
    // On phones the language and theme buttons leave the top bar and live here (.phone-only)
    const items: MenuItem[] = [
      {
        label: this.isArabic ? 'English' : 'العربية',
        icon: 'pi pi-language',
        styleClass: 'phone-only',
        command: () => this.toggleLanguage(),
      },
      {
        label: t(this.appearance.dark ? 'HEADER.LIGHT_MODE' : 'HEADER.DARK_MODE'),
        icon: this.appearance.dark ? 'pi pi-sun' : 'pi pi-moon',
        styleClass: 'phone-only',
        command: () => this.toggleDark(),
      },
      { separator: true, styleClass: 'phone-only' },
    ];
    if (this.isStoreUser) {
      items.push({ label: t('HEADER.PROFILE'), icon: 'pi pi-user', command: () => this.router.navigate(['/admin/account']) });
    }
    if (items.length) items.push({ separator: true });
    items.push(
      {
        label: t('COMMON.LOG_OUT'),
        icon: 'pi pi-sign-out',
        styleClass: 'logout-item',
        // The auth interceptor clears the user and opens the login page when the call succeeds
        command: () => this.authService.logout().subscribe({ error: () => {} }),
      },
    );
    this.userMenu = items;
  }
}
