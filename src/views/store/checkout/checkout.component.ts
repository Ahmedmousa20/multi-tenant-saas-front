import { Component, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { PlaceOrder } from '@/models/store/place-order';
import { CartItem, CartService } from '@/services/store/cart.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { StoreOrderService } from '@/services/store/store-order.service';
import { StoreShippingService } from '@/services/store/store-shipping.service';
import { markFormGroupTouched } from '@/utils/general-helper';
import { CustomerFieldsComponent } from '../shared/customer-fields/customer-fields.component';
import { StoreCaptchaComponent } from '../shared/store-captcha/store-captcha.component';

// /store/:store/checkout — the order form for everything in the basket: one order with one line per product and variant
@Component({
  selector: 'app-checkout',
  imports: [DecimalPipe, ReactiveFormsModule, RouterModule, TranslateModule, CustomerFieldsComponent, StoreCaptchaComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
})
export class CheckoutComponent implements OnInit, OnDestroy {
  cart = inject(CartService);
  storeInfoService = inject(StoreInfoService);
  private storeOrderService = inject(StoreOrderService);
  shipping = inject(StoreShippingService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private titleService = inject(Title);
  private translate = inject(TranslateService);
  private elementRef = inject(ElementRef);

  @ViewChild(StoreCaptchaComponent) captcha?: StoreCaptchaComponent;

  declare form: FormGroup;
  captchaSiteKey: string | null = null;
  captchaToken: string | null = null;
  submitting = false;

  ngOnInit(): void {
    const form = this.fb.group(new PlaceOrder().buildForm());
    // The quantities are in the basket lines
    form.removeControl('quantity' as never);
    this.form = form;
    this.shipping.load();
    this.captchaSiteKey = this.storeInfoService.info.captcha_site_key ?? null;
    const brandName = this.storeInfoService.info.brand_name;
    const title = this.translate.instant('STORE.CHECKOUT');
    this.titleService.setTitle(brandName ? `${title} | ${brandName}` : title);
  }

  ngOnDestroy(): void {
    this.titleService.setTitle(this.storeInfoService.info.brand_name ?? '');
  }

  // The shipping of the chosen governorate (null until one is chosen)
  get shippingFee(): number | null {
    return this.shipping.feeFor(this.form?.get('governorate')?.value);
  }

  get orderTotal(): number {
    return this.cart.pricing().total + (this.shippingFee ?? 0);
  }

  step(item: CartItem, change: number): void {
    this.cart.setQuantity(item, item.quantity + change);
  }

  placeOrder(): void {
    if (this.submitting || this.cart.items().length === 0) return;

    markFormGroupTouched(this.form);
    if (this.form.invalid) {
      this.elementRef.nativeElement.querySelector('form .ng-invalid input, form input.ng-invalid, form textarea.ng-invalid')?.focus();
      return;
    }
    if (this.captchaSiteKey && !this.captchaToken) {
      this.captcha?.markMissing();
      return;
    }

    const model = Object.assign(new PlaceOrder(), { ...this.form.value }, {
      lines: this.cart.toOrderLines(),
      captcha_token: this.captchaToken,
    });

    // The button stays disabled until the answer arrives, so a double tap cannot place two orders
    this.submitting = true;
    this.storeOrderService
      .placeOrder(model)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: (confirmation) => {
          this.cart.clear();
          this.router.navigate([this.storeInfoService.storeBase, 'order-confirmed', confirmation.order_number]);
        },
        // Already shown by the auth interceptor; the basket and the form stay as they are
        error: () => this.captcha?.reset(),
      });
  }
}
