import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { StoreSettings } from '@/models/merchant/store-settings';

@Injectable({ providedIn: 'root' })
export class StoreSettingsService {
  private http = inject(HttpClient);
  private urlService = inject(UrlService);

  private get url(): string {
    return this.urlService.URLS.STORE_SETTINGS;
  }

  get(): Observable<StoreSettings> {
    return this.http
      .get<SingleResponseData<StoreSettings>>(this.url, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  // The picture as a data URL; the API checks its size again and stores a WebP copy
  setHeroImage(name: string, mimeType: string, dataUrl: string): Observable<StoreSettings> {
    return this.http
      .put<SingleResponseData<StoreSettings>>(
        `${this.url}/hero`,
        { name, mime_type: mimeType, stream: dataUrl },
        { withCredentials: true }
      )
      .pipe(map((response) => response.data));
  }

  // Back to the default cover
  removeHeroImage(): Observable<StoreSettings> {
    return this.http
      .delete<SingleResponseData<StoreSettings>>(`${this.url}/hero`, { withCredentials: true })
      .pipe(map((response) => response.data));
  }
}
