import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Order } from '@/models/merchant/order/order';
import { OrderDeliveryLine, OrderWrite } from '@/models/merchant/order/order-write';
import { Dashboard } from '@/models/merchant/order/order-report';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { map, Observable } from 'rxjs';
import { OrderStatus } from '@/constants/order-status';
import { OrderOverview, OrderOverviewFilter } from '@/models/merchant/insights/merchant-insights';

@CastResponseContainer({
  $default: {
    model: () => Order,
  },
  $pagination: {
    model: () => PaginatedList<Order>,
    shape: { 'list.*': () => Order },
  },
})
@Injectable({
  providedIn: 'root',
})
export class OrderService extends BaseCrudService<Order> {
  override serviceName: string = 'OrderService';

  override getUrlSegment(): string {
    return this.urlService.URLS.ORDERS;
  }

  @CastResponse()
  saveOrder(model: OrderWrite, order?: Order): Observable<Order> {
    const url = this.getUrlSegment();
    const request = order
      ? this.http.put<SingleResponseData<Order>>(`${url}/${order.id}`, { ...model, row_version: order.row_version }, { withCredentials: true })
      : this.http.post<SingleResponseData<Order>>(url, model, { withCredentials: true });
    return request.pipe(map((response) => response.data));
  }

  @CastResponse()
  changeStatus(order: Order, status: OrderStatus, followUpDate?: string | null): Observable<Order> {
    return this.updateOrder(order, 'status', { status, follow_up_date: followUpDate });
  }

  @CastResponse()
  deliver(order: Order, lines: OrderDeliveryLine[], shippingFee: number, collectedAmount: number): Observable<Order> {
    return this.updateOrder(order, 'delivery', {
      lines: lines.map(({ id, delivered_quantity, unit_price }) => ({ id, delivered_quantity, unit_price })),
      shipping_fee: shippingFee,
      collected_amount: collectedAmount,
    });
  }

  @CastResponse()
  updateCollection(order: Order, amount: number): Observable<Order> {
    return this.updateOrder(order, 'collection', { collected_amount: amount });
  }

  @CastResponse()
  addComment(order: Order, text: string): Observable<Order> {
    return this.http
      .post<SingleResponseData<Order>>(
        `${this.getUrlSegment()}/${order.id}/comments`,
        { text },
        { withCredentials: true }
      )
      .pipe(map((response) => response.data));
  }

  // Product names for the product filter (open to staff, who cannot read the products API)
  productOptions(): Observable<{ id: number; name: string }[]> {
    return this.http
      .get<SingleResponseData<{ id: number; name: string }[]>>(`${this.getUrlSegment()}/products`, { withCredentials: true })
      .pipe(map((response) => response.data ?? []));
  }

  deleteOrder(order: Order): Observable<void> {
    return this.http.delete<void>(`${this.getUrlSegment()}/${order.id}`, {
      params: { row_version: order.row_version },
      withCredentials: true,
    });
  }

  private updateOrder(order: Order, action: string, body: object): Observable<Order> {
    return this.http.put<SingleResponseData<Order>>(
      `${this.getUrlSegment()}/${order.id}/${action}`,
      { ...body, row_version: order.row_version },
      { withCredentials: true },
    ).pipe(map((response) => response.data));
  }
  // Number of orders placed today
  getDashboard(): Observable<Dashboard> {
    return this.http
      .get<SingleResponseData<Dashboard>>(this.getUrlSegment() + '/dashboard', {
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }

  // Overview: orders per status in a date range and orders per day for the chart
  getOverview(filter: OrderOverviewFilter): Observable<OrderOverview> {
    return this.http
      .post<SingleResponseData<OrderOverview>>(this.getUrlSegment() + '/overview', filter, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  // The orders page's Excel file: every order of the given tab, search and filters (not only the page shown)
  exportExcel(filter: object, lang: string): Observable<Blob> {
    return this.http.post(this.getUrlSegment() + '/export', filter, {
      params: new HttpParams().set('lang', lang),
      responseType: 'blob',
      withCredentials: true,
    });
  }
}
