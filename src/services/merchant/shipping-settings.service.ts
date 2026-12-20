import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, shareReplay } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { ShippingGovernorateFee, ShippingScheduleDay, ShippingSettings } from '@/models/merchant/insights/merchant-insights';

@Injectable({ providedIn: 'root' })
export class ShippingSettingsService {
  private http = inject(HttpClient);
  private urlService = inject(UrlService);
  private cached?: Observable<ShippingSettings>;

  private get url(): string {
    return this.urlService.URLS.SHIPPING_SETTINGS;
  }

  get(): Observable<ShippingSettings> {
    return this.http
      .get<SingleResponseData<ShippingSettings>>(this.url, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  // For the order form: loaded once per page visit and shared.
  getCached(): Observable<ShippingSettings> {
    this.cached ??= this.get().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.cached;
  }

  saveFees(defaultFee: number, fees: ShippingGovernorateFee[], freeShipping: boolean): Observable<ShippingSettings> {
    return this.save('fees', { default_fee: defaultFee, fees, free_shipping_for_customers: freeShipping });
  }

  saveSchedule(schedule: ShippingScheduleDay[]): Observable<ShippingSettings> {
    return this.save('schedule', { schedule });
  }

  // The carrier fee of a governorate: its own fee, else the default fee.
  static feeFor(settings: ShippingSettings, governorate: string | null | undefined): number {
    return settings.fees.find((fee) => fee.governorate === governorate)?.fee ?? settings.default_fee;
  }

  private save(part: 'fees' | 'schedule', body: object): Observable<ShippingSettings> {
    this.cached = undefined;
    return this.http
      .put<SingleResponseData<ShippingSettings>>(`${this.url}/${part}`, body, { withCredentials: true })
      .pipe(map((response) => response.data));
  }
}
