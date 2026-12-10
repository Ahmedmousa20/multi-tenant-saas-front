import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { StoreProduct } from '@/models/store/store-product';
import { StoreProductFilter } from '@/models/store/store-product-filter';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { StoreCategory, StoreProductService } from '@/services/store/store-product.service';
import { STORE_PAGE_SIZE } from '@/resolvers/store/store-product.resolver';

// The storefront listing: active products in active categories, newest first
@Component({
  selector: 'app-store-home',
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './store-home.component.html',
  styleUrl: './store-home.component.scss',
})
export class StoreHomeComponent implements OnInit {
  storeProductService = inject(StoreProductService);
  activatedRoute = inject(ActivatedRoute);

  products: StoreProduct[] = [];
  categories: StoreCategory[] = [];
  filterModel: StoreProductFilter = new StoreProductFilter();
  totalItems = 0;
  private pageNumber = 1;
  loading = false;

  ngOnInit(): void {
    // The first page and the categories come from the route resolvers
    const firstPage: PaginatedList<StoreProduct> = this.activatedRoute.snapshot.data['list'];
    this.categories = this.activatedRoute.snapshot.data['categories'] ?? [];
    this.setPage(firstPage, false);
  }

  get hasMore(): boolean {
    return this.products.length < this.totalItems;
  }

  // null = all the categories
  selectCategory(categoryId: number | null): void {
    if (this.filterModel.category_id === categoryId || this.loading) return;

    this.filterModel.category_id = categoryId;
    this.pageNumber = 1;
    this.loadPage(false);
  }

  loadMore(): void {
    if (!this.hasMore || this.loading) return;

    this.pageNumber++;
    this.loadPage(true);
  }

  isSelected(categoryId: number | null): boolean {
    return (this.filterModel.category_id ?? null) === categoryId;
  }

  private loadPage(append: boolean): void {
    const paginationParams = new PaginationParams();
    paginationParams.page_number = this.pageNumber;
    paginationParams.page_size = STORE_PAGE_SIZE;

    const filter = this.filterModel.category_id ? { category_id: this.filterModel.category_id } : {};

    this.loading = true;
    this.storeProductService
      .loadPaginated(paginationParams, filter)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (page) => this.setPage(page, append),
        error: () => {
          // already shown to the user by the auth interceptor
          if (append) this.pageNumber--;
        },
      });
  }

  private setPage(page: PaginatedList<StoreProduct>, append: boolean): void {
    const list = page?.list ?? [];
    this.products = append ? [...this.products, ...list] : list;
    this.totalItems = page?.pagination_info?.total_items ?? this.products.length;
  }
}
