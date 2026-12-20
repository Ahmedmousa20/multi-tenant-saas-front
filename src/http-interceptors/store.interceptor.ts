import { HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { ConfigService } from '@/services/config.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { STORE_HEADER } from '@/utils/store-url';

// On a storefront (/store/<slug>) every call to our API says which store it is for.
// The API resolves the tenant from this header (TenantResolutionMiddleware -> TenantResolver).
export const StoreInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const slug = inject(StoreInfoService).slug;
  const baseUrl = inject(ConfigService).BASE_URL;

  if (!slug || !baseUrl || !req.url.startsWith(baseUrl)) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { [STORE_HEADER]: slug } }));
};
