// What the API returns after an order is placed
export class OrderConfirmation {
  declare order_number: number;
  declare product_name: string;
  declare quantity: number;
  declare unit_price: number;
  declare total_amount: number;
}
