// Property names are the column names of the "order_lines" table
export class OrderLine {
  declare id: number;
  declare product_id: number;
  // The name and the price of the product when the order was placed
  declare product_name: string;
  // The variant ordered ("أحمر / XL"), copied when the line was made
  declare variant_id: number | null;
  declare variant_name: string | null;
  declare unit_price: number;
  declare quantity: number;
  declare delivered_quantity: number | null;
  declare specifications: string | null;
  // Read only: unit_price × quantity
  declare line_total: number;
}
