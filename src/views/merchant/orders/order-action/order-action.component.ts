import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, Observable, take } from 'rxjs';
import { GOVERNORATES } from '@/constants/governorates';
import { ShippingSettingsService } from '@/services/merchant/shipping-settings.service';
import { ShippingSettings } from '@/models/merchant/insights/merchant-insights';
import { Order } from '@/models/merchant/order/order';
import { OrderDeliveryLine, OrderWrite, OrderWriteLine } from '@/models/merchant/order/order-write';
import { Product } from '@/models/merchant/product/product';
import { OrderService } from '@/services/merchant/order.service';
import { ProductService } from '@/services/merchant/product.service';
import { LanguageService } from '@/services/shared/language.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { roundMoney } from '../order-ui';

export type OrderActionMode = 'create' | 'edit' | 'delete' | 'delivery';

interface OrderActionData {
  mode: OrderActionMode;
  order?: Order;
}

const defaultShipping = 60;
const newLine = (): OrderWriteLine => ({
  id: null, product_id: null, variant_id: null, quantity: 1, unit_price: 0, delivered_quantity: null, specifications: '',
});

@Component({
  selector: 'app-order-action',
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './order-action.component.html',
  styleUrl: './order-action.component.scss',
})
export class OrderActionComponent {
  private readonly dialog = inject<MatDialogRef<OrderActionComponent, Order | true>>(MatDialogRef);
  private readonly data = inject<OrderActionData>(MAT_DIALOG_DATA);
  private readonly service = inject(OrderService);
  private readonly catalog = inject(ProductService);
  private readonly toast = inject(ToastService);
  readonly language = inject(LanguageService);
  private readonly shippingSettings = inject(ShippingSettingsService);
  private shipping?: ShippingSettings;
  private shippingFeeEdited = false;
  readonly governorates = GOVERNORATES;
  readonly mode = this.data.mode;
  readonly order = this.data.order;
  readonly isDelivered = this.order?.status === 'delivered';
  readonly maxPrice = 99_999_999.99;
  readonly maxAmount = 9_999_999_999.99;
  readonly maxQuantity = 1_000_000;
  readonly formModel: OrderWrite;
  readonly deliveryLines: OrderDeliveryLine[];
  deliveryShipping: number | null;
  collection: number | null;
  saving = false;
  loadingCatalog = false;
  catalogFailed = false;
  products: Product[] = [];
  activeProducts: Product[] = [];
  private collectionEdited = false;
  private deliveryShippingEdited = false;

  constructor() {
    const order = this.order;
    this.formModel = {
      customer_name: order?.customer_name ?? '',
      phone: order?.phone ?? '',
      governorate: order?.governorate ?? '',
      city: order?.city ?? '',
      address: order?.address ?? '',
      notes: order?.notes ?? '',
      follow_up_date: order?.follow_up_date ?? null,
      shipping_fee: order?.shipping_fee ?? defaultShipping,
      carrier_shipping_cost: order?.carrier_shipping_cost ?? defaultShipping,
      lines: order?.lines?.map(line => ({
        id: line.id,
        product_id: line.product_id,
        variant_id: line.variant_id ?? null,
        quantity: line.quantity,
        unit_price: line.unit_price,
        delivered_quantity: line.delivered_quantity ?? (this.isDelivered ? line.quantity : null),
        specifications: line.specifications ?? '',
      })) ?? [newLine()],
    };

    this.deliveryLines = order?.lines.map(line => ({ ...line, delivered_quantity: line.quantity })) ?? [];
    // No customer shipping on the order (e.g. a storefront order): it starts as the carrier cost,
    // unless the store has free shipping (checked below). The merchant can change it.
    this.deliveryShipping = order?.shipping_fee || order?.carrier_shipping_cost || 0;
    // The collected amount starts as what the customer pays (products + shipping); the merchant can change it.
    this.collection = this.deliveryTotal;
    if (this.mode === 'create' || this.mode === 'edit') this.loadProducts();
    if (this.mode === 'create') this.loadShippingSettings();
    if (this.mode === 'delivery' && order && !order.shipping_fee) this.applyFreeShipping();
  }

  // New order: the shipping fee and the carrier cost follow the fee of the chosen governorate
  // (from the shipping settings) until the merchant types another customer fee.
  private loadShippingSettings(): void {
    this.shippingSettings.getCached().pipe(take(1)).subscribe({
      next: settings => {
        this.shipping = settings;
        this.applyGovernorateFee();
      },
      error: () => undefined,
    });
  }

  // Delivery of an order without customer shipping: a store with free shipping keeps it at 0
  private applyFreeShipping(): void {
    this.shippingSettings.getCached().pipe(take(1)).subscribe({
      next: settings => {
        if (!settings.free_shipping_for_customers || this.deliveryShippingEdited) return;
        this.deliveryShipping = 0;
        this.updateDelivery();
      },
      error: () => undefined,
    });
  }

  setDeliveryShipping(fee: number | null): void {
    this.deliveryShipping = fee;
    this.deliveryShippingEdited = true;
    this.updateDelivery();
  }

  onGovernorateChange(governorate: string): void {
    this.formModel.governorate = governorate;
    this.applyGovernorateFee();
  }

  onShippingFeeChange(fee: number | null): void {
    this.formModel.shipping_fee = fee as number;
    this.shippingFeeEdited = true;
  }

