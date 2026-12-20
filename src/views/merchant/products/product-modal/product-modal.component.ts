import { ValidationMessagesComponent } from './../../../../shared/validation-message/validation-message.component';
import { Component, ElementRef, Inject, inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { Product } from '@/models/merchant/product/product';
import { ProductImage } from '@/models/merchant/product/product-image';
import { ProductOption, ProductPriceTier, ProductVariant } from '@/models/merchant/product/product';
import { colorPhotoOf, ProductOptionsComponent } from '../product-options/product-options.component';
import { FormsModule } from '@angular/forms';
import { BasePopupComponent } from '@/abstracts/base-components/base-popup/base-popup.component';
import { AlertService } from '@/services/shared/alert.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { GlobalFileUploadService } from '@/services/shared/file-upload.service';
import { FileUploadConfig } from '@/constants/file-upload.url';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { concatMap, finalize, from, Observable, switchMap } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { GenericCheckboxComponent } from '../../../../shared/geniric-checkbox/geniric-checkbox.component';
import { GeniricAstricComponent } from '../../../../shared/geniric-astric/geniric-astric.component';

// A category as the product list passes it to the dialog
interface CategoryLookup {
  id: number;
  name: string;
  parent_id?: number | null;
  parent_name?: string | null;
}

// A row of the category dropdown. A heading row (a main category that has sub categories) cannot be
// picked; its id is negative so it never matches a real category.
interface CategoryOption {
  id: number;
  name: string;
  parent: string | null;
  heading: boolean;
  search: string;
}

@Component({
  selector: 'app-product-modal',
  imports: [
    InputTextModule,
    TextareaModule,
    Select,
    ReactiveFormsModule,
    FormsModule,
    TranslateModule,
    GenericCheckboxComponent,
    ValidationMessagesComponent,
    GeniricAstricComponent,
    ProductOptionsComponent,
  ],
  templateUrl: './product-modal.component.html',
  styleUrl: './product-modal.component.scss',
})
export class ProductModalComponent extends BasePopupComponent<Product> implements OnInit {
  declare model: Product;
  declare form: FormGroup;
  alertService = inject(AlertService);
  toastService = inject(ToastService);
  fileUploadService = inject(GlobalFileUploadService);
  fb = inject(FormBuilder);
  isCreateMode = false;
  declare viewMode: ViewModeEnum;

  // The rows of the category dropdown: active categories, each sub category under a heading row of its
  // main category. Products go on a leaf only, so a main category that has sub categories is a heading.
  categories: CategoryOption[] = [];
  // The images of the product in display order (the first one is the main image)
  images: ProductImage[] = [];
  uploading = false;
  // Quantity packages, edited outside the reactive form like the images
  priceTiers: ProductPriceTier[] = [];
  // Colour, size... and their combinations, edited outside the reactive form too
  options: ProductOption[] = [];
  variants: ProductVariant[] = [];
  @ViewChild(ProductOptionsComponent) optionsEditor?: ProductOptionsComponent;
  imageAccept = FileUploadConfig.IMAGE_ACCEPT;
  @ViewChild('fileUploader') fileUploader!: ElementRef<HTMLInputElement>;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    super();
  }

  get nameControl() {
    return this.form.get('name') as FormControl;
  }

  get descriptionControl() {
    return this.form.get('description') as FormControl;
  }

  get priceControl() {
    return this.form.get('price') as FormControl;
  }

  get categoryControl() {
    return this.form.get('category_id') as FormControl;
  }

  get stockQuantityControl() {
    return this.form.get('stock_quantity') as FormControl;
  }

  override saveFail(error: Error): void {
    // The error message is shown by the auth interceptor; the popup stays open so the user can fix the input
  }

  override prepareModel(model: Product, form: FormGroup): Product | Observable<Product> {
    this.model = Object.assign(model, { ...form.value }, {
      images: [...this.images],
      price_tiers: this.priceTiers.map((tier) => ({ quantity: tier.quantity, price: tier.price })),
      options: this.options,
      // A combination of a colour that has photos always shows that colour's main photo (set by the server)
      variants: this.variants.map((variant) =>
        colorPhotoOf(this.options, variant) ? { ...variant, image_file_name: null } : variant
      ),
    });
    return this.model;
  }

  override initPopup() {
    this.model = this.data.model;
    this.viewMode = this.data.viewMode;
    this.isCreateMode = this.viewMode == ViewModeEnum.CREATE;
    this.images = [...(this.model.images ?? [])];
    this.priceTiers = (this.model.price_tiers ?? []).map((tier) => ({ ...tier }));
    this.options = (this.model.options ?? []).map((option) => ({ name: option.name, values: option.values.map((value) => ({ ...value, images: [...(value.images ?? [])] })) }));
    this.variants = (this.model.variants ?? []).map((variant) => ({ ...variant, values: [...variant.values] }));
    this.fillCategories();
  }

  override buildForm() {
    this.form = this.fb.group(this.model.buildForm());
    this.onVariantsChange(this.variants);
  }

  beforeSave(model: Product, form: FormGroup) {
    // Nothing is saved while an image is still being uploaded
    return form.valid && !this.uploading && !this.optionsEditor?.uploading && this.tiersValid && (this.optionsEditor?.valid ?? true);
  }

  afterSave() {
    const successObject = { messages: ['COMMON.SAVED_SUCCESSFULLY'] };
    this.alertService.showSuccessMessage(successObject);
  }

  // A product can stay in a category that was deactivated after it was chosen:
  // that category is kept in the list so the form still shows it.
  private fillCategories(): void {
    const active: CategoryLookup[] = this.data.lookups?.categories ?? [];
    const subsOf = new Map<number, CategoryLookup[]>();
    for (const category of active) {
      if (category.parent_id) subsOf.set(category.parent_id, [...(subsOf.get(category.parent_id) ?? []), category]);
    }

    const rows: CategoryOption[] = [];
    const addSubs = (parentId: number, parentName: string) => {
      rows.push({ id: -parentId, name: parentName, parent: null, heading: true, search: parentName });
      for (const sub of subsOf.get(parentId) ?? []) {
        rows.push({ id: sub.id, name: sub.name, parent: parentName, heading: false, search: `${parentName} ${sub.name}` });
      }
      subsOf.delete(parentId);
    };

    for (const category of active) {
      if (category.parent_id) continue;
      if (subsOf.has(category.id)) addSubs(category.id, category.name);
      else rows.push({ id: category.id, name: category.name, parent: null, heading: false, search: category.name });
    }
    // Active sub categories of a main category that is not in the list (deactivated)
    for (const [parentId, subs] of [...subsOf]) addSubs(parentId, subs[0].parent_name ?? '');

    const currentId = this.model.category_id;
    if (currentId && !rows.some((row) => row.id === currentId)) {
      const name = this.model.category_name ?? '';
      rows.push({ id: currentId, name, parent: null, heading: false, search: name });
    }
    this.categories = rows;
  }

  // Every chosen file is uploaded at once; the product keeps only the returned file name
  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.fileUploader.nativeElement.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter((file) => this.isValidImage(file));
    if (validFiles.length === 0) return;

    this.uploading = true;
    from(validFiles)
      .pipe(
        concatMap((file) =>
          this.fileUploadService
            .readFile(file)
            .pipe(switchMap((model) => this.fileUploadService.uploadFile(model)))
        ),
        finalize(() => (this.uploading = false))
      )
      .subscribe({
        next: (uploaded) => {
          const image = new ProductImage();
          image.id = null;
          image.file_name = uploaded.file_name;
          image.url = uploaded.url;
          this.images.push(image);
        },
        error: () => {
          // already shown to the user by the auth interceptor
        },
      });
  }

  get tiersValid(): boolean {
    const quantities = this.priceTiers.map((tier) => tier.quantity);
    return (
      this.priceTiers.every(
        (tier) => Number.isInteger(tier.quantity) && tier.quantity >= 1 && tier.price != null && tier.price >= 0
      ) && new Set(quantities).size === quantities.length
    );
  }

  addTier(): void {
    const nextQuantity = Math.max(1, ...this.priceTiers.map((tier) => tier.quantity)) + 1;
    const price = Number(this.priceControl.value ?? 0) * nextQuantity;
    this.priceTiers = [...this.priceTiers, { quantity: nextQuantity, price }];
  }

  removeTier(tier: ProductPriceTier): void {
    this.priceTiers = this.priceTiers.filter((item) => item !== tier);
  }

  removeImage(image: ProductImage): void {
    this.images = this.images.filter((item) => item !== image);
    // A variant or a colour that showed this photo no longer shows it
    for (const variant of this.variants) {
      if (variant.image_file_name === image.file_name) variant.image_file_name = null;
    }
    for (const option of this.options) {
      for (const value of option.values) value.images = value.images.filter((file) => file !== image.file_name);
    }
    this.options = [...this.options];
  }

  // With variants, the stock is entered per variant and the product stock is their total
  onVariantsChange(variants: ProductVariant[]): void {
    this.variants = variants;
    const stock = this.stockQuantityControl;
    if (variants.length > 0) {
      stock.setValue(variants.reduce((sum, variant) => sum + (Number(variant.stock_quantity) || 0), 0), { emitEvent: false });
      if (stock.enabled) stock.disable({ emitEvent: false });
    } else if (stock.disabled) {
      stock.enable({ emitEvent: false });
    }
  }

  // A photo uploaded for a colour is also one of the product photos
  onOptionImageUploaded(image: ProductImage): void {
    this.images = [...this.images, image];
  }

  // The first image is the one shown in the lists
  setAsMain(image: ProductImage): void {
    this.images = [image, ...this.images.filter((item) => item !== image)];
  }

  private isValidImage(file: File): boolean {
    if (!FileUploadConfig.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.toastService.show('error', 'COMMON.FILE_TYPE_NOT_ALLOWED');
      return false;
    }
    if (file.size > FileUploadConfig.MAX_FILE_SIZE * 1024 * 1024) {
      this.toastService.show('error', 'COMMON.FILE_TOO_LARGE');
      return false;
    }
    return true;
  }
}
