import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer, HasInterception, InterceptParam } from 'cast-response';
import { map, Observable, tap } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { PlaceOrder } from '@/models/store/place-order';
import { OrderConfirmation } from '@/models/store/order-confirmation';
import { SingleResponseData } from '@/models/shared/response/single-response-data';

@CastResponseContainer({
  $default: {
    model: () => OrderConfirmation,
  },
})
@Injectable({
  providedIn: 'root',
})
export class StoreOrderService {
  private urlService = inject(UrlService);
  private http = inject(HttpClient);

  // The order placed in this visit, for the confirmation page (lost on refresh: only the number stays in the address)
  lastConfirmation: OrderConfirmation | null = null;

  @CastResponse()
  @HasInterception
  placeOrder(@InterceptParam() model: PlaceOrder): Observable<OrderConfirmation> {
    return this.http
      .post<SingleResponseData<OrderConfirmation>>(this.urlService.URLS.STORE_ORDERS, model)
      .pipe(
        map((response) => response.data),
        tap((confirmation) => (this.lastConfirmation = confirmation))
      );
  }
}
