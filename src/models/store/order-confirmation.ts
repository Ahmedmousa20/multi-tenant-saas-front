// What the API returns after an order is placed
export class OrderConfirmation {
  declare order_number: number;
  declare product_name: string;
  declare quantity: number;
  declare unit_price: number;
  declare total_amount: number;
  // Part of total_amount: the shipping the customer pays
  declare shipping_fee?: number;
  // Every line of the order (the basket)
  declare lines?: OrderConfirmationLine[];
}

export interface OrderConfirmationLine {
  product_name: string;
  variant_name: string | null;
  quantity: number;
  unit_price: number;
}
