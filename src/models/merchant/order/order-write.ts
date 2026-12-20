export interface OrderWriteLine {
  id: number | null;
  product_id: number | null;
  // Required for a new line of a product with colours / sizes
  variant_id: number | null;
  quantity: number | null;
  unit_price: number | null;
  delivered_quantity: number | null;
  specifications: string;
}

export interface OrderWrite {
  customer_name: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  notes: string;
  follow_up_date: string | null;
  shipping_fee: number | null;
  carrier_shipping_cost: number | null;
  lines: OrderWriteLine[];
}

export interface OrderDeliveryLine {
  id: number;
  product_name: string;
  variant_name?: string | null;
  specifications: string | null;
  quantity: number;
  delivered_quantity: number | null;
  unit_price: number | null;
}
