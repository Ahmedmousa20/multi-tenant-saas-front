import { ValidationMessagesComponent } from './../../../../shared/validation-message/validation-message.component';
import { Component, ElementRef, Inject, inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { Product } from '@/models/merchant/product/product';
import { ProductImage } from '@/models/merchant/product/product-image';
import { ProductPriceTier } from '@/models/merchant/product/product';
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

  // The options of the category dropdown: the active categories
  categories: { id: number; name: string }[] = [];
  // The images of the product in display order (the first one is the main image)
  images: ProductImage[] = [];
  uploading = false;
  // Quantity packages, edited outside the reactive form like the images
  priceTiers: ProductPriceTier[] = [];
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
    });
    return this.model;
  }

  override initPopup() {
    this.model = this.data.model;
    this.viewMode = this.data.viewMode;
    this.isCreateMode = this.viewMode == ViewModeEnum.CREATE;
    this.images = [...(this.model.images ?? [])];
    this.priceTiers = (this.model.price_tiers ?? []).map((tier) => ({ ...tier }));
    this.fillCategories();
  }

  override buildForm() {
    this.form = this.fb.group(this.model.buildForm());
  }

  beforeSave(model: Product, form: FormGroup) {
    // Nothing is saved while an image is still being uploaded
    return form.valid && !this.uploading && this.tiersValid;
  }

  afterSave() {
    const successObject = { messages: ['COMMON.SAVED_SUCCESSFULLY'] };
    this.alertService.showSuccessMessage(successObject);
  }

  // A product can stay in a category that was deactivated after it was chosen:
  // that category is kept in the list so the form still shows it.
  private fillCategories(): void {
    const activeCategories: { id: number; name: string }[] = this.data.lookups?.categories ?? [];
    this.categories = activeCategories.map((category) => ({ id: category.id, name: category.name }));

    const currentId = this.model.category_id;
    if (currentId && !this.categories.some((category) => category.id === currentId)) {
      this.categories.push({ id: currentId, name: this.model.category_name ?? '' });
    }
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
