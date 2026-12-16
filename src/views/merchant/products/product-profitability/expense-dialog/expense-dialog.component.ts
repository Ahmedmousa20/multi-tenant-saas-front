import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { ProductService } from '@/services/merchant/product.service';
import { ProductProfitabilityDay } from '@/models/merchant/insights/merchant-insights';
import { ToastService } from '@/services/shared/toast-service.service';

export interface ExpenseDialogData {
  productId: number;
  day: ProductProfitabilityDay;
  dayLabel: string;
}

// Ad spend and other expenses of one day of one product
@Component({
  selector: 'app-expense-dialog',
  imports: [FormsModule, TranslateModule],
  template: `
    <form class="order-dialog" (ngSubmit)="save()" novalidate>
      <header class="order-dialog-header">
        <div>
          <h2>{{ 'PRODUCTS.ENTER_EXPENSES' | translate }}</h2>
          <p>{{ data.dayLabel }}</p>
        </div>
        <button class="order-button icon-only quiet" type="button" [disabled]="saving" (click)="dialog.close()"
          [attr.aria-label]="'COMMON.CLOSE' | translate"><i class="pi pi-times" aria-hidden="true"></i></button>
      </header>
      <div class="order-dialog-body">
        <div class="order-grid">
          <label class="order-field full-width">
            <span>{{ 'PRODUCTS.AD_SPEND' | translate }}</span>
            <span class="mw-input"><input name="ad_spend" type="number" min="0" step="0.01" inputmode="decimal" [(ngModel)]="adSpend" required cdkFocusInitial /><span class="mw-unit">{{ 'ORDERS.CURRENCY' | translate }}</span></span>
          </label>
          <label class="order-field full-width">
            <span>{{ 'PRODUCTS.OTHER_EXPENSES' | translate }}</span>
            <span class="mw-input"><input name="other_expenses" type="number" min="0" step="0.01" inputmode="decimal" [(ngModel)]="otherExpenses" /><span class="mw-unit">{{ 'ORDERS.CURRENCY' | translate }}</span></span>
          </label>
          <p class="order-field full-width hint">{{ 'PRODUCTS.EXPENSES_HINT' | translate }}</p>
          @if (touched && !valid) {
            <small class="field-error full-width" role="alert">{{ 'PRODUCTS.EXPENSE_INVALID' | translate }}</small>
          }
        </div>
      </div>
      <footer class="order-dialog-footer">
        <div class="order-buttons">
          <button class="order-button" type="button" [disabled]="saving" (click)="dialog.close()">{{ 'ORDERS.CANCEL' | translate }}</button>
          <button class="order-button primary" type="submit" [disabled]="saving">{{ 'ORDERS.SAVE' | translate }}</button>
        </div>
      </footer>
    </form>
  `,
  styles: `.hint { color: var(--order-muted); font-size: 0.85rem; margin: 0; }`,
})
export class ExpenseDialogComponent {
  dialog = inject<MatDialogRef<ExpenseDialogComponent, boolean>>(MatDialogRef);
  data = inject<ExpenseDialogData>(MAT_DIALOG_DATA);
  private service = inject(ProductService);
  private toast = inject(ToastService);

  adSpend: number | null = this.data.day.ad_spend;
  otherExpenses: number | null = this.data.day.other_expenses ?? 0;
  saving = false;
  touched = false;

  get valid(): boolean {
    const ok = (value: number | null) => value !== null && value >= 0 && Math.round(value * 100) === value * 100;
    return ok(this.adSpend) && ok(this.otherExpenses ?? 0);
  }

  save(): void {
    this.touched = true;
    if (!this.valid || this.saving) return;
    this.saving = true;
    this.service
      .saveExpense(this.data.productId, { date: this.data.day.date, ad_spend: this.adSpend ?? 0, other_expenses: this.otherExpenses ?? 0 })
      .pipe(finalize(() => (this.saving = false)))
      .subscribe(() => {
        this.toast.show('success', 'PRODUCTS.EXPENSE_SAVED');
        this.dialog.close(true);
      });
  }
}
