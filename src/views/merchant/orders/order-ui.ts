import { getOrderStatusLabelKey, OrderStatus } from '@/constants/order-status';
import { Order } from '@/models/merchant/order/order';

export const ORDER_TABS: OrderStatus[] = [
  'new', 'unreachable', 'deferred', 'confirmed', 'cancelled', 'shipped', 'no_answer',
  'delivered', 'refused', 'returned',
];

export const ORDER_STATUS_ICONS: Record<OrderStatus, string> = {
  new: 'clock',
  unreachable: 'phone',
  deferred: 'calendar',
  confirmed: 'check-circle',
  cancelled: 'times-circle',
  shipped: 'truck',
  no_answer: 'phone',
  delivered: 'check-circle',
  refused: 'ban',
  returned: 'undo',
};

export const ORDER_PANEL_CLASS = 'merchant-order-dialog';
export const ORDER_BACKDROP_CLASS = 'merchant-order-backdrop';

export const getStatusLabel = getOrderStatusLabelKey;

export function whatsapp(phone: string): string {
  return 'https://wa.me/20' + phone.replace(/\D/g, '').replace(/^0/, '');
}

export function formatPhone(phone: string): string {
  return phone.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1 $2 $3');
}

export function orderDate(value: string | null, lang: string, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Africa/Cairo',
    numberingSystem: 'latn',
  }).format(date);
}

export function orderedPieces(order: Order): number {
  return order.lines.reduce((total, line) => total + line.quantity, 0);
}

export function deliveredPieces(order: Order): number | null {
  if (order.lines.every(line => line.delivered_quantity == null))
    return order.status === 'delivered' ? orderedPieces(order) : null;
  return order.lines.reduce((total, line) => total + (line.delivered_quantity ?? 0), 0);
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
