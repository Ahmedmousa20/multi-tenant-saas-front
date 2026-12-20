import { Component, computed, inject, input, model, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { ProductImage } from '@/models/merchant/product/product-image';
import { ProductOption, ProductOptionValue, ProductVariant } from '@/models/merchant/product/product';
import { GlobalFileUploadService } from '@/services/shared/file-upload.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { FileUploadConfig } from '@/constants/file-upload.url';
import { concatMap, finalize, from, switchMap } from 'rxjs';

const MAX_OPTIONS = 2;
const MAX_VALUES = 30;
const MAX_VALUE_IMAGES = 10;

// Where an uploaded photo goes: the main photo, an extra photo, or in place of this photo (its file name)
type PhotoTarget = 'main' | 'extra' | string;
// A name like "اللون" / "Color" makes the option a colour option (its values get swatches)
const COLOR_NAME = /(لون|الوان|ألوان|colou?r)/i;

// The main photo of the colour (or other value) of this combination that has photos, if any
export function colorPhotoOf(options: ProductOption[], variant: ProductVariant): string | null {
  for (let i = 0; i < variant.values.length; i++) {
    const photo = options[i]?.values.find((value) => value.value === variant.values[i])?.images?.[0];
    if (photo) return photo;
  }
  return null;
}

// The options of a product (colour, size...) and the table of their combinations (variants),
// each with its stock, optional price and photo. Edited outside the reactive form, like the images.
@Component({
  selector: 'app-product-options',
  imports: [FormsModule, TranslateModule, InputTextModule, DecimalPipe],
  templateUrl: './product-options.component.html',
  styleUrl: './product-options.component.scss',
})
export class ProductOptionsComponent {
  private translate = inject(TranslateService);
  private fileUploadService = inject(GlobalFileUploadService);
  private toastService = inject(ToastService);
  options = model.required<ProductOption[]>();
  variants = model.required<ProductVariant[]>();
  images = input<ProductImage[]>([]);
  basePrice = input<number | null>(null);
  // A photo uploaded for a colour; the parent adds it to the product photos
  imageUploaded = output<ProductImage>();

  // The colour whose photos are being uploaded ("option-value"), and the one whose picker is open
  uploadingFor: string | null = null;
  pickerFor: string | null = null;
  maxValueImages = MAX_VALUE_IMAGES;

  get uploading(): boolean {
    return this.uploadingFor !== null;
  }

  maxOptions = MAX_OPTIONS;
  // The text typed in the "add value" box of each option
  newValues: string[] = ['', ''];
  // Values for the "apply to all" row
  bulkStock: number | null = null;
  bulkPrice: number | null = null;

  readonly totalStock = computed(() =>
    this.variants().reduce((sum, variant) => sum + (Number(variant.stock_quantity) || 0), 0)
  );

  isColorOption(option: ProductOption): boolean {
    return option.values.some((value) => !!value.color_hex || value.images?.length > 0) || COLOR_NAME.test(option.name);
  }

  addOption(kind: 'color' | 'size' | 'other'): void {
    if (this.options().length >= MAX_OPTIONS) return;
    const keys = { color: 'PRODUCTS.OPTION_COLOR', size: 'PRODUCTS.OPTION_SIZE' } as const;
    const name = kind === 'other' ? '' : this.translate.instant(keys[kind]);
    this.options.set([...this.options(), { name, values: [] }]);
  }

  removeOption(index: number): void {
    this.options.set(this.options().filter((_, i) => i !== index));
    this.newValues.splice(index, 1);
    this.newValues.push('');
    this.rebuildVariants();
  }

  addValue(index: number, event?: Event): void {
    event?.preventDefault();
    const option = this.options()[index];
    // Several values can be typed at once, separated by commas
    const typed = (this.newValues[index] ?? '')
      .split(/[,،]/)
      .map((value) => value.trim())
      .filter((value) => value.length > 0 && value.length <= 50);
    for (const value of typed) {
      if (option.values.length >= MAX_VALUES) break;
      if (option.values.some((existing) => existing.value === value)) continue;
      option.values.push({ value, color_hex: null, images: [] });
    }
    this.newValues[index] = '';
    this.options.set([...this.options()]);
    this.rebuildVariants();
  }

  removeValue(optionIndex: number, valueIndex: number): void {
    const option = this.options()[optionIndex];
    option.values.splice(valueIndex, 1);
    this.options.set([...this.options()]);
    this.rebuildVariants();
  }

  // Renaming a value renames it in the variants too
  renameValue(optionIndex: number, valueIndex: number, newName: string): void {
    const option = this.options()[optionIndex];
    const old = option.values[valueIndex].value;
    const name = newName.trim();
    if (!name || name === old || option.values.some((value) => value.value === name)) return;
    option.values[valueIndex].value = name;
    for (const variant of this.variants()) {
      if (variant.values[optionIndex] === old) variant.values[optionIndex] = name;
    }
    this.options.set([...this.options()]);
    this.variants.set([...this.variants()]);
  }

  onOptionNameChange(): void {
    this.options.set([...this.options()]);
  }

  // One variant per combination of the values; the stock, price and photo of a combination that already existed are kept
  rebuildVariants(): void {
    const options = this.options().filter((option) => option.values.length > 0);
    if (options.length !== this.options().length || options.length === 0) {
      this.variants.set(options.length === 0 ? [] : this.variants());
      if (options.length === 0) return;
    }

    let combinations: string[][] = [[]];
    for (const option of this.options()) {
      if (option.values.length === 0) continue;
      combinations = combinations.flatMap((combination) => option.values.map((value) => [...combination, value.value]));
    }

    const usable = this.options().every((option) => option.values.length > 0);
    if (!usable) return;

    const previous = this.variants();
    this.variants.set(
      combinations.map(
        (values) =>
          previous.find((variant) => variant.values.join('\u0001') === values.join('\u0001')) ?? {
            id: null,
            values,
            price: null,
            stock_quantity: 0,
            image_file_name: null,
            is_active: true,
          }
      )
    );
  }

  valueKey(optionIndex: number, valueIndex: number): string {
    return `${optionIndex}-${valueIndex}`;
  }

  // Uploads photos for a colour (they also become product photos):
  // 'main' puts the photo first (the main photo), 'extra' adds the photos after it, a file name replaces that photo
  onValueFilesSelected(optionIndex: number, valueIndex: number, event: Event, target: PhotoTarget = 'extra'): void {
    const input = event.target as HTMLInputElement;
    const value = this.options()[optionIndex]?.values[valueIndex];
    const files = Array.from(input.files ?? []).filter((file) => this.isValidImage(file));
    input.value = '';
    if (!value || files.length === 0 || this.uploading) return;

    const room = target === 'extra' ? MAX_VALUE_IMAGES - value.images.length : 1;
    if (room <= 0) return;
    this.uploadingFor = this.valueKey(optionIndex, valueIndex);
    from(files.slice(0, room))
      .pipe(
        concatMap((file) => this.fileUploadService.readFile(file).pipe(switchMap((model) => this.fileUploadService.uploadFile(model)))),
        finalize(() => (this.uploadingFor = null))
      )
      .subscribe({
        next: (uploaded) => {
          const image = new ProductImage();
          image.id = null;
          image.file_name = uploaded.file_name;
          image.url = uploaded.url;
          this.imageUploaded.emit(image);
          this.placeImage(value, uploaded.file_name, target);
        },
        error: () => {
          // already shown to the user by the auth interceptor
        },
      });
  }

  // Which colour's picker is open, and for what
  pickerTarget: 'main' | 'extra' = 'extra';

  togglePicker(optionIndex: number, valueIndex: number, target: 'main' | 'extra' = 'extra'): void {
    const key = this.valueKey(optionIndex, valueIndex);
    const same = this.pickerFor === key && this.pickerTarget === target;
    this.pickerFor = same ? null : key;
    this.pickerTarget = target;
  }

  // A product photo clicked in the picker: the main photo, or an extra photo added / taken away
  pickImage(value: ProductOptionValue, fileName: string): void {
    if (this.pickerTarget === 'main') {
      this.placeImage(value, fileName, 'main');
      this.pickerFor = null;
    } else {
      this.toggleValueImage(value, fileName);
    }
  }

  // Adds a product photo to this colour, or takes it away
  toggleValueImage(value: ProductOptionValue, fileName: string): void {
    if (value.images.includes(fileName)) value.images = value.images.filter((file) => file !== fileName);
    else if (value.images.length < MAX_VALUE_IMAGES) value.images = [...value.images, fileName];
    this.changed();
  }

  // An extra photo becomes the main one; the old main photo becomes an extra photo
  setValueMainImage(value: ProductOptionValue, fileName: string): void {
    value.images = [fileName, ...value.images.filter((file) => file !== fileName)];
    this.changed();
  }

  removeValueImage(value: ProductOptionValue, fileName: string): void {
    value.images = value.images.filter((file) => file !== fileName);
    this.changed();
  }

  // The main photo is replaced (the old one leaves the colour; it stays in the product photos)
  private placeImage(value: ProductOptionValue, fileName: string, target: PhotoTarget): void {
    const others = value.images.filter((file) => file !== fileName);
    if (target === 'main') {
      value.images = [fileName, ...others.slice(value.images[0] === fileName ? 0 : 1)];
    } else if (target === 'extra') {
      value.images = value.images.includes(fileName) || value.images.length >= MAX_VALUE_IMAGES ? value.images : [...value.images, fileName];
    } else {
      value.images = value.images.map((file) => (file === target ? fileName : file)).filter((file, i, all) => all.indexOf(file) === i);
    }
    this.changed();
  }

  extraImages(value: ProductOptionValue): string[] {
    return value.images.slice(1);
  }

  // The photo shown for a combination: its colour's main photo, else the one chosen for it
  variantPhoto(variant: ProductVariant): string | null {
    return this.imageUrl(colorPhotoOf(this.options(), variant) ?? variant.image_file_name);
  }

  hasColorPhoto(variant: ProductVariant): boolean {
    return colorPhotoOf(this.options(), variant) !== null;
  }

  private changed(): void {
    this.options.set([...this.options()]);
    this.variants.set([...this.variants()]);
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

  variantLabel(variant: ProductVariant): string {
    return variant.values.join(' / ');
  }

  colorOf(optionIndex: number, value: string): string | null {
    return this.options()[optionIndex]?.values.find((item) => item.value === value)?.color_hex ?? null;
  }

  imageUrl(fileName: string | null): string | null {
    return this.images().find((image) => image.file_name === fileName)?.url ?? null;
  }

  // The photo of a variant: the next product image each time the thumbnail is clicked, then none
  cycleImage(variant: ProductVariant): void {
    const files = this.images().map((image) => image.file_name);
    if (files.length === 0) return;
    const index = variant.image_file_name ? files.indexOf(variant.image_file_name) : -1;
    variant.image_file_name = index + 1 < files.length ? files[index + 1] : null;
    this.variants.set([...this.variants()]);
  }

  applyToAll(): void {
    for (const variant of this.variants()) {
      if (this.bulkStock !== null && (this.bulkStock as unknown) !== '') variant.stock_quantity = Number(this.bulkStock);
      if (this.bulkPrice !== null && (this.bulkPrice as unknown) !== '') variant.price = Number(this.bulkPrice);
    }
    this.variants.set([...this.variants()]);
  }

  onVariantChange(): void {
    this.variants.set([...this.variants()]);
  }

  // Every option needs a name and at least one value; stock is a whole number ≥ 0; a price is ≥ 0
  get valid(): boolean {
    const names = this.options().map((option) => option.name.trim());
    return (
      this.options().every((option) => option.name.trim().length > 0 && option.values.length > 0) &&
      new Set(names).size === names.length &&
      this.variants().every(
        (variant) =>
          Number.isInteger(Number(variant.stock_quantity)) &&
          Number(variant.stock_quantity) >= 0 &&
          (variant.price === null || (variant.price as unknown) === '' || Number(variant.price) >= 0)
      )
    );
  }

  trackIndex(index: number): number {
    return index;
  }
}
