import { TranslateModule } from '@ngx-translate/core';
import { Component, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { PaginatorModule } from 'primeng/paginator';
import { InputTextModule } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { CategoryModalComponent } from '../category-modal/category-modal.component';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { Category } from '@/models/merchant/category/category';
import { CategoryFilter } from '@/models/merchant/category/category-filter';
import { CategoryService } from '@/services/merchant/category.service';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { BreedCrumbComponent } from '../../../../shared/breed-crumb/breed-crumb.component';
import { GeniricStatusIconComponent } from '../../../../shared/geniric-status-icon/geniric-status-icon.component';

@Component({
  selector: 'app-categories-list',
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
  templateUrl: './categories-list.component.html',
  styleUrl: './categories-list.component.scss',
})
export class CategoriesListComponent extends BaseListComponent<
  Category,
  CategoryModalComponent,
  CategoryService,
  CategoryFilter
> {
  dialogSize = {
    width: '100%',
    maxWidth: '560px',
  };
  categoryService = inject(CategoryService);
  filterModel: CategoryFilter = new CategoryFilter();

  override get service() {
    return this.categoryService;
  }

  override initListComponent(): void {}

  // The list shows main categories; their sub categories are edited inside the main category's popup
  override loadList() {
    return this.service.loadPaginated(this.paginationParams, { ...(this.appliedFilter ?? {}), main_only: true });
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'CATEGORIES.CATEGORIES' }];
  }

  override openDialog(model: Category): void {
    const viewMode = model.id ? ViewModeEnum.EDIT : ViewModeEnum.CREATE;
    this.openBaseDialog(CategoryModalComponent as any, model, viewMode);
  }

  addOrEditModel(category?: Category): void {
    // A copy is edited, so the row in the table changes only after a successful save
    this.openDialog(category ? category.clone<Category>() : new Category());
  }
}
