// Property names are the column names of the "order_lines" table
export class OrderLine {
  declare id: number;
  declare product_id: number;
  // The name and the price of the product when the order was placed
  declare product_name: string;
  declare unit_price: number;
  declare quantity: number;
  // Read only: unit_price × quantity
  declare line_total: number;
}
