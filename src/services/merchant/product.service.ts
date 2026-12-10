import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Product } from '@/models/merchant/product/product';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { Injectable } from '@angular/core';
import { CastResponseContainer } from 'cast-response';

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
}
