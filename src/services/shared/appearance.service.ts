import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { TenantThemeService } from '@/services/shared/tenant-theme.service';
import { StoreInfoService } from '@/services/store/store-info.service';

const DARK_KEY = 'appearance.dark';
const BRAND_KEY = 'appearance.brand';

// Brand colours offered by the colour dot in the top bar
export const BRAND_PRESETS = ['#0f9d6e', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#334155'];

// This browser's look of the dashboard: dark mode (class="dark" on <html>, see styles.scss)
// and a brand colour that replaces the store's own for this user only. Both are kept in localStorage.
@Injectable({
  providedIn: 'root',
})
export class AppearanceService {
  private document = inject(DOCUMENT);
  private tenantTheme = inject(TenantThemeService);
  private storeInfo = inject(StoreInfoService);

  dark = false;
  brand: string | null = null;

  // Called by the dashboard top bar when it opens
  restore(): void {
    this.setDark(this.read(DARK_KEY) === '1', false);
    const brand = this.read(BRAND_KEY);
    if (brand && BRAND_PRESETS.includes(brand)) this.setBrand(brand, false);
  }

  toggleDark(): void {
    this.setDark(!this.dark);
  }

  setDark(dark: boolean, save = true): void {
    this.dark = dark;
    this.document.documentElement.classList.toggle('dark', dark);
    if (save) this.write(DARK_KEY, dark ? '1' : null);
  }

  // null: back to the store's own brand colour
  setBrand(color: string | null, save = true): void {
    this.brand = color;
    const info = this.storeInfo.info;
    this.tenantTheme.apply({ primary: color ?? info.primary_color, accent: info.accent_color });
    if (save) this.write(BRAND_KEY, color);
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string | null): void {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Private mode: the choice lasts until the page is closed
    }
  }
}
