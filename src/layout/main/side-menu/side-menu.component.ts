import { SharedService } from '@/services/shared.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { Subscription } from 'rxjs';
import { AuthService } from '@/services/auth/auth.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ROLES_ENUM } from '@/enums/roles-enum';
import { StoreInfoService } from '@/services/store/store-info.service';

@Component({
  selector: 'app-side-menu',
  standalone: true,
  imports: [RouterModule, TranslatePipe],
  templateUrl: './side-menu.component.html',
  styleUrl: './side-menu.component.scss',
})
export class SideMenuComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  sharedService = inject(SharedService);
  storeInfoService = inject(StoreInfoService);
  sidebarVisible = false;
  isMobile = false;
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
      roles: [ROLES_ENUM.Merchant],
    },
    {
      label: 'SIDE_MENU.PRODUCTS',
      icon: 'pi pi-box',
      routerLink: ['/admin/products'],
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
      label: 'SIDE_MENU.ACCOUNT',
      icon: 'pi pi-user',
      routerLink: ['/admin/account'],
      roles: [ROLES_ENUM.Merchant],
    },
  ];

  menuItems: MenuItem[] = [];

  private resizeListener = () => this.checkScreenSize();

  constructor() {
    window.addEventListener('resize', this.resizeListener);
  }

  // The merchant area shows the brand of the store, the owner area shows the product name
  get brandName(): string | null {
    return this.storeInfoService.info.brand_name;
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
    this.isMobile = window.innerWidth <= 767;
    this.sidebarVisible = !this.isMobile;
  }

  toggleSidebar(): void {
    this.sidebarVisible = !this.sidebarVisible;
  }

  closeSidebar(): void {
    this.sidebarVisible = false;
  }

  logout(): void {
    // The auth interceptor clears the user and opens the login page when the call succeeds
    this.authService.logout().subscribe({ error: () => {} });
  }
}
