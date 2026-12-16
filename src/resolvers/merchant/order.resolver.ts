import { Order } from '@/models/merchant/order/order';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { OrderService } from '@/services/merchant/order.service';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { ORDER_STATUS, ORDER_STATUSES, OrderStatus } from '@/constants/order-status';

export const ORDERS_TODAY_TAB = 'today';
export const ORDERS_PAGE_SIZE = 50;
export type OrdersTab = OrderStatus | 'all' | typeof ORDERS_TODAY_TAB;

export function getOrdersTab(route: ActivatedRouteSnapshot): OrdersTab {
  const tab = route.queryParamMap.get('tab') as OrdersTab | null;
  if (tab === 'all' || tab === ORDERS_TODAY_TAB || (tab && ORDER_STATUSES.includes(tab))) return tab;
  return ORDER_STATUS.NEW;
}

export const orderResolver: ResolveFn<PaginatedList<Order>> = (route: ActivatedRouteSnapshot) => {
  const orderService = inject(OrderService);
  const tab = getOrdersTab(route);
  const linked = getLinkedFilter(route);
  const search = linked.search;
  delete linked.search;
  return orderService.loadPaginated(
    { ...new PaginationParams(), page_size: ORDERS_PAGE_SIZE },
    { ...linked, ...getTabFilter(tab), ...(search ? { search } : {}) },
  );
};

// Filters another page can open the list with: ?q=<search>&date_from=&date_to=&product_id=
export function getLinkedFilter(route: ActivatedRouteSnapshot): { search?: string; date_from?: string; date_to?: string; product_id?: number } {
  const params = route.queryParamMap;
  const filter: { search?: string; date_from?: string; date_to?: string; product_id?: number } = {};
  const isDate = (value: string | null): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const q = params.get('q')?.trim();
  if (q) filter.search = q;
  const from = params.get('date_from');
  if (isDate(from)) filter.date_from = from;
  const to = params.get('date_to');
  if (isDate(to)) filter.date_to = to;
  const productId = Number(params.get('product_id'));
  if (Number.isInteger(productId) && productId > 0) filter.product_id = productId;
  return filter;
}

export function getTabFilter(tab: OrdersTab) {
  if (tab === ORDERS_TODAY_TAB) return { today_only: true };
  return tab === 'all' ? {} : { status: tab };
}
