export class OrderFilter {
  declare order_number: number | null;
  declare customer_name: string | null;
  declare phone: string | null;
  declare status: string | null;
  declare date_from: string | null; // YYYY-MM-DD
  declare date_to: string | null; // YYYY-MM-DD
  // The "Today" tab
  declare today_only: boolean | null;
}
