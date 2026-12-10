import { Order } from '@/models/merchant/order/order';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { OrderService } from '@/services/merchant/order.service';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';

export const ORDERS_TODAY_TAB = 'today';

// /admin/orders            -> all the orders
// /admin/orders?tab=today  -> the "Today" tab (the dashboard links to it)
export const orderResolver: ResolveFn<PaginatedList<Order>> = (route: ActivatedRouteSnapshot) => {
  const orderService = inject(OrderService);
  const todayOnly = route.queryParamMap.get('tab') === ORDERS_TODAY_TAB;
  return orderService.loadPaginated(new PaginationParams(), todayOnly ? { today_only: true } : {});
};
