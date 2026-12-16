import { TranslateModule } from '@ngx-translate/core';
import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PaginatorModule } from 'primeng/paginator';
import { FormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { ProductModalComponent } from '../product-modal/product-modal.component';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { Product } from '@/models/merchant/product/product';
import { ProductFilter } from '@/models/merchant/product/product-filter';
import { Category } from '@/models/merchant/category/category';
import { ProductCounts } from '@/models/merchant/insights/merchant-insights';
import { ProductService } from '@/services/merchant/product.service';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';

export const PRODUCTS_PAGE_SIZE = 24;

@Component({
  selector: 'app-products-list',
  imports: [PaginatorModule, FormsModule, RouterModule, DecimalPipe, TranslateModule, PageHeaderComponent],
  templateUrl: './products-list.component.html',
  styleUrl: './products-list.component.scss',
})
export class ProductsListComponent extends BaseListComponent<
  Product,
  ProductModalComponent,
  ProductService,
  ProductFilter
> {
  dialogSize = {
    width: '100%',
    maxWidth: '1024px',
  };
  productService = inject(ProductService);
  filterModel: ProductFilter = Object.assign(new ProductFilter(), { is_active: true });
  // All the categories of the store, from the route resolver
  categories: Category[] = [];
  counts: ProductCounts | null = null;
  query = '';
  private readonly query$ = new Subject<string>();

  override get service() {
    return this.productService;
  }

  get archived(): boolean {
    return this.filterModel.is_active === false;
  }

  override initListComponent(): void {
    this.categories = this.activatedRoute.snapshot.data['categories'] ?? [];
    this.rows = PRODUCTS_PAGE_SIZE;
    this.paginationParams.page_size = PRODUCTS_PAGE_SIZE;
    this.appliedFilter = { ...this.filterModel };
    this.loadCounts();
    this.query$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((query) => {
        this.filterModel.search = query.trim() || null;
        this.search();
      });
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'PRODUCTS.PRODUCTS' }];
  }

  override reloadList(): void {
    super.reloadList();
    this.loadCounts();
  }

  loadCounts(): void {
    this.productService
      .getCounts()
      .pipe(takeUntil(this.destroy$))
      .subscribe({ next: (counts) => (this.counts = counts), error: () => (this.counts = null) });
  }

  updateQuery(query: string): void {
    this.query = query;
    this.query$.next(query);
  }

  showArchived(archived: boolean): void {
    if (this.archived === archived) return;
    this.filterModel.is_active = !archived;
    this.search();
  }

  override openDialog(model: Product): void {
    const viewMode = model.id ? ViewModeEnum.EDIT : ViewModeEnum.CREATE;
    // The product form offers the active categories only
    const lookups = { categories: this.categories.filter((category) => category.is_active) };
    this.openBaseDialog(ProductModalComponent as any, model, viewMode, lookups);
  }

  addOrEditModel(product?: Product): void {
    // A copy is edited, so the card changes only after a successful save
    this.openDialog(product ? product.clone<Product>() : new Product());
  }
}
