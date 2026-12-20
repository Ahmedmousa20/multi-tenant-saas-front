import { CommonModule } from '@angular/common';
import { afterNextRender, Component, ElementRef, HostListener, inject, Injector, TemplateRef, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, Subject, catchError, debounceTime, distinctUntilChanged, skip, switchMap, takeUntil } from 'rxjs';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { GOVERNORATES } from '@/constants/governorates';
import { ORDER_STATUS, OrderStatus } from '@/constants/order-status';
import { Order } from '@/models/merchant/order/order';
import { OrderFilter } from '@/models/merchant/order/order-filter';
import { getLinkedFilter, getOrdersTab, getTabFilter, ORDERS_PAGE_SIZE, OrdersTab } from '@/resolvers/merchant/order.resolver';
import { OrderService } from '@/services/merchant/order.service';
import { AuthService } from '@/services/auth/auth.service';
import { ROLES_ENUM } from '@/enums/roles-enum';
import { SharedService } from '@/services/shared.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { NotificationService } from '@/services/merchant/notification.service';
import { OrderDetailsModalComponent } from '../order-details-modal/order-details-modal.component';
import { OrderActionComponent, OrderActionMode } from '../order-action/order-action.component';
import {
  deliveredPieces, formatPhone, getStatusLabel, orderDate, orderedPieces, ORDER_BACKDROP_CLASS,
  ORDER_PANEL_CLASS, ORDER_STATUS_ICONS, ORDER_TABS, whatsapp,
} from '../order-ui';

const columns = [
  ['customer_name', 'CUSTOMER_NAME'], ['phone', 'PHONE'], ['product', 'PRODUCT_NAME'],
  ['quantity', 'QUANTITY'], ['delivered_quantity', 'DELIVERED_QUANTITY'], ['unit_price', 'UNIT_PRICE'],
  ['shipping_fee', 'SHIPPING_FEE'], ['total', 'TOTAL'], ['collected', 'COLLECTED'],
  ['status', 'STATUS'], ['created_at', 'CREATED_AT'], ['shipped_at', 'SHIPPED_AT'],
  ['updated_at', 'UPDATED_AT'], ['governorate', 'GOVERNORATE'], ['address', 'ADDRESS'],
  ['notes', 'NOTES'],
] as const;

type OrderColumn = (typeof columns)[number][0];

const defaultColumns: OrderColumn[] = ['customer_name', 'phone', 'product', 'total', 'status', 'created_at'];
const columnsKey = 'merchant.orders.columns.v2';
// Choices saved before product name and created date became defaults: kept, with those two added once.
const oldColumnsKey = 'merchant.orders.columns';
const quickActions = {
  new: { label: 'CONFIRM', next: ORDER_STATUS.CONFIRMED },
  confirmed: { label: 'SHIP', next: ORDER_STATUS.SHIPPED },
  shipped: { label: 'DELIVER', next: ORDER_STATUS.DELIVERED },
} as const;

@Component({
  selector: 'app-orders-list',
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './orders-list.component.html',
  styleUrls: ['./orders-list.component.scss', './orders-table.scss'],
})
export class OrdersListComponent extends BaseListComponent<Order, OrderDetailsModalComponent, OrderService, OrderFilter> {
  override rows = ORDERS_PAGE_SIZE;
  override dialogSize = { width: 'calc(100vw - 32px)', maxWidth: '1160px' };
  override readonly service = inject(OrderService);
  readonly sharedService = inject(SharedService);
  // Staff follow up orders only: no create, edit or delete
  readonly canManage = inject(AuthService).hasRole(ROLES_ENUM.Merchant);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly notifications = inject(NotificationService);
  private readonly reload = new Subject<void>();
  private readonly searchQuery = new Subject<string>();
  @ViewChild('statusTabs') private statusTabs?: ElementRef<HTMLElement>;

  readonly tabs: OrdersTab[] = [...ORDER_TABS, 'all', 'today'];
  readonly columns = columns;
  readonly governorates = GOVERNORATES;
  readonly weekdays = [6, 0, 1, 2, 3, 4, 5];
  readonly filterDates = [
    ['date_from', 'CREATED_FROM'], ['date_to', 'CREATED_TO'], ['shipping_date', 'SHIPPED_AT'],
    ['follow_up_from', 'FOLLOW_UP_FROM'], ['follow_up_to', 'FOLLOW_UP_TO'],
  ] as const;
  readonly getStatusLabel = getStatusLabel;
  readonly icons = ORDER_STATUS_ICONS;
  readonly formatPhone = formatPhone;
  readonly whatsapp = whatsapp;
  readonly orderedPieces = orderedPieces;
  readonly deliveredPieces = deliveredPieces;

  filterModel = new OrderFilter();
  filterDraft = new OrderFilter();
  activeTab: OrdersTab = 'new';
  query = '';
  columnMenuOpen = false;
  visibleColumns = this.readColumns();
  selected = new Set<number>();
  updating = new Set<number>();
  products: { id: number; name: string }[] = [];
  loadingProducts = false;
  productsFailed = false;
  loading = false;
  listFailed = false;
  exporting = false;

