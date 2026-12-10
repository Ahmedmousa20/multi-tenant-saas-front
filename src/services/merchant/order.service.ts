import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Order } from '@/models/merchant/order/order';
import { Dashboard, OrderReport, OrderReportFilter } from '@/models/merchant/order/order-report';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { map, Observable } from 'rxjs';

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

  // The API applies the stock rules with the status change
  @CastResponse()
  changeStatus(id: number, status: string): Observable<Order> {
    return this.http
      .put<SingleResponseData<Order>>(
        this.getUrlSegment() + '/' + id + '/status',
        { status: status },
        { withCredentials: true }
      )
      .pipe(map((response) => response.data));
  }

  // Number of orders placed today
  getDashboard(): Observable<Dashboard> {
    return this.http
      .get<SingleResponseData<Dashboard>>(this.getUrlSegment() + '/dashboard', {
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }

  // Number of orders in a date range, optionally for one category
  getReport(filter: OrderReportFilter): Observable<OrderReport> {
    return this.http
      .post<SingleResponseData<OrderReport>>(this.getUrlSegment() + '/report', filter, {
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }
}
