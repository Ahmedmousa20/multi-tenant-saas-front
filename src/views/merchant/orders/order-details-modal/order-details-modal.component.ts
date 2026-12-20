import { AuthService } from '@/services/auth/auth.service';
import { ROLES_ENUM } from '@/enums/roles-enum';
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, Observable, take } from 'rxjs';
import { getNextOrderStatuses, ORDER_STATUS, OrderStatus } from '@/constants/order-status';
import { Order } from '@/models/merchant/order/order';
import { OrderLine } from '@/models/merchant/order/order-line';
import { OrderService } from '@/services/merchant/order.service';
import { LanguageService } from '@/services/shared/language.service';
import { ToastService } from '@/services/shared/toast-service.service';
import {
  deliveredPieces, formatPhone, getStatusLabel, orderDate, orderedPieces, ORDER_STATUS_ICONS, roundMoney, whatsapp,
} from '../order-ui';

interface OrderDetailsData {
  order: Order;
  onChange: () => void;
}

interface OrderProductGroup {
  name: string;
  productId: number;
  unitPrice: number;
  total: number;
  quantity: number;
  lines: OrderLine[];
}

type OrderDetailsAction = { mode: 'edit' | 'delivery'; order: Order };

@Component({
  selector: 'app-order-details-modal',
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './order-details-modal.component.html',
  styleUrl: './order-details-modal.component.scss',
})
export class OrderDetailsModalComponent {
  private readonly data = inject<OrderDetailsData>(MAT_DIALOG_DATA);
  private readonly dialog = inject<MatDialogRef<OrderDetailsModalComponent, OrderDetailsAction>>(MatDialogRef);
  private readonly service = inject(OrderService);
  // Staff follow up orders only: no edit and no change of the collected amount
  readonly canManage = inject(AuthService).hasRole(ROLES_ENUM.Merchant);
  private readonly language = inject(LanguageService);
  private readonly toast = inject(ToastService);
  readonly icons = ORDER_STATUS_ICONS;
  readonly getStatusLabel = getStatusLabel;
  readonly formatPhone = formatPhone;
  readonly whatsapp = whatsapp;
  readonly orderedPieces = orderedPieces;
  readonly deliveredPieces = deliveredPieces;
  readonly stages: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered'];
  order = this.data.order;
  selectedStatus = this.order.status;
  options: OrderStatus[] = [];
  followUp: string | null = null;
  groups: OrderProductGroup[] = [];
  loading = false;
  loadFailed = false;
  saving = false;
  confirming = false;
  editingCollection = false;
  collection: number | null = null;
  comment = '';

  constructor() {
    this.applyOrder(this.order);
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service.getById(this.order.id).pipe(take(1), finalize(() => (this.loading = false))).subscribe({
      next: order => this.applyOrder(order),
      error: () => (this.loadFailed = true),
    });
  }

  get subtotal(): number {
    return roundMoney(this.order.total_amount - this.order.shipping_fee);
  }

  get expectedNet(): number {
    return roundMoney(this.order.total_amount - this.order.carrier_shipping_cost);
  }

  get difference(): number | null {
    return this.order.collected_amount == null ? null : roundMoney(this.order.collected_amount - this.order.total_amount);
  }

  get stageIndex(): number {
    const active = this.stages.indexOf(this.order.status);
    return active < 0 && this.order.shipped_at ? 2 : Math.max(active, 0);
  }

  get statusChanged(): boolean {
    return this.order.status !== this.selectedStatus || (!!this.followUp && this.followUp !== this.order.follow_up_date);
  }

  get showFollowUp(): boolean {
    return ['deferred', 'no_answer', 'unreachable'].includes(this.selectedStatus);
  }

  get needsConfirmation(): boolean {
    return ['cancelled', 'refused', 'returned'].includes(this.selectedStatus)
      && this.selectedStatus !== this.order.status;
  }

  date(value: string | null, withTime = false): string {
    return orderDate(value, this.language.getCurrentLanguage(), withTime);
  }

  edit(): void {
    this.dialog.close({ mode: 'edit', order: this.order });
  }

  close(): void {
    this.dialog.close();
  }

  chooseStatus(status: OrderStatus): void {
    this.selectedStatus = status;
    this.confirming = false;
  }

  updateStatus(confirmed = false): void {
    if (this.saving || !this.statusChanged) return;
    if (this.selectedStatus === ORDER_STATUS.DELIVERED) {
      this.dialog.close({ mode: 'delivery', order: this.order });
      return;
    }
    if (this.needsConfirmation && !confirmed) {
      this.confirming = true;
      return;
    }
    this.save(this.service.changeStatus(this.order, this.selectedStatus, this.showFollowUp ? this.followUp || null : null),
      'STATUS_CHANGED_SUCCESSFULLY');
  }

  editCollection(): void {
    this.collection = this.order.collected_amount ?? this.order.total_amount;
    this.editingCollection = true;
  }

  saveCollection(): void {
    if (this.collection == null || this.saving) return;
    this.save(this.service.updateCollection(this.order, this.collection), 'COLLECTION_SAVED');
  }

  addComment(): void {
    if (!this.comment.trim() || this.saving) return;
    this.save(this.service.addComment(this.order, this.comment.trim()), 'COMMENT_ADDED', () => this.comment = '');
  }

  async copyPhone(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.order.phone);
      this.toast.show('success', 'ORDERS.PHONE_COPIED');
    } catch {
      this.toast.show('error', 'ORDERS.COPY_FAILED');
    }
  }

  private applyOrder(order: Order): void {
    this.order = order;
    this.selectedStatus = order.status;
    this.followUp = order.follow_up_date;
    this.options = [order.status, ...getNextOrderStatuses(order.status)];
    this.confirming = false;
    this.editingCollection = false;

    const groups = new Map<string, OrderProductGroup>();
    for (const line of order.lines) {
      const key = JSON.stringify([line.product_id, line.product_name, line.unit_price]);
      let group = groups.get(key);
      if (!group) {
        group = {
          name: line.product_name, productId: line.product_id, unitPrice: line.unit_price, total: 0, quantity: 0, lines: [],
        };
        groups.set(key, group);
      }
      group.lines.push(line);
      group.quantity += line.delivered_quantity ?? line.quantity;
      group.total += line.line_total;
    }
    this.groups = [...groups.values()];
  }

  private save(request: Observable<Order>, message: string, afterSave?: () => void): void {
    this.saving = true;
    this.dialog.disableClose = true;
    request.pipe(finalize(() => {
      this.saving = false;
      this.dialog.disableClose = false;
    })).subscribe({
      next: order => {
        this.applyOrder(order);
        afterSave?.();
        this.toast.show('success', 'ORDERS.' + message);
        this.data.onChange();
      },
      error: () => {},
    });
  }
}
