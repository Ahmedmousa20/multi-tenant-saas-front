// Storefront addresses. Every store lives under one path of the main domain: https://<domain>/store/<slug>
// (the admin area stays on admin.<domain>). The slug is the store's "subdomain" field.
// This file is the only place in the front end that knows the shape of a store address: to serve stores
// on subdomains or custom domains later, change these helpers (and TenantResolver in the API).

// The one place to rename the storefront path (keep StoreAddress.PathPrefix in the API the same)
export const STORE_PATH_PREFIX = 'store';

// The header that tells the API which store a storefront call is for (read by TenantResolutionMiddleware)
export const STORE_HEADER = 'X-Store';

const PLATFORM_SUBDOMAIN = 'admin';

// The store named by the current address (/store/<slug>/...), or null outside a storefront
export function storeSlugFromPath(pathname: string = window.location.pathname): string | null {
  const match = new RegExp(`^/${STORE_PATH_PREFIX}/([^/?#]+)`).exec(pathname);
  return match ? decodeURIComponent(match[1]).toLowerCase() : null;
}

// The router path of a storefront: /store/<slug>
export function storeBasePath(slug: string): string {
  return `/${STORE_PATH_PREFIX}/${encodeURIComponent(slug)}`;
}

// The main domain of this deployment (with the port), seen from any of its hosts:
// admin.example.com -> example.com, www.example.com -> example.com, example.com -> example.com
export function mainHost(): string {
  const host = window.location.host;
  for (const label of [PLATFORM_SUBDOMAIN, 'www']) {
    if (host.startsWith(label + '.')) return host.substring(label.length + 1);
  }
  return host;
}

// The full public address of a store: https://example.com/store/<slug>
export function storefrontUrl(slug: string): string {
  return `${window.location.protocol}//${mainHost()}${storeBasePath(slug)}`;
}

// What comes before the slug in a store address, for forms: example.com/store/
export function storefrontPrefix(): string {
  return `${mainHost()}/${STORE_PATH_PREFIX}/`;
}
