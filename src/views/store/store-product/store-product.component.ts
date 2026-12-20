import { AfterViewInit, Component, DestroyRef, ElementRef, inject, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, Subscription } from 'rxjs';
import { StorePriceTier, StoreProduct, StoreProductOption, StoreProductVariant } from '@/models/store/store-product';
import { PlaceOrder } from '@/models/store/place-order';
import { StoreOrderService } from '@/services/store/store-order.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { StoreProductService } from '@/services/store/store-product.service';
import { CartService } from '@/services/store/cart.service';
import { StoreShippingService } from '@/services/store/store-shipping.service';
import { PaginationParams } from '@/models/shared/pagination-params';
import { CustomValidators } from '@/validators/custom-validators';
import { markFormGroupTouched } from '@/utils/general-helper';
import { ValidationMessagesComponent } from '../../../shared/validation-message/validation-message.component';
import { ProductGalleryComponent } from '../shared/product-gallery/product-gallery.component';
import { ProductCardComponent } from '../shared/product-card/product-card.component';
import { CustomerFieldsComponent } from '../shared/customer-fields/customer-fields.component';
import { StoreCaptchaComponent } from '../shared/store-captcha/store-captcha.component';

// The product page (/store/:store/p/:id, the address customers share): photos, colour / size, packages,
// "add to basket", and an order form for this product alone ("buy now").
// The component is reused when the customer opens a related product, so it follows the route data.
@Component({
  selector: 'app-store-product',
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    TranslateModule,
    ValidationMessagesComponent,
    ProductGalleryComponent,
    ProductCardComponent,
    CustomerFieldsComponent,
    StoreCaptchaComponent,
  ],
  templateUrl: './store-product.component.html',
  styleUrl: './store-product.component.scss',
})
export class StoreProductComponent implements OnInit, AfterViewInit, OnDestroy {
  activatedRoute = inject(ActivatedRoute);
  router = inject(Router);
  fb = inject(FormBuilder);
  titleService = inject(Title);
  elementRef = inject(ElementRef);
  storeOrderService = inject(StoreOrderService);
  storeInfoService = inject(StoreInfoService);
  storeProductService = inject(StoreProductService);
  cart = inject(CartService);
  shipping = inject(StoreShippingService);
  ngZone = inject(NgZone);
  private destroyRef = inject(DestroyRef);

  @ViewChild(ProductGalleryComponent) gallery?: ProductGalleryComponent;
  @ViewChild(StoreCaptchaComponent) captcha?: StoreCaptchaComponent;
  @ViewChild('orderSection') orderSection?: ElementRef<HTMLElement>;

  // The CAPTCHA of the store (null = none): the order is sent only with its answer
  captchaSiteKey: string | null = null;
  captchaToken: string | null = null;

  declare product: StoreProduct;
  declare form: FormGroup;
  maxQuantity = CustomValidators.defaultLengths.ORDER_QUANTITY_MAX;
  submitting = false;

  // The chosen value of each option (colour, size...)
  selectedValues: (string | null)[] = [];
  // Shown when "add to basket" / "order" is pressed before a colour / size is chosen
  variantMissing = false;
  // A short "added" state on the basket button
  justAdded = false;
  private addedTimer?: ReturnType<typeof setTimeout>;

  // Other products of the same category
  relatedProducts: StoreProduct[] = [];
  private relatedSubscription?: Subscription;
  // The phone bar with the "Order now" button hides while the order form is on screen
  orderInView = false;
  private orderObserver?: IntersectionObserver;

