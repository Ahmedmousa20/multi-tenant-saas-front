import { TranslateModule } from '@ngx-translate/core';
import { Component, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { PaginatorModule } from 'primeng/paginator';
import { InputTextModule } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { ProductModalComponent } from '../product-modal/product-modal.component';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { Product } from '@/models/merchant/product/product';
import { ProductFilter } from '@/models/merchant/product/product-filter';
import { Category } from '@/models/merchant/category/category';
import { ProductService } from '@/services/merchant/product.service';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { BreedCrumbComponent } from '../../../../shared/breed-crumb/breed-crumb.component';
import { GeniricStatusIconComponent } from '../../../../shared/geniric-status-icon/geniric-status-icon.component';

@Component({
  selector: 'app-products-list',
  imports: [
    InputTextModule,
    TableModule,
    CommonModule,
    PaginatorModule,
    FormsModule,
    Select,
    BreedCrumbComponent,
    TranslateModule,
    GeniricStatusIconComponent,
  ],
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
  filterModel: ProductFilter = new ProductFilter();
  // All the categories of the store, from the route resolver
  categories: Category[] = [];

  override get service() {
    return this.productService;
  }

  override initListComponent(): void {
    this.categories = this.activatedRoute.snapshot.data['categories'] ?? [];
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'PRODUCTS.PRODUCTS' }];
  }

  override openDialog(model: Product): void {
    const viewMode = model.id ? ViewModeEnum.EDIT : ViewModeEnum.CREATE;
    // The product form offers the active categories only
    const lookups = { categories: this.categories.filter((category) => category.is_active) };
    this.openBaseDialog(ProductModalComponent as any, model, viewMode, lookups);
  }

  addOrEditModel(product?: Product): void {
    // A copy is edited, so the row in the table changes only after a successful save
    this.openDialog(product ? product.clone<Product>() : new Product());
  }
}
