import { inject } from '@angular/core';
import { CanMatchFn, UrlSegment } from '@angular/router';
import { StoreInfoService } from '@/services/store/store-info.service';

// What GET /api/store answered at startup decides which routes exist:
// admin.<base-domain>     -> the login and the dashboards: platform owner, merchants and their staff
// <base-domain>/store/<slug>  -> the public storefront of that tenant

export const platformHostGuard: CanMatchFn = () => {
  return inject(StoreInfoService).info.isPlatform();
};

// Matches /store/<slug>/... of the store the application was started for. Another store's address
// (a link followed inside the application) is opened with a full page load, so its store info is loaded.
export const tenantHostGuard: CanMatchFn = (_route, segments: UrlSegment[]) => {
  const storeInfoService = inject(StoreInfoService);
  if (!storeInfoService.info.isTenant()) return false;

  const slug = segments[1]?.path?.toLowerCase();
  if (slug && slug !== storeInfoService.slug) {
    window.location.assign('/' + segments.map((segment) => segment.path).join('/'));
    return false;
  }
  return true;
};
