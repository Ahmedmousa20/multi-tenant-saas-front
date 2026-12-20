import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { StoreInfoService } from '@/services/store/store-info.service';

export const STORE_UNAVAILABLE_PATH = 'unavailable';

// The storefront of a suspended store shows one neutral page and nothing else.
// (The API refuses the storefront calls of a suspended store as well.)
export const storeOpenGuard: CanActivateFn = () => {
  const storeInfoService = inject(StoreInfoService);
  const router = inject(Router);
  return storeInfoService.info.is_active
    ? true
    : router.createUrlTree([storeInfoService.storeBase, STORE_UNAVAILABLE_PATH]);
};

// The "store unavailable" page exists only while the store is suspended
export const storeClosedGuard: CanActivateFn = () => {
  const storeInfoService = inject(StoreInfoService);
  const router = inject(Router);
  return storeInfoService.info.is_active ? router.createUrlTree([storeInfoService.storeBase]) : true;
};
