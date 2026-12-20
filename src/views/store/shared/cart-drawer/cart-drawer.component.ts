import { Component, effect, ElementRef, HostListener, inject, ViewChild } from '@angular/core';
import { DecimalPipe, DOCUMENT } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { CartItem, CartService } from '@/services/store/cart.service';
import { StoreInfoService } from '@/services/store/store-info.service';

// The basket as a side panel: lines with their quantity, the total, and the way to the checkout
@Component({
  selector: 'app-cart-drawer',
  imports: [DecimalPipe, RouterModule, TranslateModule],
  templateUrl: './cart-drawer.component.html',
  styleUrl: './cart-drawer.component.scss',
})
export class CartDrawerComponent {
  cart = inject(CartService);
  storeInfoService = inject(StoreInfoService);
  private router = inject(Router);
  private document = inject(DOCUMENT);

  @ViewChild('panel') panel?: ElementRef<HTMLElement>;
  private previousFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const open = this.cart.drawerOpen();
      this.document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        this.previousFocus = this.document.activeElement as HTMLElement | null;
        setTimeout(() => this.panel?.nativeElement.focus());
      } else {
        this.previousFocus?.focus?.();
        this.previousFocus = null;
      }
    });
  }

  close(): void {
    this.cart.drawerOpen.set(false);
  }

  checkout(): void {
    this.close();
    this.router.navigate([this.storeInfoService.storeBase, 'checkout']);
  }

  step(item: CartItem, change: number): void {
    this.cart.setQuantity(item, item.quantity + change);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cart.drawerOpen()) this.close();
  }
}
