import { Category } from '@/models/merchant/category/category';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { CategoryService } from '@/services/merchant/category.service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, of } from 'rxjs';

export const categoryResolver: ResolveFn<PaginatedList<Category> | null> = () => {
  const categoryService = inject(CategoryService);
  return categoryService.loadPaginated(new PaginationParams()).pipe(catchError(() => of(null)));
};

// All the categories of the store (active and inactive), for dropdowns
export const allCategoriesResolver: ResolveFn<Category[]> = () => {
  const categoryService = inject(CategoryService);
  return categoryService.load();
};
