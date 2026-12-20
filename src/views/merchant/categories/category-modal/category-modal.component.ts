import { ValidationMessagesComponent } from './../../../../shared/validation-message/validation-message.component';
import { Component, Inject, inject, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { Category, SubCategory } from '@/models/merchant/category/category';
import { BasePopupComponent } from '@/abstracts/base-components/base-popup/base-popup.component';
import { AlertService } from '@/services/shared/alert.service';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { GenericCheckboxComponent } from '../../../../shared/geniric-checkbox/geniric-checkbox.component';
import { GeniricAstricComponent } from '../../../../shared/geniric-astric/geniric-astric.component';
import { CategoryService } from '@/services/merchant/category.service';
import { CustomValidators } from '@/validators/custom-validators';

// Add / edit a main category together with its sub categories (add, rename, turn off, remove).
@Component({
  selector: 'app-category-modal',
  imports: [
    InputTextModule,
    ReactiveFormsModule,
    TranslateModule,
    GenericCheckboxComponent,
    ValidationMessagesComponent,
    GeniricAstricComponent,
  ],
  templateUrl: './category-modal.component.html',
  styleUrl: './category-modal.component.scss',
})
export class CategoryModalComponent extends BasePopupComponent<Category> implements OnInit {
  declare model: Category;
  declare form: FormGroup;
  alertService = inject(AlertService);
  fb = inject(FormBuilder);
  isCreateMode = false;
  declare viewMode: ViewModeEnum;
  private categoryService = inject(CategoryService);

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    super();
  }

  get nameControl() {
    return this.form.get('name') as FormControl;
  }

  get subCategories(): FormArray<FormGroup> {
    return this.form.get('sub_categories') as FormArray<FormGroup>;
  }

  // A sub category opened on its own (not from the list of main categories) has no sub categories of its own
  get isSubCategory(): boolean {
    return !!this.model.parent_id;
  }

  override saveFail(error: Error): void {
    // The error message is shown by the auth interceptor; the popup stays open so the user can fix the input
  }

  override prepareModel(model: Category, form: FormGroup): Category | Observable<Category> {
    const value = form.getRawValue();
    this.model = Object.assign(model, {
      name: value.name,
      is_active: value.is_active,
      sub_categories: this.isSubCategory ? undefined : this.toSubCategories(value.sub_categories, 2),
    });
    return this.model;
  }

  override initPopup() {
    this.model = this.data.model;
    this.viewMode = this.data.viewMode;
    this.isCreateMode = this.viewMode == ViewModeEnum.CREATE;
  }

  override buildForm() {
    this.form = this.fb.group(this.model.buildForm());
    this.form.addControl('sub_categories', this.fb.array<FormGroup>([]));
    this.setSubCategories(this.model.sub_categories ?? []);

    // The list row does not say which sub categories hold products: the full category does
    if (!this.isCreateMode && this.model.id) {
      this.categoryService.getById(this.model.id).subscribe({
        next: (category) => {
          if (this.subCategories.dirty) return;
          this.model.row_version = category.row_version;
          this.setSubCategories(category.sub_categories ?? []);
        },
      });
    }
  }

  // The categories under a sub category (third level); null while they are not loaded yet
  childrenOf(row: FormGroup): FormArray<FormGroup> | null {
    return (row.get('sub_categories') as FormArray<FormGroup> | null) ?? null;
  }

  // Which sub categories show their third level
  expanded = new Set<FormGroup>();

  toggleExpanded(row: FormGroup): void {
    if (this.expanded.has(row)) this.expanded.delete(row);
    else this.expanded.add(row);
  }

  // list = the main category's sub categories, or the third level of one of them
  addSubCategory(list: FormArray<FormGroup> = this.subCategories, level = 2, owner?: FormGroup): void {
    list.push(this.subCategoryGroup({ id: null, name: '', is_active: true, products_count: 0, sub_categories: [] }, level));
    list.markAsDirty();
    if (owner) this.expanded.add(owner);
    // Focus the new name box
    setTimeout(() => {
      const selector = owner ? `[data-row-list="${this.rowKey(owner)}"] > .sub-row input[type=text]` : '.sub-list > .sub-row > .sub-line input[type=text]';
      const inputs = document.querySelectorAll<HTMLInputElement>(selector);
      inputs[inputs.length - 1]?.focus();
    });
  }

  removeSubCategory(list: FormArray<FormGroup>, index: number): void {
    const row = list.at(index);
    if (this.blocksRemoval(row)) return;
    this.expanded.delete(row);
    list.removeAt(index);
    list.markAsDirty();
  }

  productsCount(row: FormGroup): number {
    return row.get('products_count')?.value ?? 0;
  }

  // A row that holds products, or whose third level holds products, cannot be removed
  blocksRemoval(row: FormGroup): boolean {
    return this.productsCount(row) > 0 || (this.childrenOf(row)?.controls ?? []).some((child) => this.productsCount(child) > 0);
  }

  // A stable key for a row, used to find its third level list in the page
  rowKey(row: FormGroup): number {
    let key = this.rowKeys.get(row);
    if (key === undefined) {
      key = this.rowKeys.size + 1;
      this.rowKeys.set(row, key);
    }
    return key;
  }
  private rowKeys = new Map<FormGroup, number>();

  beforeSave(model: Category, form: FormGroup) {
    form.markAllAsTouched();
    return form.valid;
  }

  afterSave() {
    const successObject = { messages: ['COMMON.SAVED_SUCCESSFULLY'] };
    this.alertService.showSuccessMessage(successObject);
  }

  private setSubCategories(subs: SubCategory[]): void {
    this.subCategories.clear();
    this.expanded.clear();
    subs.forEach((sub) => this.subCategories.push(this.subCategoryGroup(sub, 2)));
  }

  // Level 2 rows carry their third level (when it is loaded); level 3 rows have nothing under them
  private subCategoryGroup(sub: SubCategory, level: number): FormGroup {
    const group = this.fb.group({
      id: [sub.id ?? null],
      name: [sub.name, [Validators.required, Validators.pattern(/\S/), Validators.maxLength(CustomValidators.defaultLengths.NAME_MAX)]],
      is_active: [sub.is_active ?? true],
      products_count: [sub.products_count ?? 0],
    }) as FormGroup;
    if (level === 2 && sub.sub_categories) {
      group.addControl('sub_categories', this.fb.array(sub.sub_categories.map((child) => this.subCategoryGroup(child, 3))));
    }
    return group;
  }

  // Form values -> what the API takes. A level 2 row whose third level was not loaded sends null (left as it is)
  private toSubCategories(rows: SubCategory[], level: number): SubCategory[] {
    return rows.map((row) => ({
      id: row.id ?? null,
      name: (row.name ?? '').trim(),
      is_active: row.is_active,
      sub_categories: level === 2 && row.sub_categories ? this.toSubCategories(row.sub_categories, 3) : null,
    }));
  }
}
