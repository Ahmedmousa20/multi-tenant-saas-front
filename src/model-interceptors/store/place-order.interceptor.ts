import { ModelInterceptorContract } from 'cast-response';
import { PlaceOrder } from '@/models/store/place-order';
import { emptyStringsToNull, normalizeEgyptMobile } from '@/utils/general-helper';

export class PlaceOrderInterceptor implements ModelInterceptorContract<PlaceOrder> {
  receive(model: PlaceOrder): PlaceOrder {
    return model;
  }

  send(model: Partial<PlaceOrder>): Partial<PlaceOrder> {
    model.customer_name = (model.customer_name ?? '').trim();
    model.city = (model.city ?? '').trim();
    model.address = (model.address ?? '').trim();
    model.phone = normalizeEgyptMobile(model.phone ?? '');
    model.quantity = Number(model.quantity ?? 1);
    model.product_id = Number(model.product_id);
    model.notes = (model.notes ?? '').trim();
    // notes is optional: '' is sent as null
    emptyStringsToNull(model);
    return model;
  }
}
