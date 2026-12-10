import { Routes } from '@angular/router';
import { authGuard } from '@/guards/auth-guard';
import { guestGuard } from '@/guards/guest-guard';
import { platformHostGuard, tenantHostGuard } from '@/guards/host-guard';
import { ROLES_ENUM } from '@/enums/roles-enum';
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

export const routes: Routes = [
  // ---------------------------------------------------------------------------
  // Platform owner area: only on the platform host (admin.<base-domain>)
  // ---------------------------------------------------------------------------
  {
    path: '',
    canMatch: [platformHostGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'tenants',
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
  // Store subdomain (<subdomain>.<base-domain>): the merchant area under /admin,
  // and the public storefront on every other address (no login).
  // ---------------------------------------------------------------------------
  {
    path: '',
    canMatch: [tenantHostGuard],
    children: [
      {
        path: 'admin',
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'dashboard',
          },
          {
            path: '',
            canActivate: [authGuard],
            data: { roles: [ROLES_ENUM.Merchant] },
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
                data: { roles: [ROLES_ENUM.Merchant] },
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
                path: 'account',
                canActivate: [authGuard],
                data: { roles: [ROLES_ENUM.Merchant] },
                loadComponent: () =>
                  import('../views/merchant/account/account.component').then(
                    (m) => m.AccountComponent
                  ),
              },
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
