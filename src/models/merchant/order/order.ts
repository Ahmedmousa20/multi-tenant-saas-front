import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { InterceptModel } from 'cast-response';
import { OrderService } from '@/services/merchant/order.service';
import { OrderInterceptor } from '@/model-interceptors/merchant/order.interceptor';
import { OrderLine } from '@/models/merchant/order/order-line';
import { OrderStatus } from '@/constants/order-status';

const { send, receive } = new OrderInterceptor();

// Property names are the column names of the "orders" table.
@InterceptModel({ send, receive })
export class Order extends BaseCrudModel<Order, OrderService> {
  override $$__service_name__$$: string = 'OrderService';
  declare order_number: number;
  declare customer_name: string;
  declare phone: string;
  declare governorate: string;
  declare city: string;
  declare address: string;
  declare notes: string | null;
  declare status: OrderStatus;
  declare total_amount: number;
  declare shipping_fee: number;
  declare carrier_shipping_cost: number;
  declare collected_amount: number | null;
  declare shipped_at: string | null;
  declare follow_up_date: string | null;
  declare created_at: string;
  declare updated_at: string | null;
  declare row_version: number;
  declare lines: OrderLine[];
  declare comments: OrderComment[];

  // "Product name × quantity" of every line, for the list
  getSummary(): string {
    return (this.lines ?? []).map((line) => `${line.product_name} × ${line.quantity}`).join(', ');
  }
}

export interface OrderComment {
  id: number;
  author: string;
  text: string;
  created_at: string;
}
