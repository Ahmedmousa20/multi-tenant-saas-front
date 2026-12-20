import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { CookieService } from '@/services/shared/cookie.service';
import { homeUrl, storeHomeFor } from '@/guards/home-url';
import { authGuard } from '@/guards/auth-guard';
import { guestGuard } from '@/guards/guest-guard';
import { platformHostGuard, tenantHostGuard } from '@/guards/host-guard';
import { ROLES_ENUM, STORE_ROLES } from '@/enums/roles-enum';
import { tenantResolver } from '@/resolvers/platform/tenant.resolver';
import { allCategoriesResolver, categoryResolver } from '@/resolvers/merchant/category.resolver';
import { productResolver } from '@/resolvers/merchant/product.resolver';
import { orderResolver } from '@/resolvers/merchant/order.resolver';
import {
  storeCategoriesResolver,
  storeProductResolver,
  storeProductsResolver,
} from '@/resolvers/store/store-product.resolver';
import { storeClosedGuard, storeOpenGuard } from '@/guards/store-guard';
import { STORE_PATH_PREFIX } from '@/utils/store-url';

export const routes: Routes = [
  // ---------------------------------------------------------------------------
  // Admin host (admin.<base-domain>): one login for everyone. The platform owner
  // works on /tenants, merchants and their staff on /admin/...
  // ---------------------------------------------------------------------------
  {
    path: '',
    canMatch: [platformHostGuard],
    children: [
      // Owner -> tenants, merchant or staff -> their dashboard, visitor -> login
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => homeUrl(inject(CookieService)),
      },
      {
        path: '',
        canActivate: [authGuard],
        data: { roles: [ROLES_ENUM.PlatformOwner] },
        loadComponent: () =>
          import('../layout/main/main-layout/main-layout.component').then(
            (m) => m.MainLayoutComponent
          ),
        children: [
          {
            path: 'tenants',
            canActivate: [authGuard],
            data: { roles: [ROLES_ENUM.PlatformOwner] },
            resolve: {
              list: tenantResolver,
            },
            loadComponent: () =>
              import('../views/platform/tenants/tenants-list/tenants-list.component').then(
                (m) => m.TenantsListComponent
              ),
          },
        ],
      },
      // Merchant and staff area: the store comes from the signed-in account
      {
        path: 'admin',
        children: [
          {
            path: '',
            pathMatch: 'full',
            // Staff follow up orders only, so their first page is the orders page
            redirectTo: () => storeHomeFor(inject(CookieService)),
          },
          {
            path: '',
            canActivate: [authGuard],
            data: { roles: STORE_ROLES },
            loadComponent: () =>
              import('../layout/main/main-layout/main-layout.component').then(
                (m) => m.MainLayoutComponent
              ),
            children: [
              {
                path: 'dashboard',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/dashboard/dashboard.component').then(
                    (m) => m.DashboardComponent
                  ),
              },
              {
                path: 'categories',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                resolve: {
                  list: categoryResolver,
                },
                loadComponent: () =>
                  import(
                    '../views/merchant/categories/categories-list/categories-list.component'
                  ).then((m) => m.CategoriesListComponent),
              },
              {
                path: 'products',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                resolve: {
                  list: productResolver,
                  categories: allCategoriesResolver,
                },
                loadComponent: () =>
                  import('../views/merchant/products/products-list/products-list.component').then(
                    (m) => m.ProductsListComponent
                  ),
              },
              {
                path: 'orders',
                canActivate: [authGuard],
                data: { roles: STORE_ROLES },
                resolve: {
                  list: orderResolver,
                },
                loadComponent: () =>
                  import('../views/merchant/orders/orders-list/orders-list.component').then(
                    (m) => m.OrdersListComponent
                  ),
              },
              {
                path: 'orders-report',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                resolve: {
                  categories: allCategoriesResolver,
                },
                loadComponent: () =>
                  import('../views/merchant/orders-report/orders-report.component').then(
                    (m) => m.OrdersReportComponent
                  ),
              },
              {
                path: 'products/:id',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                resolve: { categories: allCategoriesResolver },
                loadComponent: () =>
                  import('../views/merchant/products/product-details/product-details.component').then(
                    (m) => m.ProductDetailsComponent
                  ),
              },
              {
                path: 'products/:id/analytics',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/products/product-analytics/product-analytics.component').then(
                    (m) => m.ProductAnalyticsComponent
                  ),
              },
              {
                path: 'products/:id/profitability',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import(
                    '../views/merchant/products/product-profitability/product-profitability.component'
                  ).then((m) => m.ProductProfitabilityComponent),
              },
              {
                path: 'pricing',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/pricing/pricing.component').then((m) => m.PricingComponent),
              },
              {
                path: 'store-appearance',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/store-appearance/store-appearance.component').then(
                    (m) => m.StoreAppearanceComponent
                  ),
              },
              {
                path: 'shipping-settings',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/shipping-settings/shipping-settings.component').then(
                    (m) => m.ShippingSettingsComponent
                  ),
              },
              {
                path: 'users',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/staff/staff-list/staff-list.component').then(
                    (m) => m.StaffListComponent
                  ),
              },
              {
                path: 'activity-log',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/activity-log/activity-log.component').then(
                    (m) => m.ActivityLogComponent
                  ),
              },
              {
                path: 'account',
                canActivate: [authGuard],
                data: { roles: STORE_ROLES },
                loadComponent: () =>
                  import('../views/merchant/account/account.component').then(
                    (m) => m.AccountComponent
                  ),
              },
            ],
          },
          // The single login page is /login
          { path: 'login', redirectTo: '/login' },
        ],
      },
      {
        path: '',
        loadComponent: () =>
          import('../layout/auth/auth-layout/auth-layout.component').then(
            (m) => m.AuthLayoutComponent
          ),
        children: [
          {
            path: 'login',
            canActivate: [guestGuard],
            loadComponent: () =>
              import('../views/auth/login/login.component').then((m) => m.LoginComponent),
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Storefront (<base-domain>/store/<slug>): the public storefront only (no login).
  // Store pages link with StoreInfoService.storeBase (/store/<slug>), never with "/".
  // ---------------------------------------------------------------------------
  {
    path: `${STORE_PATH_PREFIX}/:store`,
    canMatch: [tenantHostGuard],
    children: [
      // Suspended store: the storefront is replaced by one neutral page
      {
        path: 'unavailable',
        canActivate: [storeClosedGuard],
        loadComponent: () =>
          import('../views/store/store-unavailable/store-unavailable.component').then(
            (m) => m.StoreUnavailableComponent
          ),
      },
      // Public storefront
      {
        path: '',
        canActivate: [storeOpenGuard],
        loadComponent: () =>
          import('../layout/store/store-layout/store-layout.component').then(
            (m) => m.StoreLayoutComponent
          ),
        children: [
          {
            path: '',
            pathMatch: 'full',
            resolve: {
              list: storeProductsResolver,
              categories: storeCategoriesResolver,
            },
            loadComponent: () =>
              import('../views/store/store-home/store-home.component').then(
                (m) => m.StoreHomeComponent
              ),
          },
          {
            // The address customers share. The API answers the same address with the product's
            // Open Graph tags for link previews (StorePagesController).
            path: 'p/:id',
            resolve: {
              product: storeProductResolver,
            },
            loadComponent: () =>
              import('../views/store/store-product/store-product.component').then(
                (m) => m.StoreProductComponent
              ),
          },
          {
            // All the products, paged by the server (?page=&category=)
            path: 'products',
            resolve: {
              categories: storeCategoriesResolver,
            },
            loadComponent: () =>
              import('../views/store/store-products/store-products.component').then((m) => m.StoreProductsComponent),
          },
          {
            // The basket's order form
            path: 'checkout',
            loadComponent: () =>
              import('../views/store/checkout/checkout.component').then((m) => m.CheckoutComponent),
          },
          {
            path: 'order-confirmed/:order_number',
            loadComponent: () =>
              import('../views/store/order-confirmed/order-confirmed.component').then(
                (m) => m.OrderConfirmedComponent
              ),
          },
        ],
      },
    ],
  },

  {
    path: '404',
    loadComponent: () =>
      import('../shared/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
  {
    path: '401',
    loadComponent: () =>
      import('../shared/unauthorized/unauthorized.component').then((m) => m.UnauthorizedComponent),
  },
  { path: '**', redirectTo: '404' },
];
