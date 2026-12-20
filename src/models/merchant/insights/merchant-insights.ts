// Response shapes of the merchant endpoints added for the overview, shipping, staff,
// activity log and product insight pages. Property names are the API's (snake_case).

export interface ShippingGovernorateFee {
  governorate: string;
  fee: number;
}

export interface ShippingScheduleDay {
  // 0 = Sunday ... 6 = Saturday
  weekday: number;
  governorates: string[];
}

export interface ShippingSettings {
  default_fee: number;
  // Storefront customers pay no shipping
  free_shipping_for_customers: boolean;
  fees: ShippingGovernorateFee[];
  schedule: ShippingScheduleDay[];
}

export type StaffRole = 'admin' | 'staff';

export interface StaffUser {
  id: string;
  full_name: string | null;
  email: string | null;
  user_name: string | null;
  role: StaffRole;
  is_active: boolean;
  is_current_user: boolean;
  created_at: string;
  last_login_date: string | null;
}

export interface StaffUserWrite {
  full_name: string;
  email: string;
  role: StaffRole;
  password?: string | null;
}

export interface ActivityLogEntry {
  id: number;
  action: string;
  user_name: string | null;
  source: 'user' | 'store';
  order_id: number | null;
  order_number: number | null;
  subject: string | null;
  succeeded: boolean;
  details: string | null;
  created_at: string;
}

export interface ActivityLogFilter {
  search?: string | null;
  action?: string | null;
  date_from?: string | null;
  date_to?: string | null;
}

export interface Page<T> {
  list: T[];
  pagination_info: { current_page: number; page_size: number; total_pages: number; total_items: number };
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface OrderOverview {
  date_from: string;
  date_to: string;
  total: number;
  status_counts: Record<string, number>;
  chart_from: string;
  chart_to: string;
  chart_total: number;
  daily: DailyCount[];
}

export interface OrderOverviewFilter {
  date_from?: string | null;
  date_to?: string | null;
  chart_from?: string | null;
  chart_to?: string | null;
  product_id?: number | null;
}

export interface ProductCounts {
  active: number;
  archived: number;
}

export interface ProductPackageStat {
  quantity: number;
  total_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  delivery_rate: number;
}

export interface ProductAnalytics {
  date_from: string | null;
  date_to: string | null;
  total_orders: number;
  confirmed_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  late_shipped_orders: number;
  in_shipping_orders: number;
  in_shipping_rate: number;
  total_pieces: number;
  in_shipping_pieces: number;
  delivered_pieces: number;
  confirmation_rate: number;
  shipped_rate: number;
  delivery_rate: number;
  packages: ProductPackageStat[];
}

export interface ProductProfitabilityDay {
  date: string;
  follow_up_orders: number;
  total_orders: number;
  confirmed_orders: number;
  delivered_orders: number;
  ad_spend: number | null;
  other_expenses: number | null;
  cost_per_result: number | null;
  cost_per_delivered_order: number | null;
  net_sales: number;
  delivered_pieces: number;
  unit_cost: number | null;
  product_cost: number;
  shipping_cost: number;
  expenses: number | null;
  profit: number | null;
  margin: number | null;
  is_complete: boolean;
}

export interface ProductProfitability {
  date_from: string;
  date_to: string;
  unit_cost: number;
  net_sales: number;
  expenses: number | null;
  profit: number | null;
  margin: number | null;
  missing_expense_days: number;
  complete_days: number;
  days: ProductProfitabilityDay[];
}

export interface ProductExpenseWrite {
  date: string;
  ad_spend: number;
  other_expenses: number;
}
