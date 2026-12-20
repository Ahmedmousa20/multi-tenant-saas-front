import { Component, DestroyRef, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { StoreInfoService } from '@/services/store/store-info.service';
import { ProductCardComponent } from '../shared/product-card/product-card.component';
import { mainCategories, mainCategoryOf } from '@/utils/store-categories';

// The home page shows a few products; "View all" opens the products page (paged by the server)
export const HOME_PRODUCTS_LIMIT = 8;

// The storefront listing: active products in active categories, newest first
@Component({
  selector: 'app-store-home',
  imports: [CommonModule, RouterModule, TranslateModule, ProductCardComponent],
  templateUrl: './store-home.component.html',
  styleUrl: './store-home.component.scss',
})
export class StoreHomeComponent implements OnInit {
  storeProductService = inject(StoreProductService);
  activatedRoute = inject(ActivatedRoute);
  storeInfoService = inject(StoreInfoService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('productsSection') productsSection?: ElementRef<HTMLElement>;
  @ViewChild('arrivalsRail') arrivalsRail?: ElementRef<HTMLElement>;

  // The newest products of the first page: they stay the same while the customer filters the grid
  newArrivals: StoreProduct[] = [];
  // A photo for each category tile: the first product of that category on the first page
  categoryImages: Record<number, string> = {};
  products: StoreProduct[] = [];
  categories: StoreCategory[] = [];
  filterModel: StoreProductFilter = new StoreProductFilter();
  totalItems = 0;
  private pageNumber = 1;
  loading = false;
  readonly homeLimit = HOME_PRODUCTS_LIMIT;
  failedLoad: { categoryId: number | null; append: boolean } | null = null;

  ngOnInit(): void {
    // The first page and the categories come from the route resolvers
    const firstPage: PaginatedList<StoreProduct> | null = this.activatedRoute.snapshot.data['list'];
    // Tiles and chips show main categories; a main category also shows the products of its sub categories
    const allCategories: StoreCategory[] = this.activatedRoute.snapshot.data['categories'] ?? [];
    this.categories = mainCategories(allCategories);
    if (firstPage) {
      this.setPage(firstPage, false);
      this.newArrivals = this.products.slice(0, 8);
      for (const product of this.products) {
        const mainId = mainCategoryOf(allCategories, product.category_id)?.id;
        if (product.image_url && mainId !== undefined && !this.categoryImages[mainId]) {
          this.categoryImages[mainId] = product.image_url;
        }
      }
    } else {
      this.failedLoad = { categoryId: null, append: false };
    }

    // The header's "All products" link opens #products
    this.activatedRoute.fragment.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((fragment) => {
      if (fragment === 'products') setTimeout(() => this.scrollToProducts());
    });
  }

  get brandName(): string {
    return this.storeInfoService.info.brand_name ?? '';
  }

  get brandInitial(): string {
    return Array.from(this.brandName.trim())[0]?.toUpperCase() ?? '';
  }

  // The merchant's own cover picture (Store appearance page); null = the default hero in the brand colour
  get coverImage(): string | null {
    return this.storeInfoService.info.hero_image_url ?? null;
  }

  // Up to three photos for the hero
  get heroImages(): string[] {
    return this.newArrivals
      .map((product) => product.image_url)
      .filter((url): url is string => !!url)
      .slice(0, 3);
  }

  scrollToProducts(): void {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.productsSection?.nativeElement.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // A category tile filters the grid and brings it into view
  openCategory(categoryId: number): void {
    this.selectCategory(categoryId);
    this.scrollToProducts();
  }

  // Moves the new arrivals row by about one screen width
  scrollRail(step: number): void {
    const rail = this.arrivalsRail?.nativeElement;
    if (!rail) return;
    const rtl = document.documentElement.dir === 'rtl';
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({ left: rail.clientWidth * 0.85 * step * (rtl ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' });
  }

  // null = all the categories
  selectCategory(categoryId: number | null): void {
    if (this.loading || (this.isSelected(categoryId) && !this.failedLoad)) return;

    this.loadPage(categoryId, false);
  }

  retryLoad(): void {
    if (this.failedLoad && !this.loading) {
      this.loadPage(this.failedLoad.categoryId, this.failedLoad.append);
    }
  }

  // The products shown on the home page
  get shownProducts(): StoreProduct[] {
    return this.products.slice(0, HOME_PRODUCTS_LIMIT);
  }

  // "View all" keeps the chosen category
  get viewAllParams(): Record<string, number> | null {
    const categoryId = this.filterModel.category_id ?? null;
    return categoryId === null ? null : { category: categoryId };
  }

  isSelected(categoryId: number | null): boolean {
    return (this.filterModel.category_id ?? null) === categoryId;
  }

  private loadPage(categoryId: number | null, append: boolean): void {
    const paginationParams = new PaginationParams();
    paginationParams.page_number = append ? this.pageNumber + 1 : 1;
    paginationParams.page_size = append ? STORE_PAGE_SIZE : HOME_PRODUCTS_LIMIT;

    const filter = categoryId === null ? {} : { category_id: categoryId };

    this.loading = true;
    this.storeProductService
      .loadPaginated(paginationParams, filter)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (page) => {
          this.failedLoad = null;
          this.filterModel.category_id = categoryId;
          this.pageNumber = paginationParams.page_number;
          this.setPage(page, append);
        },
        error: () => (this.failedLoad = { categoryId, append }),
      });
  }

  private setPage(page: PaginatedList<StoreProduct>, append: boolean): void {
    const list = page?.list ?? [];
    this.products = append ? [...this.products, ...list] : list;
    this.totalItems = page?.pagination_info?.total_items ?? this.products.length;
  }
}
