// The values of orders.status, as stored by the API
export const ORDER_STATUS = {
  NEW: 'new',
  CONFIRMED: 'confirmed',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  RETURNED: 'returned',
  CANCELLED: 'cancelled',
  UNREACHABLE: 'unreachable',
  DEFERRED: 'deferred',
  NO_ANSWER: 'no_answer',
  REFUSED: 'refused',
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const ORDER_STATUSES: OrderStatus[] = Object.values(ORDER_STATUS);

export type TagSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';

// The colour of the status tag
export const ORDER_STATUS_SEVERITY: Record<OrderStatus, TagSeverity> = {
  new: 'info',
  confirmed: 'contrast',
  shipped: 'warn',
  delivered: 'success',
  returned: 'danger',
  cancelled: 'secondary',
  unreachable: 'warn',
  deferred: 'secondary',
  no_answer: 'warn',
  refused: 'danger',
};

// The statuses an order can be moved to. Same rule as the API:
// a delivered order can only become returned, refused, or cancelled.
export function getNextOrderStatuses(current: OrderStatus): OrderStatus[] {
  if (current === ORDER_STATUS.DELIVERED) {
    return [ORDER_STATUS.RETURNED, ORDER_STATUS.REFUSED, ORDER_STATUS.CANCELLED];
  }
  return ORDER_STATUSES.filter((status) => status !== current);
}

// ORDERS.STATUS_NEW, ORDERS.STATUS_CONFIRMED, ...
export function getOrderStatusLabelKey(status: string): string {
  return 'ORDERS.STATUS_' + (status ?? '').toUpperCase();
}
