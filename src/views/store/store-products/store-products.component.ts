import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { StoreProduct } from '@/models/store/store-product';
import { PaginationParams } from '@/models/shared/pagination-params';
import { StoreCategory, StoreProductService } from '@/services/store/store-product.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { ProductCardComponent } from '../shared/product-card/product-card.component';
import { categoryPath, mainCategories, subCategories } from '@/utils/store-categories';

export const PRODUCTS_PAGE_SIZE = 12;

// All the products of the store, one page at a time (paged by the server), with a category filter.
// The page and the category live in the address (?page=2&category=5) so a page can be shared or reloaded.
@Component({
  selector: 'app-store-products',
  imports: [RouterModule, TranslateModule, ProductCardComponent],
  templateUrl: './store-products.component.html',
  styleUrl: './store-products.component.scss',
})
export class StoreProductsComponent implements OnInit {
  private storeProductService = inject(StoreProductService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  storeInfoService = inject(StoreInfoService);

  categories: StoreCategory[] = [];
  products: StoreProduct[] = [];
  categoryId: number | null = null;
  page = 1;
  totalItems = 0;
  loading = false;
  loadFailed = false;
  private loaded = false;

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.totalItems / PRODUCTS_PAGE_SIZE));
  }

  // Page numbers to show: the first, the last and two around the current one; null = a gap (…)
  get pages(): (number | null)[] {
    const count = this.pageCount;
    const wanted = new Set([1, count, this.page - 1, this.page, this.page + 1].filter((n) => n >= 1 && n <= count));
    const sorted = [...wanted].sort((a, b) => a - b);
    const result: (number | null)[] = [];
    sorted.forEach((n, i) => {
      if (i > 0 && n - sorted[i - 1] > 1) result.push(null);
      result.push(n);
    });
    return result;
  }

  get categoryName(): string | null {
    return this.categories.find((category) => category.id === this.categoryId)?.name ?? null;
  }

  // The chips: main categories, and under them the sub categories of the chosen main category
  get mainCategories(): StoreCategory[] {
    return mainCategories(this.categories);
  }

  // The chosen category and the ones above it: [main, sub, third]
  get selectedPath(): StoreCategory[] {
    return categoryPath(this.categories, this.categoryId);
  }

  get selectedMain(): StoreCategory | null {
    return this.selectedPath[0] ?? null;
  }

  // Second row of chips: the sub categories of the chosen main category
  get selectedSubs(): StoreCategory[] {
    return subCategories(this.categories, this.selectedMain?.id ?? null);
  }

  // Third row: the third level under the chosen sub category
  get selectedSub(): StoreCategory | null {
    return this.selectedPath[1] ?? null;
  }

  get selectedThirds(): StoreCategory[] {
    return subCategories(this.categories, this.selectedSub?.id ?? null);
  }

  // The breadcrumb: the categories above the chosen one
  get parentPath(): StoreCategory[] {
    return this.selectedPath.slice(0, -1);
  }

  ngOnInit(): void {
    this.categories = this.activatedRoute.snapshot.data['categories'] ?? [];
    this.activatedRoute.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const category = Number(params.get('category'));
      const page = Number(params.get('page'));
      this.categoryId = Number.isInteger(category) && category > 0 ? category : null;
      this.page = Number.isInteger(page) && page > 0 ? page : 1;
      this.load();
    });
  }

  selectCategory(categoryId: number | null): void {
    if (this.loading || categoryId === this.categoryId) return;
    this.navigate({ category: categoryId, page: null });
  }

  goToPage(page: number | null): void {
    if (page === null || this.loading || page === this.page || page < 1 || page > this.pageCount) return;
    this.navigate({ category: this.categoryId, page: page === 1 ? null : page });
  }

  retry(): void {
    this.load();
  }

  private navigate(queryParams: { category: number | null; page: number | null }): void {
    this.router.navigate([], { relativeTo: this.activatedRoute, queryParams });
  }

  private load(): void {
    const params = new PaginationParams();
    params.page_number = this.page;
    params.page_size = PRODUCTS_PAGE_SIZE;
    this.loading = true;
    this.loadFailed = false;
    this.storeProductService
      .loadPaginated(params, this.categoryId === null ? {} : { category_id: this.categoryId })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (result) => {
          this.products = result?.list ?? [];
          this.totalItems = result?.pagination_info?.total_items ?? this.products.length;
          // A page past the end (a stale link) goes back to the last page
          if (this.products.length === 0 && this.page > 1 && this.totalItems > 0) {
            this.goToPage(this.pageCount);
            return;
          }
          if (this.loaded) {
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
          }
          this.loaded = true;
        },
        error: () => (this.loadFailed = true),
      });
  }
}
