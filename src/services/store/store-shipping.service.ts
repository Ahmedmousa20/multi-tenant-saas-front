import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';

export interface StoreShippingFees {
  default_fee: number;
  // The store offers free shipping
  free_shipping: boolean;
  fees: { governorate: string; fee: number }[];
}

// The shipping the customer pays, by governorate (the store's carrier fees). Loaded once per visit.
@Injectable({
  providedIn: 'root',
})
export class StoreShippingService {
  private urlService = inject(UrlService);
  private http = inject(HttpClient);
  private fees = signal<StoreShippingFees | null>(null);
  private loading = false;

  readonly loaded = computed(() => this.fees() !== null);
  readonly free = computed(() => !!this.fees()?.free_shipping);

  load(): void {
    if (this.fees() || this.loading) return;
    this.loading = true;
    this.http
      .get<SingleResponseData<StoreShippingFees>>(this.urlService.URLS.STORE_SHIPPING_FEES)
      .pipe(map((response) => response.data))
      .subscribe({
        next: (fees) => {
          this.fees.set(fees);
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  // null while unknown: no governorate chosen yet, or the fees did not load (the server still adds the right fee)
  feeFor(governorate: string | null | undefined): number | null {
    const fees = this.fees();
    if (fees?.free_shipping) return 0;
    if (!fees || !governorate) return null;
    const own = fees.fees.find((item) => item.governorate === governorate);
    return Number(own ? own.fee : fees.default_fee);
  }
}
