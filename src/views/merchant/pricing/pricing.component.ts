import { Component, inject, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';
import { ConfirmationService } from '@/services/shared/confirmation.service';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { LanguageService } from '@/services/shared/language.service';
import { ORDER_BACKDROP_CLASS, ORDER_PANEL_CLASS } from '../orders/order-ui';
import { AddPackageDialogComponent, AddPackageDialogData } from './add-package-dialog/add-package-dialog.component';

// The calculator keeps its numbers in this browser only (no API).
const STORAGE_KEY = 'mtsaas_pricing_calculator';

export interface PricingPackage {
  id: number;
  pieces: number;
  margin: number;
  open: boolean;
}

export interface PricingInputs {
  unitCost: number | null;
  shippingCost: number | null;
  adCost: number | null;
  monthlyOrders: number | null;
  confirmationRate: number | null;
  deliveryRate: number | null;
  operatingCosts: number | null;
  packages: PricingPackage[];
}

export interface PackageResult {
  product: number;
  shipping: number;
  ads: number;
  operating: number;
  breakEven: number;
  priceWithShipping: number;
  priceWithoutShipping: number;
  profitPerOrder: number;
  monthlyProfit: number;
  valid: boolean;
}

function defaults(): PricingInputs {
  return {
    unitCost: null,
    shippingCost: null,
    adCost: null,
    monthlyOrders: null,
    confirmationRate: null,
    deliveryRate: null,
    operatingCosts: null,
    packages: [],
  };
}

@Component({
  selector: 'app-pricing',
  imports: [FormsModule, DecimalPipe, TranslateModule, PageHeaderComponent],
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
})
export class PricingComponent implements OnInit {
  private confirm = inject(ConfirmationService);
  private matDialog = inject(MatDialog);
  private langService = inject(LanguageService);
  private translate = inject(TranslateService);

  inputs: PricingInputs = defaults();

  ngOnInit(): void {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PricingInputs>;
        this.inputs = { ...defaults(), ...parsed };
        if (!Array.isArray(this.inputs.packages)) this.inputs.packages = [];
        // Earlier versions added a "1 piece" package on their own; drop it if it was never touched
        const [only] = this.inputs.packages;
        if (this.inputs.packages.length === 1 && only.id === 1 && only.pieces === 1 && only.margin === 20) this.inputs.packages = [];
      }
    } catch {
      this.inputs = defaults();
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.inputs));
    } catch {
      // Storage full or blocked: the calculator still works for this visit
    }
  }

  private num(value: number | null | undefined): number {
    return typeof value === 'number' && isFinite(value) && value > 0 ? value : 0;
  }

  get confirmedOrders(): number {
    return (this.num(this.inputs.monthlyOrders) * Math.min(100, this.num(this.inputs.confirmationRate))) / 100;
  }

  get deliveredOrders(): number {
    return (this.confirmedOrders * Math.min(100, this.num(this.inputs.deliveryRate))) / 100;
  }

  get returnedOrders(): number {
    return this.confirmedOrders - this.deliveredOrders;
  }

  get overallDeliveryRate(): number {
    const orders = this.num(this.inputs.monthlyOrders);
    return orders ? (this.deliveredOrders / orders) * 100 : 0;
  }

  // Price = break-even / (1 - margin): the margin is a share of the price, not of the cost
  result(pkg: PricingPackage): PackageResult {
    const delivered = this.deliveredOrders;
    const product = this.num(pkg.pieces) * this.num(this.inputs.unitCost);
    const shipping = this.num(this.inputs.shippingCost);
    const ads = delivered ? (this.num(this.inputs.adCost) * this.num(this.inputs.monthlyOrders)) / delivered : 0;
    const operating = delivered ? this.num(this.inputs.operatingCosts) / delivered : 0;
    const breakEven = product + shipping + ads + operating;
    const margin = Math.min(95, this.num(pkg.margin));
    const priceWithShipping = breakEven / (1 - margin / 100);
    const profitPerOrder = priceWithShipping - breakEven;
    return {
      product,
      shipping,
      ads,
      operating,
      breakEven,
      priceWithShipping,
      priceWithoutShipping: Math.max(0, priceWithShipping - shipping),
      profitPerOrder,
      monthlyProfit: profitPerOrder * delivered,
      valid: delivered > 0 && this.num(pkg.pieces) > 0,
    };
  }

  share(part: number, total: number): number {
    return total > 0 ? (part / total) * 100 : 0;
  }

  addPackage(): void {
    const packages = this.inputs.packages;
    const taken = packages.map((p) => this.num(p.pieces));
    let suggested = 1;
    while (taken.includes(suggested)) suggested++;
    const data: AddPackageDialogData = { taken, suggested };
    this.matDialog
      .open(AddPackageDialogComponent, {
        width: '100%',
        maxWidth: 'min(420px, calc(100vw - 24px))',
        direction: this.langService.getDirection(),
        panelClass: ORDER_PANEL_CLASS,
        backdropClass: ORDER_BACKDROP_CLASS,
        ariaLabel: this.translate.instant('PRICING.ADD_PACKAGE'),
        data,
      })
      .afterClosed()
      .subscribe((pieces?: number) => {
        if (!pieces) return;
        const nextId = Math.max(0, ...this.inputs.packages.map((p) => p.id)) + 1;
        const margin = this.inputs.packages[this.inputs.packages.length - 1]?.margin ?? 20;
        this.inputs.packages = [...this.inputs.packages, { id: nextId, pieces, margin, open: true }].sort((a, b) => a.pieces - b.pieces);
        this.save();
      });
  }

  removePackage(pkg: PricingPackage): void {
    this.inputs.packages = this.inputs.packages.filter((p) => p !== pkg);
    this.save();
  }

  toggle(pkg: PricingPackage): void {
    pkg.open = !pkg.open;
    this.save();
  }

  clear(): void {
    this.confirm
      .open({ icon: 'warning', messages: ['PRICING.CLEAR_MESSAGE'], confirmText: 'PRICING.CLEAR' })
      .afterClosed()
      .subscribe((result: unknown) => {
        if (result !== DIALOG_ENUM.OK) return;
        this.inputs = defaults();
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      });
  }
}
