import { Product } from '@/models/merchant/product/product';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { ProductService } from '@/services/merchant/product.service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

export const productResolver: ResolveFn<PaginatedList<Product>> = () => {
  const productService = inject(ProductService);
  return productService.loadPaginated(new PaginationParams());
};
