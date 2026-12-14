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
  return orderService.loadPaginated({ ...new PaginationParams(), page_size: ORDERS_PAGE_SIZE }, getTabFilter(tab));
};

export function getTabFilter(tab: OrdersTab) {
  if (tab === ORDERS_TODAY_TAB) return { today_only: true };
  return tab === 'all' ? {} : { status: tab };
}
