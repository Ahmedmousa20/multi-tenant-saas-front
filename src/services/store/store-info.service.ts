import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { UrlService } from '@/services/url.service';
import { StoreInfo } from '@/models/store/store-info';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { SKIP_ERROR_TOAST } from '@/http-contexts/skip-error-toast';
import { LOGIN_URL } from '@/guards/home-url';
import { storeBasePath, storeSlugFromPath } from '@/utils/store-url';

@CastResponseContainer({
  $default: {
    model: () => StoreInfo,
  },
})
@Injectable({
  providedIn: 'root',
})
export class StoreInfoService {
  private urlService = inject(UrlService);
  private http = inject(HttpClient);

  // Loaded once before the application starts (see inits/config.init.ts)
  info: StoreInfo = new StoreInfo();

  // The store named by the address the application was opened on (/store/<slug>), null outside a storefront.
  // Sent to the API with every call (StoreInterceptor), so the API knows which store is meant.
  readonly slug: string | null = storeSlugFromPath();

  // The router path of the current storefront (/store/<slug>). Store pages link with it, never with "/".
  get storeBase(): string {
    return this.slug ? storeBasePath(this.slug) : '/';
  }

  // Where "back to home" goes: the storefront home on a store, "/" on the admin host
  get homeUrl(): string {
    return this.info.isTenant() ? this.storeBase : '/';
  }

  // The one login page (admin host). The first page after login depends on the account: see guards/home-url.ts
  get loginUrl(): string {
    return LOGIN_URL;
  }

  load(): Observable<StoreInfo> {
    return this.loadFromApi().pipe(
      // An unknown store (or host) answers 404: the application still starts and shows the not-found page
      catchError(() => of(new StoreInfo())),
      tap((info) => (this.info = info))
    );
  }

  @CastResponse()
  private loadFromApi(): Observable<StoreInfo> {
    return this.http
      .get<SingleResponseData<StoreInfo>>(this.urlService.URLS.STORE, {
        context: new HttpContext().set(SKIP_ERROR_TOAST, true),
      })
      .pipe(map((response) => response.data));
  }
}
