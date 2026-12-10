import { Component, Inject, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { finalize } from 'rxjs';
import { Order } from '@/models/merchant/order/order';
import { OrderService } from '@/services/merchant/order.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { LanguageService } from '@/services/shared/language.service';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { LAYOUT_DIRECTION_ENUM } from '@/enums/layout-direction-enum';
import {
  getNextOrderStatuses,
  getOrderStatusLabelKey,
  ORDER_STATUS,
  ORDER_STATUS_SEVERITY,
  OrderStatus,
} from '@/constants/order-status';

// Order details. The only thing the merchant changes here is the status.
@Component({
  selector: 'app-order-details-modal',
  imports: [CommonModule, FormsModule, TranslateModule, Select, Tag],
  templateUrl: './order-details-modal.component.html',
  styleUrl: './order-details-modal.component.scss',
})
export class OrderDetailsModalComponent implements OnInit {
  dialogRef = inject(MatDialogRef);
  orderService = inject(OrderService);
  toastService = inject(ToastService);
  languageService = inject(LanguageService);
  translateService = inject(TranslateService);

  declare order: Order;
  declare direction: LAYOUT_DIRECTION_ENUM;
  statusOptions: { label: string; value: OrderStatus }[] = [];
  selectedStatus: OrderStatus | null = null;
  saving = false;
  // The list behind the popup is reloaded on close only when the status was changed
  private statusChanged = false;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {}

  ngOnInit(): void {
    this.direction = this.languageService.getDirection();
    this.order = this.data.model;
    this.fillStatusOptions();
  }

  get statusLabelKey(): string {
    return getOrderStatusLabelKey(this.order.status);
  }

  get statusSeverity() {
    return ORDER_STATUS_SEVERITY[this.order.status] ?? 'secondary';
  }

  // Tells the merchant what the chosen status does to the stock (the API applies it)
  get stockHintKey(): string | null {
    if (!this.selectedStatus) return null;
    if (this.selectedStatus === ORDER_STATUS.DELIVERED) return 'ORDERS.STOCK_HINT_DELIVERED';
    if (this.order.status === ORDER_STATUS.DELIVERED) return 'ORDERS.STOCK_HINT_RESTORED';
    return null;
  }

  fillStatusOptions(): void {
    this.statusOptions = getNextOrderStatuses(this.order.status).map((status) => ({
      label: this.translateService.instant(getOrderStatusLabelKey(status)),
      value: status,
    }));
  }

  changeStatus(): void {
    if (!this.selectedStatus || this.saving) return;

    this.saving = true;
    this.orderService
      .changeStatus(this.order.id, this.selectedStatus)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (order) => {
          this.order = order;
          this.statusChanged = true;
          this.selectedStatus = null;
          this.fillStatusOptions();
          this.toastService.show('success', 'ORDERS.STATUS_CHANGED_SUCCESSFULLY');
        },
        error: () => {
          // already shown to the user by the auth interceptor
        },
      });
  }

  close(): void {
    this.dialogRef.close(this.statusChanged ? DIALOG_ENUM.OK : undefined);
  }
}
