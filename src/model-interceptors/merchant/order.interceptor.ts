import { ModelInterceptorContract } from 'cast-response';
import { Order } from '@/models/merchant/order/order';

export class OrderInterceptor implements ModelInterceptorContract<Order> {
  receive(model: Order): Order {
    model.lines = model.lines ?? [];
    model.comments = model.comments ?? [];
    return model;
  }

  send(model: Partial<Order>): Partial<Order> {
    return model;
  }
}
