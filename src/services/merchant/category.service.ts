import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Category } from '@/models/merchant/category/category';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { Injectable } from '@angular/core';
import { CastResponseContainer } from 'cast-response';

@CastResponseContainer({
  $default: {
    model: () => Category,
  },
  $pagination: {
    model: () => PaginatedList<Category>,
    shape: { 'list.*': () => Category },
  },
})
@Injectable({
  providedIn: 'root',
})
export class CategoryService extends BaseCrudService<Category> {
  override serviceName: string = 'CategoryService';

  override getUrlSegment(): string {
    return this.urlService.URLS.CATEGORIES;
  }
}
