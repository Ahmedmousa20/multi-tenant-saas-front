import { TranslateModule } from '@ngx-translate/core';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { PaginatorModule } from 'primeng/paginator';
import { InputTextModule } from 'primeng/inputtext';
import { DatePickerModule } from 'primeng/datepicker';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { FormsModule } from '@angular/forms';
import { OrderDetailsModalComponent } from '../order-details-modal/order-details-modal.component';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { Order } from '@/models/merchant/order/order';
import { OrderFilter } from '@/models/merchant/order/order-filter';
import { OrderService } from '@/services/merchant/order.service';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import {
  getOrderStatusLabelKey,
  ORDER_STATUS_SEVERITY,
  ORDER_STATUSES,
  OrderStatus,
} from '@/constants/order-status';
import { ORDERS_TODAY_TAB } from '@/resolvers/merchant/order.resolver';
import { BreedCrumbComponent } from '../../../../shared/breed-crumb/breed-crumb.component';

type OrdersTab = 'all' | 'today';

@Component({
  selector: 'app-orders-list',
  imports: [
    InputTextModule,
    TableModule,
    CommonModule,
    PaginatorModule,
    DatePickerModule,
    FormsModule,
    Select,
    Tag,
    BreedCrumbComponent,
    TranslateModule,
  ],
  templateUrl: './orders-list.component.html',
  styleUrl: './orders-list.component.scss',
})
export class OrdersListComponent extends BaseListComponent<
  Order,
  OrderDetailsModalComponent,
  OrderService,
  OrderFilter
> {
  dialogSize = {
    width: '100%',
    maxWidth: '860px',
  };
  orderService = inject(OrderService);
  router = inject(Router);
  filterModel: OrderFilter = new OrderFilter();
  activeTab: OrdersTab = 'all';
  declare statusOptions: { label: string; value: OrderStatus }[];

  override get service() {
    return this.orderService;
  }

  override initListComponent(): void {
    this.fillStatusOptions();

    // The resolver already loaded the right page for ?tab=today
    if (this.activatedRoute.snapshot.queryParamMap.get('tab') === ORDERS_TODAY_TAB) {
      this.activeTab = 'today';
      this.filterModel.today_only = true;
      this.appliedFilter = { ...this.filterModel };
    }
  }

  protected override listenToLanguageChanges(): void {
    this.fillStatusOptions();
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'ORDERS.ORDERS' }];
  }

  fillStatusOptions() {
    this.statusOptions = ORDER_STATUSES.map((status) => ({
      label: this.translateService.instant(getOrderStatusLabelKey(status)),
      value: status,
    }));
  }

  getStatusLabelKey(status: string): string {
    return getOrderStatusLabelKey(status);
  }

  getStatusSeverity(status: OrderStatus) {
    return ORDER_STATUS_SEVERITY[status] ?? 'secondary';
  }

  // "All orders" / "Today": the other filters stay as they are
  setTab(tab: OrdersTab): void {
    if (this.activeTab === tab) return;

    this.activeTab = tab;
    this.filterModel.today_only = tab === 'today' ? true : null;
    if (tab === 'today') {
      this.filterModel.date_from = null;
      this.filterModel.date_to = null;
    }

    // Keeps the tab in the address, so a refresh opens the same tab
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { tab: tab === 'today' ? ORDERS_TODAY_TAB : null },
      replaceUrl: true,
    });

    this.search();
  }

  // Clears the filters and stays on the current tab
  resetOrdersSearch(): void {
    const filterModel = new OrderFilter();
    if (this.activeTab === 'today') {
      filterModel.today_only = true;
    }
    this.filterModel = filterModel;
    this.search();
  }

  // Order details and status change
  override openDialog(model: Order): void {
    this.openBaseDialog(OrderDetailsModalComponent as any, model, ViewModeEnum.VIEW);
  }
}
