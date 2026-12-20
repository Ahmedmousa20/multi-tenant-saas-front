import { BaseCrudService } from '@/abstracts/base-crud-service';
import { StoreProduct } from '@/models/store/store-product';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { ListResponseData } from '@/models/shared/response/list-response-data';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { SKIP_ERROR_TOAST } from '@/http-contexts/skip-error-toast';
import { HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { catchError, map, Observable, shareReplay, throwError } from 'rxjs';

export interface StoreCategory {
  id: number;
  name: string;
  // null = a main category; otherwise the main category this sub category belongs to
  parent_id: number | null;
}

// Public storefront: read only. loadPaginated comes from the base service
// (POST /store/products/GetWithPaging); the API has no add / edit end points here.
@CastResponseContainer({
  $default: {
    model: () => StoreProduct,
  },
  $pagination: {
    model: () => PaginatedList<StoreProduct>,
    shape: { 'list.*': () => StoreProduct },
  },
})
@Injectable({
  providedIn: 'root',
})
export class StoreProductService extends BaseCrudService<StoreProduct> {
  override serviceName: string = 'StoreProductService';

  override getUrlSegment(): string {
    return this.urlService.URLS.STORE_PRODUCTS;
  }

  // The product page handles "not found" itself, so the global error toast is skipped
  @CastResponse()
  getProduct(id: number): Observable<StoreProduct> {
    return this.http
      .get<SingleResponseData<StoreProduct>>(this.getUrlSegment() + '/' + id, {
        context: new HttpContext().set(SKIP_ERROR_TOAST, true),
      })
      .pipe(map((response) => response.data));
  }

  private categories$?: Observable<StoreCategory[]>;

  // The active categories of the store (main and sub). Loaded once and shared by the header menu and the pages;
  // a failed load is tried again next time.
  loadCategories(): Observable<StoreCategory[]> {
    this.categories$ ??= this.http
      .get<ListResponseData<StoreCategory>>(this.urlService.URLS.STORE_CATEGORIES)
      .pipe(
        map((response) => (response.data as StoreCategory[]) ?? []),
        catchError((error) => {
          this.categories$ = undefined;
          return throwError(() => error);
        }),
        shareReplay(1)
      );
    return this.categories$;
  }
}