  ngOnInit(): void {
    this.form = this.fb.group(new PlaceOrder().buildForm());
    this.shipping.load();
    this.captchaSiteKey = this.storeInfoService.info.captcha_site_key ?? null;

    // From the route resolver (an unknown product never reaches this component)
    this.activatedRoute.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      const isChange = !!this.product;
      this.product = data['product'];
      this.selectedValues = this.options.map(() => null);
      this.variantMissing = false;
      // The first combination on sale is chosen at first; the customer changes it with one tap
      const first = this.product.variants?.[0];
      if (first) this.selectedValues = [...first.values];
      this.galleryImages = this.computeGalleryImages();
      const brandName = this.storeInfoService.info.brand_name;
      this.titleService.setTitle(brandName ? `${this.product.name} | ${brandName}` : this.product.name);
      this.loadRelated();
      if (isChange) {
        // Another product in the same page: start again from one piece and the first photo
        this.quantityControl.setValue(1);
        this.gallery?.reset();
        window.scrollTo({ top: 0 });
      }
    });
  }

  ngAfterViewInit(): void {
    if (this.orderSection && 'IntersectionObserver' in window) {
      this.orderObserver = new IntersectionObserver(([entry]) =>
        this.ngZone.run(() => (this.orderInView = entry.isIntersecting))
      );
      this.orderObserver.observe(this.orderSection.nativeElement);
    }
  }

  ngOnDestroy(): void {
    this.relatedSubscription?.unsubscribe();
    this.orderObserver?.disconnect();
    clearTimeout(this.addedTimer);
    this.titleService.setTitle(this.storeInfoService.info.brand_name ?? '');
  }

  get quantityControl() {
    return this.form.get('quantity') as FormControl;
  }

  get quantity(): number {
    const value = Number(this.quantityControl.value);
    return Number.isInteger(value) && value > 0 ? value : 1;
  }

  // ---- Colour / size ----

  get options(): StoreProductOption[] {
    return this.product?.options ?? [];
  }

  get hasOptions(): boolean {
    return this.options.length > 0 && (this.product.variants?.length ?? 0) > 0;
  }

  // The combination matching every chosen value, if any
  get selectedVariant(): StoreProductVariant | undefined {
    if (!this.hasOptions) return undefined;
    return this.product.variants!.find((variant) => variant.values.every((value, index) => this.selectedValues[index] === value));
  }

  isColorOption(option: StoreProductOption): boolean {
    return option.values.some((value) => !!value.color_hex || value.images?.length > 0);
  }

  // A colour with photos is picked by its main photo
  hasPhotos(option: StoreProductOption): boolean {
    return option.values.some((value) => value.images?.length > 0);
  }

  // An option with one value (a product in one colour) needs no choice: it is not shown
  get visibleOptions(): { option: StoreProductOption; index: number }[] {
    return this.options.map((option, index) => ({ option, index })).filter((item) => item.option.values.length > 1);
  }

  // A value can be picked when a combination on sale has it together with the other chosen values
  isAvailable(optionIndex: number, value: string): boolean {
    return (this.product.variants ?? []).some(
      (variant) =>
        variant.values[optionIndex] === value &&
        variant.values.every((other, index) => index === optionIndex || !this.selectedValues[index] || this.selectedValues[index] === other)
    );
  }

  // Any combination on sale with this value (used when the other option has to change with it)
  private hasValue(optionIndex: number, value: string): boolean {
    return (this.product.variants ?? []).some((variant) => variant.values[optionIndex] === value);
  }

  selectValue(optionIndex: number, value: string): void {
    if (!this.hasValue(optionIndex, value)) return;
    const values = [...this.selectedValues];
    values[optionIndex] = value;
    // The other option keeps its value when the combination exists, otherwise it moves to one that does
    if (!this.product.variants!.some((variant) => variant.values.every((v, i) => values[i] === v))) {
      const match = this.product.variants!.find((variant) => variant.values[optionIndex] === value);
      if (match) values.splice(0, values.length, ...match.values);
    }
    this.selectedValues = values;
    this.variantMissing = false;

    // A colour with its own photos: the gallery shows them, from the main one
    const images = this.computeGalleryImages();
    if (images.join('\n') !== this.galleryImages.join('\n')) {
      this.galleryImages = images;
      this.gallery?.reset();
      return;
    }

    // Otherwise the photo of the chosen combination, when the merchant set one
    const photo =
      this.selectedVariant?.image_url ??
      this.product.variants!.find((variant) => variant.values[optionIndex] === value && variant.image_url)?.image_url;
    if (photo) this.gallery?.showImage(photo);
  }

  get variantName(): string | null {
    return this.selectedVariant ? this.selectedVariant.values.join(' / ') : null;
  }

  // ---- Prices ----

  // The price of one piece: the chosen variant's, or the product's
  get unitPrice(): number {
    return Number(this.selectedVariant?.price ?? this.product.price);
  }

  // The packages the customer can still order (within the quantity limit)
  get priceTiers(): StorePriceTier[] {
    return (this.product?.price_tiers ?? []).filter((tier) => tier.quantity > 0 && tier.quantity <= this.maxQuantity);
  }

  // The package whose piece count is exactly the chosen quantity, if any (the server applies the same rule)
  get activeTier(): StorePriceTier | undefined {
    return this.priceTiers.find((tier) => tier.quantity === this.quantity);
  }

  get total(): number {
    return this.activeTier ? Number(this.activeTier.price) : this.unitPrice * this.quantity;
  }

  // The shipping of the chosen governorate (null until one is chosen)
  get shippingFee(): number | null {
    return this.shipping.feeFor(this.form?.get('governorate')?.value);
  }

  // What the customer pays: the pieces and the shipping
  get orderTotal(): number {
    return this.total + (this.shippingFee ?? 0);
  }

  // The price of the pieces one by one, before any package
  get subtotal(): number {
    return this.unitPrice * this.quantity;
  }

  get packageSaving(): number {
    return Math.max(0, this.subtotal - this.total);
  }

  get images(): string[] {
    const images = this.product?.images ?? [];
    if (images.length) return images;
    return this.product?.image_url ? [this.product.image_url] : [];
  }

  // The photos in the gallery: those of the chosen colour when it has some, otherwise all the product photos
  galleryImages: string[] = [];

  private computeGalleryImages(): string[] {
    for (let i = 0; i < this.options.length; i++) {
      const photos = this.options[i].values.find((value) => value.value === this.selectedValues[i])?.images;
      if (photos?.length) return photos;
    }
    return this.images;
  }

  get summaryImage(): string | null {
    return this.selectedVariant?.image_url ?? this.galleryImages[0] ?? this.images[0] ?? null;
  }

  // The package with the lowest price per piece (marked "best value")
  get bestTier(): StorePriceTier | undefined {
    const tiers = this.priceTiers;
    if (tiers.length < 2) return undefined;
    return tiers.reduce((best, tier) => (Number(tier.price) / tier.quantity < Number(best.price) / best.quantity ? tier : best));
  }

  unitPriceOf(tier: StorePriceTier): number {
    return Number(tier.price) / tier.quantity;
  }

  // What the package saves compared with buying the pieces one by one
  saving(tier: StorePriceTier): number {
    return Math.max(0, this.unitPrice * tier.quantity - Number(tier.price));
  }

  chooseTier(tier: StorePriceTier): void {
    this.quantityControl.setValue(tier.quantity);
    this.quantityControl.markAsTouched();
  }

  changeQuantity(step: number): void {
    const next = Math.min(this.maxQuantity, Math.max(1, this.quantity + step));
    this.quantityControl.setValue(next);
    this.quantityControl.markAsTouched();
  }

  // ---- Basket and order ----

  private ensureVariant(): boolean {
    if (this.hasOptions && !this.selectedVariant) {
      this.variantMissing = true;
      this.elementRef.nativeElement.querySelector('.options')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return false;
    }
    return true;
  }

  addToCart(): void {
    if (!this.ensureVariant()) return;
    this.cart.add({
      product_id: this.product.id,
      variant_id: this.selectedVariant?.id ?? null,
      name: this.product.name,
      variant_name: this.variantName,
      image_url: this.summaryImage,
      unit_price: this.unitPrice,
      quantity: this.quantity,
      price_tiers: this.product.price_tiers ?? [],
    });
    this.justAdded = true;
    clearTimeout(this.addedTimer);
    this.addedTimer = setTimeout(() => (this.justAdded = false), 1800);
    this.cart.drawerOpen.set(true);
  }

  scrollToOrder(): void {
    if (!this.ensureVariant()) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.orderSection?.nativeElement.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // The first field gets the focus once the form is in view
    setTimeout(() => this.elementRef.nativeElement.querySelector('#customerName')?.focus({ preventScroll: true }), reduce ? 0 : 450);
  }

  placeOrder(): void {
    if (this.submitting) return;
    if (!this.ensureVariant()) return;

    markFormGroupTouched(this.form);
    if (this.form.invalid) {
      this.focusFirstInvalidField();
      return;
    }

    if (this.captchaSiteKey && !this.captchaToken) {
      this.captcha?.markMissing();
      return;
    }

    const { quantity, ...customer } = this.form.value;
    const model = Object.assign(new PlaceOrder(), customer, {
      lines: [{ product_id: this.product.id, variant_id: this.selectedVariant?.id ?? null, quantity: Number(quantity) }],
      captcha_token: this.captchaToken,
    });

    // The button stays disabled until the answer arrives, so a double tap cannot place two orders
    this.submitting = true;
    this.storeOrderService
      .placeOrder(model)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: (confirmation) => {
          this.router.navigate([this.storeInfoService.storeBase, 'order-confirmed', confirmation.order_number]);
        },
        // already shown to the user by the auth interceptor; the form keeps what was typed.
        // A CAPTCHA answer is good for one try only: a new one is needed.
        error: () => this.captcha?.reset(),
      });
  }

  private loadRelated(): void {
    this.relatedSubscription?.unsubscribe();
    this.relatedProducts = [];
    const paginationParams = new PaginationParams();
    paginationParams.page_size = 9;
    const currentId = this.product.id;
    this.relatedSubscription = this.storeProductService
      .loadPaginated(paginationParams, { category_id: this.product.category_id })
      .subscribe({
        next: (page) =>
          (this.relatedProducts = (page?.list ?? []).filter((product) => product.id !== currentId).slice(0, 8)),
        // The page works without them
        error: () => (this.relatedProducts = []),
      });
  }

  private focusFirstInvalidField(): void {
    const element: HTMLElement | null = this.elementRef.nativeElement.querySelector(
      'form .ng-invalid input, form input.ng-invalid, form textarea.ng-invalid, #quantity.ng-invalid'
    );
    element?.focus();
  }
}