  private applyGovernorateFee(): void {
    if (this.mode !== 'create' || !this.shipping) return;
    const fee = ShippingSettingsService.feeFor(this.shipping, this.formModel.governorate);
    this.formModel.carrier_shipping_cost = fee;
    if (!this.shippingFeeEdited) this.formModel.shipping_fee = this.shipping.free_shipping_for_customers ? 0 : fee;
  }

  // The unit price of a quantity package of the product, when the quantity matches one.
  onQuantityChange(line: OrderWriteLine, quantity: number | null): void {
    line.quantity = quantity;
    const tier = this.products.find(product => product.id === line.product_id)?.price_tiers
      ?.find(item => item.quantity === quantity);
    if (tier && quantity && quantity > 0) line.unit_price = roundMoney(tier.price / quantity);
  }

  loadProducts(): void {
    this.loadingCatalog = true;
    this.catalogFailed = false;
    this.catalog.load().pipe(take(1), finalize(() => (this.loadingCatalog = false))).subscribe({
      next: products => {
        this.products = products;
        this.activeProducts = products.filter(product => product.is_active);
      },
      error: () => (this.catalogFailed = true),
    });
  }

  get title(): string {
    return 'ORDERS.' + ({ create: 'CREATE', edit: 'EDIT', delete: 'DELETE', delivery: 'DELIVERY_TITLE' })[this.mode];
  }

  get subtotal(): number {
    return roundMoney(this.deliveryLines.reduce((sum, line) => sum + (line.unit_price ?? 0) * (line.delivered_quantity ?? 0), 0));
  }

  get deliveryTotal(): number {
    return roundMoney(this.subtotal + (this.deliveryShipping ?? 0));
  }

  get netExpected(): number {
    return roundMoney(this.deliveryTotal - (this.order?.carrier_shipping_cost ?? 0));
  }

  get collectionDifference(): number {
    return roundMoney((this.collection ?? 0) - this.deliveryTotal);
  }

  get deliveryHasItems(): boolean {
    return this.deliveryLines.some(line => (line.delivered_quantity ?? 0) > 0);
  }

  get editHasItems(): boolean {
    return !this.isDelivered || this.formModel.lines.some(line => (line.delivered_quantity ?? 0) > 0);
  }

  get editTotal(): number {
    return roundMoney(this.formModel.lines.reduce((sum, line) => {
      const quantity = this.isDelivered ? line.delivered_quantity : line.quantity;
      return sum + (line.unit_price ?? 0) * (quantity ?? 0);
    }, this.formModel.shipping_fee ?? 0));
  }

  addLine(): void {
    const line = newLine();
    if (this.isDelivered) line.delivered_quantity = 1;
    this.formModel.lines.push(line);
  }

  removeLine(index: number): void {
    if (this.formModel.lines.length > 1) this.formModel.lines.splice(index, 1);
  }

  // The colours / sizes on sale of the line's product (empty = a product without variants)
  variantsOf(line: OrderWriteLine) {
    const product = this.products.find(item => item.id === line.product_id);
    return (product?.variants ?? []).filter(variant => variant.is_active || variant.id === line.variant_id);
  }

  selectVariant(line: OrderWriteLine, id: number | null): void {
    line.variant_id = id;
    const product = this.products.find(item => item.id === line.product_id);
    const variant = product?.variants?.find(item => item.id === id);
    if (variant) line.unit_price = variant.price ?? product?.price ?? line.unit_price;
  }

  selectProduct(line: OrderWriteLine, id: number | null): void {
    line.product_id = id;
    line.variant_id = null;
    line.unit_price = this.products.find(product => product.id === id)?.price ?? 0;
    this.onQuantityChange(line, line.quantity);
  }

  archivedName(line: OrderWriteLine): string | undefined {
    if (this.activeProducts.some(product => product.id === line.product_id)) return undefined;
    return this.products.find(product => product.id === line.product_id)?.name
      ?? this.order?.lines.find(original => original.id === line.id)?.product_name;
  }

  updateDelivery(): void {
    if (!this.collectionEdited) this.collection = this.deliveryTotal;
  }

  setCollection(amount: number | null): void {
    this.collection = amount;
    this.collectionEdited = true;
  }

  close(): void {
    if (!this.saving) this.dialog.close();
  }

  save(form: NgForm): void {
    if (form.invalid || this.saving) return;

    let request: Observable<Order | void>;
    let message: string;
    if (this.mode === 'delete' && this.order) {
      request = this.service.deleteOrder(this.order);
      message = 'DELETED';
    } else if (this.mode === 'delivery' && this.order) {
      if (!this.deliveryHasItems || this.deliveryShipping == null || this.collection == null
          || this.deliveryTotal > this.maxAmount) return;
      request = this.service.deliver(this.order, this.deliveryLines, this.deliveryShipping, this.collection);
      message = 'DELIVERED';
    } else {
      if (this.loadingCatalog || this.catalogFailed || !this.editHasItems || this.editTotal > this.maxAmount) return;
      request = this.service.saveOrder({ ...this.formModel, follow_up_date: this.formModel.follow_up_date || null }, this.order);
      message = this.mode === 'create' ? 'CREATED' : 'SAVED';
    }

    this.saving = true;
    this.dialog.disableClose = true;
    request.pipe(finalize(() => {
      this.saving = false;
      this.dialog.disableClose = false;
    })).subscribe({
      next: updated => {
        this.toast.show('success', 'ORDERS.' + message);
        this.dialog.close(updated ?? true);
      },
      error: () => {},
    });
  }
}
