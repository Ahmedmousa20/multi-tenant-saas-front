import { Component, ElementRef, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { finalize } from 'rxjs';
import { StoreProduct } from '@/models/store/store-product';
import { PlaceOrder } from '@/models/store/place-order';
import { StoreOrderService } from '@/services/store/store-order.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { LanguageService } from '@/services/shared/language.service';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { GOVERNORATES } from '@/constants/governorates';
import { CustomValidators } from '@/validators/custom-validators';
import { markFormGroupTouched } from '@/utils/general-helper';
import { ValidationMessagesComponent } from '../../../shared/validation-message/validation-message.component';
import { GeniricAstricComponent } from '../../../shared/geniric-astric/geniric-astric.component';

// The product page (/p/:id, the address customers share) with the order form.
// There is no cart and no customer account: one product, one form, one order.
@Component({
  selector: 'app-store-product',
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    TranslateModule,
    InputTextModule,
    TextareaModule,
    Select,
    ValidationMessagesComponent,
    GeniricAstricComponent,
  ],
  templateUrl: './store-product.component.html',
  styleUrl: './store-product.component.scss',
})
export class StoreProductComponent implements OnInit, OnDestroy {
  activatedRoute = inject(ActivatedRoute);
  router = inject(Router);
  fb = inject(FormBuilder);
  titleService = inject(Title);
  elementRef = inject(ElementRef);
  storeOrderService = inject(StoreOrderService);
  storeInfoService = inject(StoreInfoService);
  languageService = inject(LanguageService);

  declare product: StoreProduct;
  declare form: FormGroup;
  selectedImage: string | null = null;
  governorates: { label: string; value: string }[] = [];
  maxQuantity = CustomValidators.defaultLengths.ORDER_QUANTITY_MAX;
  submitting = false;
  private languageSubscription = this.languageService.languageChanged$.subscribe(() =>
    this.fillGovernorates()
  );

  ngOnInit(): void {
    // From the route resolver (an unknown product never reaches this component)
    this.product = this.activatedRoute.snapshot.data['product'];
    this.selectedImage = this.product.images?.[0] ?? this.product.image_url ?? null;
    this.form = this.fb.group(new PlaceOrder().buildForm());
    this.fillGovernorates();

    const brandName = this.storeInfoService.info.brand_name;
    this.titleService.setTitle(brandName ? `${this.product.name} | ${brandName}` : this.product.name);
  }

  ngOnDestroy(): void {
    this.languageSubscription.unsubscribe();
    this.titleService.setTitle(this.storeInfoService.info.brand_name ?? '');
  }

  get quantityControl() {
    return this.form.get('quantity') as FormControl;
  }

  get customerNameControl() {
    return this.form.get('customer_name') as FormControl;
  }

  get phoneControl() {
    return this.form.get('phone') as FormControl;
  }

  get governorateControl() {
    return this.form.get('governorate') as FormControl;
  }

  get cityControl() {
    return this.form.get('city') as FormControl;
  }

  get addressControl() {
    return this.form.get('address') as FormControl;
  }

  get notesControl() {
    return this.form.get('notes') as FormControl;
  }

  get quantity(): number {
    const value = Number(this.quantityControl.value);
    return Number.isInteger(value) && value > 0 ? value : 1;
  }

  get total(): number {
    return this.product.price * this.quantity;
  }

  // The stored value is always the Arabic name; only the label follows the language
  fillGovernorates(): void {
    const isArabic = this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
    this.governorates = GOVERNORATES.map((governorate) => ({
      label: isArabic ? governorate.value : governorate.label_en,
      value: governorate.value,
    }));
  }

  changeQuantity(step: number): void {
    const next = Math.min(this.maxQuantity, Math.max(1, this.quantity + step));
    this.quantityControl.setValue(next);
    this.quantityControl.markAsTouched();
  }

  placeOrder(): void {
    if (this.submitting) return;

    markFormGroupTouched(this.form);
    if (this.form.invalid) {
      this.focusFirstInvalidField();
      return;
    }

    const model = Object.assign(new PlaceOrder(), { ...this.form.value }, { product_id: this.product.id });

    // The button stays disabled until the answer arrives, so a double tap cannot place two orders
    this.submitting = true;
    this.storeOrderService
      .placeOrder(model)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: (confirmation) => {
          this.router.navigate(['/order-confirmed', confirmation.order_number]);
        },
        error: () => {
          // already shown to the user by the auth interceptor; the form keeps what was typed
        },
      });
  }

  private focusFirstInvalidField(): void {
    const element: HTMLElement | null = this.elementRef.nativeElement.querySelector(
      'form .ng-invalid input, form input.ng-invalid, form textarea.ng-invalid'
    );
    element?.focus();
  }
}