  override initListComponent(): void {
    this.activeTab = getOrdersTab(this.activatedRoute.snapshot);
    const { search, ...linked } = getLinkedFilter(this.activatedRoute.snapshot);
    this.query = search ?? '';
    this.filterModel = Object.assign(new OrderFilter(), linked);
    this.paginationParams.page_size = ORDERS_PAGE_SIZE;
    this.setAppliedFilter();
    this.revealActiveTab();

    this.reload.pipe(
      switchMap(() => this.loadList().pipe(catchError(() => {
        this.loading = false;
        this.listFailed = true;
        this.handleLoadListError();
        return EMPTY;
      }))),
      takeUntil(this.destroy$),
    ).subscribe(response => {
      this.handleLoadListSuccess(response);
      this.loading = false;
      if (this.first > 0 && this.first >= this.paginationInfo.total_items) {
        this.goToPage(this.pageCount);
      }
    });

    this.searchQuery.pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.search());
    this.activatedRoute.queryParamMap.pipe(skip(1), takeUntil(this.destroy$)).subscribe(() => {
      this.activeTab = getOrdersTab(this.activatedRoute.snapshot);
      this.revealActiveTab();
      this.search();
    });
    // A customer ordered on the store's website: show it without a refresh (the selection is kept)
    this.notifications.newOrder$.pipe(takeUntil(this.destroy$)).subscribe(() => this.reload.next());
  }

  private revealActiveTab(): void {
    afterNextRender(() => {
      const tabs = this.statusTabs?.nativeElement;
      if (tabs && tabs.scrollWidth > tabs.clientWidth) {
        tabs.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }, { injector: this.injector });
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'ORDERS.ORDERS' }];
  }

  override reloadList(): void {
    this.loading = true;
    this.listFailed = false;
    this.selected.clear();
    this.reload.next();
  }

  setTab(tab: OrdersTab): void {
    if (tab === this.activeTab) return;
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { tab: tab === ORDER_STATUS.NEW ? null : tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  tabLabel(tab: OrdersTab): string {
    if (tab === 'all') return 'ORDERS.ALL_ORDERS';
    if (tab === 'today') return 'ORDERS.TODAY';
    return getStatusLabel(tab);
  }

  updateQuery(query: string): void {
    this.query = query;
    this.searchQuery.next(query);
  }

  private setAppliedFilter(): void {
    this.appliedFilter = {
      ...Object.fromEntries(this.filterEntries()),
      ...getTabFilter(this.activeTab),
      search: this.query.trim(),
    };
  }

  override search(): void {
    this.setAppliedFilter();
    this.paginationParams.page_number = 1;
    this.first = 0;
    this.reloadList();
  }

  get filterCount(): number {
    return this.filterEntries().length;
  }

  private filterEntries() {
    return Object.entries(this.filterModel).filter(([key, value]) => {
      if (this.activeTab === 'today' && (key === 'date_from' || key === 'date_to')) return false;
      return value !== null && value !== undefined && value !== '';
    });
  }

  openFilters(template: TemplateRef<unknown>): void {
    this.filterDraft = { product_id: null, governorate: null, shipping_weekday: null, ...this.filterModel };
    this.loadFilterProducts();
    this.matDialog.open(template, { ...this.dialogConfig('830px'), id: 'order-filters', ariaLabel: this.translateService.instant('ORDERS.FILTERS') });
  }

  loadFilterProducts(): void {
    if (this.loadingProducts) return;
    this.loadingProducts = true;
    this.productsFailed = false;
    this.service.productOptions().pipe(takeUntil(this.destroy$)).subscribe({
      next: products => {
        this.products = products;
        this.loadingProducts = false;
      },
      error: () => {
        this.loadingProducts = false;
        this.productsFailed = true;
      },
    });
  }

  applyFilters(form: NgForm): void {
    if (form.invalid) return;
    const { date_from, date_to, follow_up_from, follow_up_to } = this.filterDraft;
    if ((date_from && date_to && date_from > date_to) || (follow_up_from && follow_up_to && follow_up_from > follow_up_to)) {
      this.toast.show('error', 'ORDERS.INVALID_RANGE');
      return;
    }
    this.filterModel = { ...this.filterDraft };
    this.search();
    this.matDialog.getDialogById('order-filters')?.close();
  }

  clearFilters(): void {
    this.filterModel = new OrderFilter();
    this.search();
    this.matDialog.getDialogById('order-filters')?.close();
  }

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.paginationInfo.total_items / this.rows));
  }

  get page(): number {
    return this.paginationParams.page_number;
  }

  get rangeEnd(): number {
    return Math.min(this.first + this.rows, this.paginationInfo.total_items);
  }

  goToPage(page: number): void {
    this.paginationParams.page_number = Math.min(this.pageCount, Math.max(1, page));
    this.first = (this.page - 1) * this.rows;
    this.reloadList();
  }

  changePageSize(rows: number): void {
    this.rows = rows;
    this.paginationParams.page_size = rows;
    this.goToPage(1);
  }

  // Every order of the current tab, search and filters (all pages) as an Excel file
  exportExcel(): void {
    if (this.exporting) return;
    if (!this.paginationInfo.total_items) {
      this.toast.show('error', 'ORDERS.EXPORT_EMPTY');
      return;
    }
    this.exporting = true;
    this.service.exportExcel(this.appliedFilter ?? {}, this.langService.getCurrentLanguage())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: file => {
          this.exporting = false;
          const url = URL.createObjectURL(file);
          const link = document.createElement('a');
          link.href = url;
          link.download = `orders-${new Date().toISOString().slice(0, 10)}.xlsx`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
        error: () => {
          this.exporting = false;
          this.toast.show('error', 'ORDERS.EXPORT_FAILED');
        },
      });
  }

  selectOrder(order: Order, checked: boolean): void {
    if (checked) this.selected.add(order.id);
    else this.selected.delete(order.id);
  }

  selectPage(checked: boolean): void {
    this.selected = new Set(checked ? this.list.map(order => order.id) : []);
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeColumnMenu(): void {
    this.columnMenuOpen = false;
  }

  toggleColumn(column: OrderColumn): void {
    const chosen = new Set(this.visibleColumns);
    if (chosen.has(column)) chosen.delete(column);
    else chosen.add(column);
    this.setVisibleColumns(columns.filter(([id]) => chosen.has(id)).map(([id]) => id));
  }

  resetColumns(): void {
    this.setVisibleColumns([...defaultColumns]);
  }

  private readColumns(): OrderColumn[] {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(columnsKey) ?? 'null');
      if (Array.isArray(stored)) return columns.filter(([id]) => stored.includes(id)).map(([id]) => id);
      const old: unknown = JSON.parse(localStorage.getItem(oldColumnsKey) ?? 'null');
      if (Array.isArray(old)) {
        const chosen = new Set<string>([...old, 'product', 'created_at']);
        const merged = columns.filter(([id]) => chosen.has(id)).map(([id]) => id);
        localStorage.setItem(columnsKey, JSON.stringify(merged));
        localStorage.removeItem(oldColumnsKey);
        return merged;
      }
    } catch {
      // Column selection also works when storage is unavailable.
    }
    return [...defaultColumns];
  }

  private setVisibleColumns(value: OrderColumn[]): void {
    this.visibleColumns = value;
    try {
      localStorage.setItem(columnsKey, JSON.stringify(value));
    } catch {
      // The current selection is still applied.
    }
  }

  columnLabel(column: OrderColumn): string {
    return 'ORDERS.' + columns.find(([id]) => id === column)?.[1];
  }

  date(value: string | null, withTime = false): string {
    return orderDate(value, this.langService.getCurrentLanguage(), withTime);
  }

  quickAction(status: OrderStatus) {
    return quickActions[status as keyof typeof quickActions];
  }

  runQuickAction(order: Order): void {
    const action = this.quickAction(order.status);
    if (!action || this.updating.has(order.id)) return;
    if (action.next === ORDER_STATUS.DELIVERED) {
      this.openAction('delivery', order);
      return;
    }

    this.updating.add(order.id);
    this.service.changeStatus(order, action.next).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.updating.delete(order.id);
        this.toast.show('success', 'ORDERS.STATUS_CHANGED_SUCCESSFULLY');
        this.reloadList();
      },
      error: () => this.updating.delete(order.id),
    });
  }

  override openDialog(order: Order): void {
    this.matDialog.open(OrderDetailsModalComponent, {
      ...this.dialogConfig(this.dialogSize.maxWidth),
      ariaLabel: this.translateService.instant('ORDERS.DETAILS') + ' #' + order.order_number,
      data: { order, onChange: () => this.reloadList() },
    }).afterClosed().pipe(takeUntil(this.destroy$)).subscribe(action => {
      if (action) this.openAction(action.mode, action.order, true);
    });
  }

  openAction(mode: OrderActionMode, order?: Order, fromDetails = false): void {
    const maxWidth = { create: '830px', edit: '830px', delivery: '770px', delete: '520px' }[mode];
    this.matDialog.open(OrderActionComponent, {
      ...this.dialogConfig(maxWidth),
      ariaLabel: this.translateService.instant('ORDERS.' + (mode === 'delivery' ? 'DELIVERY_TITLE' : mode.toUpperCase())),
      data: { mode, order },
    }).afterClosed().pipe(takeUntil(this.destroy$)).subscribe(updated => {
      if (updated) this.reloadList();
      if (fromDetails && order) this.openDialog(updated && updated !== true ? updated : order);
    });
  }

  private dialogConfig(maxWidth: string) {
    return {
      width: this.dialogSize.width,
      maxWidth,
      maxHeight: 'calc(100dvh - 32px)',
      direction: this.langService.getDirection(),
      ariaModal: true,
      panelClass: ORDER_PANEL_CLASS,
      backdropClass: ORDER_BACKDROP_CLASS,
    };
  }
}
