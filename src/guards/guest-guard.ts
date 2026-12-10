import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { CookieService } from '@/services/shared/cookie.service';
import { StoreInfoService } from '@/services/store/store-info.service';

// The login page is for visitors only: a logged-in user goes straight to the first page of the area
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  const cookieService = inject(CookieService);
  const storeInfoService = inject(StoreInfoService);

  const userDataCookie = cookieService.getCookie(COOKIE_ENUM.USER_DATA);
  return userDataCookie ? router.createUrlTree([storeInfoService.homeUrl]) : true;
};
