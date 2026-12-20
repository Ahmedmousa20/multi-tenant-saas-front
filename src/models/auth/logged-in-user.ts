// The data of the logged-in user, read from the mtsaas_user_data cookie (same names the API writes)
export class LoggedInUser {
  version?: string;
  is_active?: string;
  user_name?: string;
  role_name?: string;
  tenant_id?: string;
  brand_name?: string;
  // The store slug of a merchant or staff account: its public storefront is <domain>/store/<slug>
  subdomain?: string;
  roles?: string | string[];
}
