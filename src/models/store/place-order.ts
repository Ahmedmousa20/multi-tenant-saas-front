import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { PlaceOrderInterceptor } from '@/model-interceptors/store/place-order.interceptor';

const { send, receive } = new PlaceOrderInterceptor();

// The order form of the storefront. Property names are the column names of "orders" / "order_lines".
@InterceptModel({ send, receive })
export class PlaceOrder {
  // The basket. Without lines, product_id / variant_id / quantity are the one product ordered.
  declare lines?: PlaceOrderLine[];
  declare product_id?: number;
  declare variant_id?: number | null;
  declare quantity?: number;
  declare customer_name: string;
  declare phone: string;
  declare governorate: string;
  declare city: string;
  declare address: string;
  declare notes: string | null;
  // Bot trap: hidden from people, so it stays empty for them
  declare website: string | null;
  // Answer of the CAPTCHA widget, when the store has one
  declare captcha_token: string | null;

  // Same rules as the API (PlaceOrderModel)
  buildForm() {
    const { quantity, customer_name, phone, governorate, city, address, notes } = this;

    return {
      quantity: [
        quantity ?? 1,
        [
          Validators.required,
          Validators.min(1),
          Validators.max(CustomValidators.defaultLengths.ORDER_QUANTITY_MAX),
          CustomValidators.pattern('INTEGER'),
        ],
      ],
      customer_name: [
        customer_name ?? '',
        [
          Validators.required,
          Validators.minLength(CustomValidators.defaultLengths.MIN_LENGTH),
          Validators.maxLength(CustomValidators.defaultLengths.NAME_MAX),
        ],
      ],
      phone: [
        phone ?? '',
        [
          Validators.required,
          Validators.maxLength(CustomValidators.defaultLengths.PHONE_NUMBER_MAX),
          CustomValidators.egyptMobile,
        ],
      ],
      governorate: [governorate ?? null, [Validators.required]],
      city: [
        city ?? '',
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(CustomValidators.defaultLengths.CITY_MAX),
        ],
      ],
      address: [
        address ?? '',
        [
          Validators.required,
          Validators.minLength(CustomValidators.defaultLengths.ADDRESS_MIN),
          Validators.maxLength(CustomValidators.defaultLengths.ADDRESS_MAX),
        ],
      ],
      notes: [notes ?? '', [Validators.maxLength(CustomValidators.defaultLengths.NOTES)]],
      website: [''],
    };
  }
}

export interface PlaceOrderLine {
  product_id: number;
  variant_id: number | null;
  quantity: number;
}
