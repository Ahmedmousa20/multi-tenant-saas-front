import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn } from '@angular/router';
import { adminHostOrigin } from './home-url';
import { StoreInfoService } from '@/services/store/store-info.service';

// One application serves two hosts. The host decides which routes exist:
// admin.<base-domain>        -> the login and the dashboards: platform owner, merchants and their staff
// <subdomain>.<base-domain>  -> the public storefront of that tenant

export const platformHostGuard: CanMatchFn = () => {
  return inject(StoreInfoService).info.isPlatform();
};

export const tenantHostGuard: CanMatchFn = () => {
  return inject(StoreInfoService).info.isTenant();
};

// An old <store>/admin/... address: open the same page on the admin host
export const toAdminHostGuard: CanActivateFn = (_route, state) => {
  window.location.replace(adminHostOrigin() + state.url);
  return false;
};
