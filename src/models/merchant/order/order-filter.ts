export class OrderFilter {
  declare order_number?: number | null;
  declare customer_name?: string | null;
  declare phone?: string | null;
  declare status?: string | null;
  declare date_from?: string | null;
  declare date_to?: string | null;
  declare today_only?: boolean | null;
  declare search?: string | null;
  declare product_id?: number | null;
  declare governorate?: string | null;
  declare address?: string | null;
  declare shipping_date?: string | null;
  declare shipping_weekday?: number | null;
  declare follow_up_from?: string | null;
  declare follow_up_to?: string | null;
}
