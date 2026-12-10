import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { InterceptModel } from 'cast-response';
import { OrderService } from '@/services/merchant/order.service';
import { OrderInterceptor } from '@/model-interceptors/merchant/order.interceptor';
import { OrderLine } from '@/models/merchant/order/order-line';
import { OrderStatus } from '@/constants/order-status';

const { send, receive } = new OrderInterceptor();

// Property names are the column names of the "orders" table.
// Orders are placed from the storefront: the merchant only reads them and changes their status.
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
  declare created_at: string;
  declare updated_at: string | null;
  declare row_version: number;
  declare lines: OrderLine[];

  // "Product name × quantity" of every line, for the list
  getSummary(): string {
    return (this.lines ?? []).map((line) => `${line.product_name} × ${line.quantity}`).join(', ');
  }
}
