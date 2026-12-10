import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { UrlService } from '@/services/url.service';
import { StoreInfo } from '@/models/store/store-info';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { SKIP_ERROR_TOAST } from '@/http-contexts/skip-error-toast';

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

  // The login page of the area this host serves
  get loginUrl(): string {
    return this.info.isTenant() ? '/admin/login' : '/login';
  }

  // The first page after login
  get homeUrl(): string {
    return this.info.isTenant() ? '/admin' : '/tenants';
  }

  load(): Observable<StoreInfo> {
    return this.loadFromApi().pipe(
      // An unknown subdomain answers 404: the application still starts and shows the not-found page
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
