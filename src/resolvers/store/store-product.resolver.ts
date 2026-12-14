import { StoreProduct } from '@/models/store/store-product';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { StoreCategory, StoreProductService } from '@/services/store/store-product.service';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';

export const STORE_PAGE_SIZE = 12;

// First page of the storefront listing
export const storeProductsResolver: ResolveFn<PaginatedList<StoreProduct> | null> = () => {
  const storeProductService = inject(StoreProductService);
  const paginationParams = new PaginationParams();
  paginationParams.page_size = STORE_PAGE_SIZE;
  return storeProductService.loadPaginated(paginationParams).pipe(catchError(() => of(null)));
};

export const storeCategoriesResolver: ResolveFn<StoreCategory[]> = () => {
  return inject(StoreProductService).loadCategories();
};

// /p/:id — a product that does not exist (or is hidden) opens the not-found page and keeps the address
export const storeProductResolver: ResolveFn<StoreProduct> = (route: ActivatedRouteSnapshot) => {
  const storeProductService = inject(StoreProductService);
  const router = inject(Router);
  const notFound = () =>
    new RedirectCommand(router.parseUrl('/404'), { skipLocationChange: true });

  const id = Number(route.paramMap.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return notFound();
  }

  return storeProductService.getProduct(id).pipe(catchError(() => of(notFound())));
};
