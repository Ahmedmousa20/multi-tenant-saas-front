import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@/services/auth/auth.service';
import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { CookieService } from '@/services/shared/cookie.service';
import { StoreInfoService } from '@/services/store/store-info.service';

// Protects the pages of the platform owner area and the merchant area.
// data.roles on the route lists the roles that may open it.
// The API checks the same thing on every call; this guard only decides what the user sees.
export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const cookieService = inject(CookieService);
  const storeInfoService = inject(StoreInfoService);

  const expectedRoles = route.data?.['roles'] as string[] | undefined;
  const userDataCookie = cookieService.getCookie(COOKIE_ENUM.USER_DATA);

  // Cookie missing? Consider session expired → login page of this area
  if (!userDataCookie) {
    authService.setUser(undefined);
    return router.createUrlTree([storeInfoService.loginUrl]);
  }

  authService.setUser(userDataCookie);

  /** check if user has one of the required roles */
  if (expectedRoles && expectedRoles.length > 0) {
    const userHasRole = expectedRoles.some((role) => authService.hasRole(role));
    if (!userHasRole) {
      return router.createUrlTree(['/401']);
    }
  }

  return true;
};
