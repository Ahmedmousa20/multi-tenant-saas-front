import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Product } from '@/models/merchant/product/product';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import {
  ProductAnalytics,
  ProductCounts,
  ProductExpenseWrite,
  ProductProfitability,
} from '@/models/merchant/insights/merchant-insights';

@CastResponseContainer({
  $default: {
    model: () => Product,
  },
  $pagination: {
    model: () => PaginatedList<Product>,
    shape: { 'list.*': () => Product },
  },
})
@Injectable({
  providedIn: 'root',
})
export class ProductService extends BaseCrudService<Product> {
  override serviceName: string = 'ProductService';

  override getUrlSegment(): string {
    return this.urlService.URLS.PRODUCTS;
  }

  @CastResponse()
  getProduct(id: number): Observable<Product> {
    return this.http
      .get<SingleResponseData<Product>>(`${this.getUrlSegment()}/${id}`, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  // Number of active and archived products
  getCounts(): Observable<ProductCounts> {
    return this.http
      .get<SingleResponseData<ProductCounts>>(`${this.getUrlSegment()}/counts`, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  @CastResponse()
  setArchived(id: number, archived: boolean): Observable<Product> {
    return this.http
      .put<SingleResponseData<Product>>(`${this.getUrlSegment()}/${id}/${archived ? 'archive' : 'restore'}`, {}, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  getAnalytics(id: number, dateFrom?: string | null, dateTo?: string | null): Observable<ProductAnalytics> {
    return this.http
      .get<SingleResponseData<ProductAnalytics>>(`${this.getUrlSegment()}/${id}/analytics`, {
        params: rangeParams(dateFrom, dateTo),
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }

  getProfitability(id: number, dateFrom?: string | null, dateTo?: string | null): Observable<ProductProfitability> {
    return this.http
      .get<SingleResponseData<ProductProfitability>>(`${this.getUrlSegment()}/${id}/profitability`, {
        params: rangeParams(dateFrom, dateTo),
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }

  saveExpense(id: number, model: ProductExpenseWrite): Observable<ProductProfitability> {
    return this.http
      .put<SingleResponseData<ProductProfitability>>(`${this.getUrlSegment()}/${id}/expenses`, model, { withCredentials: true })
      .pipe(map((response) => response.data));
  }
}

function rangeParams(dateFrom?: string | null, dateTo?: string | null): HttpParams {
  let params = new HttpParams();
  if (dateFrom) params = params.set('date_from', dateFrom);
  if (dateTo) params = params.set('date_to', dateTo);
  return params;
}
