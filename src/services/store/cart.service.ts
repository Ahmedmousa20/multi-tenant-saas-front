import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { StorePriceTier } from '@/models/store/store-product';
import { PlaceOrderLine } from '@/models/store/place-order';
import { StoreInfoService } from '@/services/store/store-info.service';
import { CustomValidators } from '@/validators/custom-validators';

// One line of the basket. The name, photo and prices are what the customer saw when adding it;
// the API prices the order again from the database.
export interface CartItem {
  product_id: number;
  variant_id: number | null;
  name: string;
  variant_name: string | null;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  // The product's quantity packages: they count the pieces of the product in all its colours / sizes
  price_tiers: StorePriceTier[];
}

export interface CartPricing {
  // Pieces at their own price
  subtotal: number;
  // What the quantity packages save
  saving: number;
  total: number;
}

const MAX_LINES = 30;

// The storefront basket: kept in the browser (localStorage), one basket per store. There is no customer account.
@Injectable({
  providedIn: 'root',
})
export class CartService {
  private storeInfoService = inject(StoreInfoService);
  private readonly storageKey = `mtsaas_cart_${this.storeInfoService.slug ?? 'store'}`;

  readonly items = signal<CartItem[]>(this.read());
  // The side panel with the basket
  readonly drawerOpen = signal(false);

  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly pricing = computed(() => priceLines(this.items()));

  constructor() {
    effect(() => this.write(this.items()));
    // Another tab of the same store changed the basket
    window.addEventListener('storage', (event) => {
      if (event.key === this.storageKey) this.items.set(this.read());
    });
  }

  add(item: CartItem): void {
    const max = CustomValidators.defaultLengths.ORDER_QUANTITY_MAX;
    const items = [...this.items()];
    const existing = items.find((line) => sameLine(line, item));
    if (existing) {
      existing.quantity = Math.min(max, existing.quantity + item.quantity);
      Object.assign(existing, { name: item.name, image_url: item.image_url, unit_price: item.unit_price, price_tiers: item.price_tiers });
    } else if (items.length < MAX_LINES) {
      items.push({ ...item, quantity: Math.min(max, item.quantity) });
    }
    this.items.set(items.map((line) => ({ ...line })));
  }

  setQuantity(item: CartItem, quantity: number): void {
    const max = CustomValidators.defaultLengths.ORDER_QUANTITY_MAX;
    const next = Math.min(max, Math.max(1, Math.round(quantity) || 1));
    this.items.set(this.items().map((line) => (sameLine(line, item) ? { ...line, quantity: next } : line)));
  }

  remove(item: CartItem): void {
    this.items.set(this.items().filter((line) => !sameLine(line, item)));
  }

  clear(): void {
    this.items.set([]);
  }

  toOrderLines(): PlaceOrderLine[] {
    return this.items().map((item) => ({ product_id: item.product_id, variant_id: item.variant_id, quantity: item.quantity }));
  }

  private read(): CartItem[] {
    try {
      const value = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
      return Array.isArray(value)
        ? value.filter((item) => item && Number.isInteger(item.product_id) && Number.isInteger(item.quantity) && item.quantity > 0)
        : [];
    } catch {
      return [];
    }
  }

  private write(items: CartItem[]): void {
    try {
      if (items.length) localStorage.setItem(this.storageKey, JSON.stringify(items));
      else localStorage.removeItem(this.storageKey);
    } catch {
      // private mode / full storage: the basket still works for this visit
    }
  }
}

function sameLine(a: { product_id: number; variant_id: number | null }, b: { product_id: number; variant_id: number | null }): boolean {
  return a.product_id === b.product_id && (a.variant_id ?? null) === (b.variant_id ?? null);
}

// The same rule as the API: a package whose piece count equals the pieces of that product in the order
// (all colours / sizes together) sets the price of those pieces.
export function priceLines(items: { product_id: number; unit_price: number; quantity: number; price_tiers?: StorePriceTier[] }[]): CartPricing {
  let subtotal = 0;
  let total = 0;
  const byProduct = new Map<number, typeof items>();
  for (const item of items) byProduct.set(item.product_id, [...(byProduct.get(item.product_id) ?? []), item]);
  for (const lines of byProduct.values()) {
    const pieces = lines.reduce((sum, line) => sum + line.quantity, 0);
    const own = lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0);
    const tier = (lines[0].price_tiers ?? []).find((item) => item.quantity === pieces);
    subtotal += own;
    total += tier ? Number(tier.price) : own;
  }
  return { subtotal, saving: Math.max(0, subtotal - total), total };
}
