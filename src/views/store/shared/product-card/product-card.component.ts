import { Component, computed, inject, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { StoreProduct } from '@/models/store/store-product';
import { StoreInfoService } from '@/services/store/store-info.service';

// One product in a storefront list (home grid, new arrivals, related products)
@Component({
  selector: 'app-product-card',
  imports: [DecimalPipe, RouterModule, TranslatePipe],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
})
export class ProductCardComponent {
  storeInfoService = inject(StoreInfoService);
  product = input.required<StoreProduct>();

  // The lowest price per piece among the quantity packages, when it is below the normal price
  readonly lowestUnitPrice = computed(() => {
    const product = this.product();
    const unitPrices = (product.price_tiers ?? [])
      .filter((tier) => tier.quantity > 0)
      .map((tier) => Number(tier.price) / tier.quantity);
    const lowest = Math.min(...unitPrices);
    return Number.isFinite(lowest) && lowest < product.price ? lowest : null;
  });

  readonly secondImage = computed(() => {
    const images = this.product().images ?? [];
    return images.length > 1 ? images[1] : null;
  });
}
