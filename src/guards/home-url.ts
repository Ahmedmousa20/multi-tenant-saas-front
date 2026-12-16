import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { ROLES_ENUM } from '@/enums/roles-enum';
import { LoggedInUser } from '@/models/auth/logged-in-user';
import { CookieService } from '@/services/shared/cookie.service';

export const LOGIN_URL = '/login';
export const OWNER_HOME_URL = '/tenants';
export const STORE_HOME_URL = '/admin';

// The first page of the signed-in user on the admin host:
// the platform owner manages tenants, a merchant or staff member works on their store.
export function homeUrlFor(user: LoggedInUser | null | undefined): string {
  if (!user) return LOGIN_URL;
  const roles = Array.isArray(user.roles) ? user.roles : user.roles ? [user.roles] : [];
  return roles.includes(ROLES_ENUM.PlatformOwner) ? OWNER_HOME_URL : STORE_HOME_URL;
}

// First page inside /admin: the dashboard for the store administrator, the orders page for staff
export function storeHomeFor(cookieService: CookieService): string {
  const user = cookieService.getCookie(COOKIE_ENUM.USER_DATA) as LoggedInUser | null;
  const roles = !user ? [] : Array.isArray(user.roles) ? user.roles : user.roles ? [user.roles] : [];
  return roles.includes(ROLES_ENUM.Merchant) ? '/admin/dashboard' : '/admin/orders';
}

export function homeUrl(cookieService: CookieService): string {
  return homeUrlFor(cookieService.getCookie(COOKIE_ENUM.USER_DATA) as LoggedInUser | null);
}

// The admin host of this deployment: the first label of the current host replaced with "admin"
// (brand1.example.com -> admin.example.com, keeping the port).
export function adminHostOrigin(): string {
  const { protocol, host } = window.location;
  return `${protocol}//admin.${host.substring(host.indexOf('.') + 1)}`;
}

// The public storefront of a store: <subdomain>.<base domain>
export function storefrontOrigin(subdomain: string): string {
  const { protocol, host } = window.location;
  return `${protocol}//${subdomain}.${host.substring(host.indexOf('.') + 1)}`;
}
