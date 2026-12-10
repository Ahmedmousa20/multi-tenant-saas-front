import { HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

import { CookieService } from '@/services/shared/cookie.service';
import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { AuthService } from '@/services/auth/auth.service';
import { ConfigService } from '@/services/config.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { SKIP_ERROR_TOAST } from '@/http-contexts/skip-error-toast';

export const AuthInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const configService = inject(ConfigService);

  // Only the calls to our own API are handled here (not the assets, translation files or external urls)
  const isAsset = /\.(js|css|png|jpg|json|jpeg|svg|ico|woff2?)$/i.test(req.url);
  const isApi = !!configService.BASE_URL && req.url.startsWith(configService.BASE_URL);

  if (isAsset || !isApi) {
    return next(req);
  }

  const router = inject(Router);
  const cookieService = inject(CookieService);
  const authService = inject(AuthService);
  const toastService = inject(ToastService);
  const storeInfoService = inject(StoreInfoService);

  const isLogin = req.url.includes('/login');
  const isLogout = req.url.includes('/logout');

  return next(req).pipe(
    tap((response) => {
      if (response instanceof HttpResponse) {
        if (isLogout) {
          authService.setUser(undefined);
          router.navigate([storeInfoService.loginUrl]);
        } else {
          // The API renews the user-data cookie when the user data changes: keep the application in sync
          const userDataCookie = cookieService.getCookie(COOKIE_ENUM.USER_DATA);
          const currentUser = authService.getUser().value;
          if (userDataCookie?.version && currentUser?.version !== userDataCookie.version) {
            authService.setUser(userDataCookie);
          } else if (!userDataCookie && currentUser) {
            authService.setUser(undefined);
          }
        }
      }
    }),
    catchError((error) => {
      // The session ended (or the account does not belong to this host): back to the login page
      if (error?.status === 401 && !isLogin) {
        authService.setUser(undefined);
        router.navigate([storeInfoService.loginUrl]);
      }

      if (!req.context.get(SKIP_ERROR_TOAST)) {
        // Extract potential messages
        const apiErrorKey = error?.error?.error?.message_key;

        let messageKey: string;

        if (apiErrorKey) {
          // Case 1: API provided structured error key
          messageKey = `COMMON.${apiErrorKey}`;
        } else if (error?.status === 0) {
          // Case 2: the server could not be reached
          messageKey = 'COMMON.UNDEFINED_SERVER';
        } else {
          // Case 3: Totally unexpected / no error message
          messageKey = 'COMMON.SERVER_INTERNAL_ERROR';
        }

        // Show toast
        toastService.show('error', messageKey);
      }

      return throwError(() => error);
    })
  );
};
