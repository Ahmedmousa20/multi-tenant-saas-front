import { HOST_TYPE_ENUM } from '@/enums/host-type-enum';

// What GET /store says about the host the application was opened on
export class StoreInfo {
  host_type: HOST_TYPE_ENUM = HOST_TYPE_ENUM.UNKNOWN;
  brand_name: string | null = null;
  is_active: boolean = false;
  // Optional brand colours of the store (hex). The API does not send them yet; when it does,
  // TenantThemeService applies them at startup.
  primary_color: string | null = null;
  accent_color: string | null = null;
  // Public key of the order form CAPTCHA (Cloudflare Turnstile); null when the API has none configured
  captcha_site_key: string | null = null;
  // The store's own cover picture for the home page; null = the default cover in the brand colour
  hero_image_url: string | null = null;

  isPlatform(): boolean {
    return this.host_type === HOST_TYPE_ENUM.PLATFORM;
  }

  isTenant(): boolean {
    return this.host_type === HOST_TYPE_ENUM.TENANT;
  }
}
