export class OrderReportFilter {
  declare date_from: string | null; // YYYY-MM-DD
  declare date_to: string | null; // YYYY-MM-DD
  declare category_id: number | null;
}

export class OrderReport {
  declare orders_count: number;
}

export class Dashboard {
  declare today_orders_count: number;
}
