import { SharedService } from '@/services/shared.service';
import { Component, ElementRef, inject, OnDestroy, OnInit, viewChild } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { Subscription } from 'rxjs';
import { AuthService } from '@/services/auth/auth.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ROLES_ENUM, STORE_ROLES } from '@/enums/roles-enum';
import { StoreInfoService } from '@/services/store/store-info.service';
import { storefrontUrl as buildStorefrontUrl } from '@/utils/store-url';

@Component({
  selector: 'app-side-menu',
  standalone: true,
  imports: [RouterModule, TranslatePipe, CdkTrapFocus],
  templateUrl: './side-menu.component.html',
  styleUrl: './side-menu.component.scss',
})
export class SideMenuComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  sharedService = inject(SharedService);
  storeInfoService = inject(StoreInfoService);
  sidebarVisible = true;
  // Desktop only: the sidebar shrinks to an icon rail instead of closing
  collapsed = false;
  isMobile = false;
  private closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');
  private menuTrigger?: HTMLElement;
  private toggleSubscription!: Subscription;

  // Every item lists the roles that see it
  private allMenuItems: MenuItem[] = [
    {
      label: 'SIDE_MENU.TENANTS',
      icon: 'pi pi-shop',
      routerLink: ['/tenants'],
      roles: [ROLES_ENUM.PlatformOwner],
    },
    {
      label: 'SIDE_MENU.DASHBOARD',
      icon: 'pi pi-home',
      routerLink: ['/admin/dashboard'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.ORDERS',
      icon: 'pi pi-shopping-bag',
      routerLink: ['/admin/orders'],
      roles: STORE_ROLES,
    },
    {
      label: 'SIDE_MENU.PRODUCTS',
      icon: 'pi pi-box',
      routerLink: ['/admin/products'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.PRICING',
      icon: 'pi pi-calculator',
      routerLink: ['/admin/pricing'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.SHIPPING_SETTINGS',
      icon: 'pi pi-calendar',
      routerLink: ['/admin/shipping-settings'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.CATEGORIES',
      icon: 'pi pi-tags',
      routerLink: ['/admin/categories'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.ORDERS_REPORT',
      icon: 'pi pi-chart-bar',
      routerLink: ['/admin/orders-report'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.STORE_APPEARANCE',
      icon: 'pi pi-palette',
      routerLink: ['/admin/store-appearance'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.USERS',
      icon: 'pi pi-users',
      routerLink: ['/admin/users'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.ACTIVITY_LOG',
      icon: 'pi pi-history',
      routerLink: ['/admin/activity-log'],
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.ACCOUNT',
      icon: 'pi pi-user',
      routerLink: ['/admin/account'],
      roles: STORE_ROLES,
    },
  ];

  menuItems: MenuItem[] = [];

  private resizeListener = () => this.checkScreenSize();

  constructor() {
    window.addEventListener('resize', this.resizeListener);
  }

  // A merchant or staff account shows the brand of its store, the owner sees the product name only
  get brandName(): string | null {
    return this.authService.getUser().value?.brand_name || this.storeInfoService.info.brand_name;
  }

  // The first letter of the brand, shown as its mark (stores have no logo upload yet)
  get brandInitial(): string {
    return Array.from(this.brandName?.trim() ?? '')[0]?.toUpperCase() ?? '';
  }

  // The public storefront of the signed-in merchant's store (store administrator only, not staff)
  get storefrontUrl(): string | null {
    if (!this.authService.hasRole(ROLES_ENUM.Merchant)) return null;
    const subdomain = this.authService.getUser().value?.subdomain;
    return subdomain ? buildStorefrontUrl(subdomain) : null;
  }

  ngOnInit(): void {
    this.checkScreenSize();
    this.filterMenuByRoles();
    this.toggleSubscription = this.sharedService.sideMenuToggle$.subscribe(() => {
      this.toggleSidebar();
    });
  }

  filterMenuByRoles() {
    this.menuItems = this.allMenuItems.filter((item) =>
      (item['roles'] as string[]).some((role) => this.authService.hasRole(role))
    );
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeListener);
    if (this.toggleSubscription) {
      this.toggleSubscription.unsubscribe();
    }
  }

  checkScreenSize(): void {
    // Below the lg breakpoint (1024px) the sidebar is a slide-over
    const isMobile = window.innerWidth < 1024;
    if (isMobile === this.isMobile) return;

    this.menuTrigger = undefined;
    this.isMobile = isMobile;
    this.sidebarVisible = !isMobile;
    this.collapsed = false;
  }

  toggleSidebar(): void {
    if (!this.isMobile) {
      this.collapsed = !this.collapsed;
      return;
    }

    if (this.sidebarVisible) {
      this.closeSidebar();
      return;
    }

    this.sidebarVisible = true;
    if (this.isMobile) {
      const activeElement = document.activeElement;
      this.menuTrigger = activeElement instanceof HTMLElement ? activeElement : undefined;
      requestAnimationFrame(() => {
        if (this.sidebarVisible) this.closeButton().nativeElement.focus({ preventScroll: true });
      });
    }
  }

  closeSidebar(): void {
    this.sidebarVisible = false;
    this.menuTrigger?.focus({ preventScroll: true });
    this.menuTrigger = undefined;
  }

  logout(): void {
    // The auth interceptor clears the user and opens the login page when the call succeeds
    this.authService.logout().subscribe({ error: () => {} });
  }
}
