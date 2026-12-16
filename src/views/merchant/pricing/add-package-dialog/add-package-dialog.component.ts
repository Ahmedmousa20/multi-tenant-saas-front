import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';

export interface AddPackageDialogData {
  // Quantities that already have a package
  taken: number[];
  suggested: number;
}

// Asks for the number of pieces of a new pricing package
@Component({
  selector: 'app-add-package-dialog',
  imports: [FormsModule, TranslateModule],
  template: `
    <form class="order-dialog" (ngSubmit)="add()" novalidate>
      <header class="order-dialog-header">
        <div>
          <h2>{{ 'PRICING.ADD_PACKAGE' | translate }}</h2>
          <p>{{ 'PRICING.ADD_PACKAGE_HINT' | translate }}</p>
        </div>
        <button class="order-button icon-only quiet" type="button" (click)="dialog.close()"
          [attr.aria-label]="'COMMON.CLOSE' | translate"><i class="pi pi-times" aria-hidden="true"></i></button>
      </header>
      <div class="order-dialog-body">
        <div class="order-grid">
          <label class="order-field full-width">
            <span>{{ 'PRICING.PIECES_LABEL' | translate }}</span>
            <span class="mw-input"><input name="pieces" type="number" min="1" step="1" inputmode="numeric" [(ngModel)]="pieces" required cdkFocusInitial /><span class="mw-unit">{{ 'PRICING.PIECES' | translate }}</span></span>
          </label>
          @if (touched && error) {
            <small class="field-error full-width" role="alert">{{ error | translate }}</small>
          }
        </div>
      </div>
      <footer class="order-dialog-footer">
        <div class="order-buttons">
          <button class="order-button" type="button" (click)="dialog.close()">{{ 'ORDERS.CANCEL' | translate }}</button>
          <button class="order-button primary" type="submit">{{ 'PRICING.ADD' | translate }}</button>
        </div>
      </footer>
    </form>
  `,
})
export class AddPackageDialogComponent {
  dialog = inject<MatDialogRef<AddPackageDialogComponent, number>>(MatDialogRef);
  data = inject<AddPackageDialogData>(MAT_DIALOG_DATA);

  pieces: number | null = this.data.suggested;
  touched = false;

  get error(): string | null {
    const value = this.pieces;
    if (value === null || !Number.isInteger(value) || value < 1) return 'PRICING.PIECES_INVALID';
    if (this.data.taken.includes(value)) return 'PRICING.PIECES_TAKEN';
    return null;
  }

  add(): void {
    this.touched = true;
    if (this.error) return;
    this.dialog.close(this.pieces as number);
  }
}
