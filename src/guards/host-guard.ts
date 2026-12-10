import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { StoreInfoService } from '@/services/store/store-info.service';

// One application serves three areas. The host decides which routes exist:
// admin.<base-domain>        -> platform owner area
// <subdomain>.<base-domain>  -> the storefront and the merchant area of that tenant

export const platformHostGuard: CanMatchFn = () => {
  return inject(StoreInfoService).info.isPlatform();
};

export const tenantHostGuard: CanMatchFn = () => {
  return inject(StoreInfoService).info.isTenant();
};
