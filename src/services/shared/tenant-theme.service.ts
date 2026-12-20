import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

// A tenant's brand colours. Any colour left out keeps the platform default from tailwind.css.
export interface TenantBrand {
  primary?: string | null;
  accent?: string | null;
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

// The brand variables this service may write on <html>.
const BRAND_VARIABLES = [
  '--color-primary',
  '--color-primary-hover',
  '--color-primary-light',
  '--color-primary-contrast',
  '--color-accent',
  '--color-accent-hover',
] as const;

// Applies a tenant's brand by setting the brand CSS variables on <html>.
// Tailwind utilities, the SCSS and the PrimeNG preset all read these variables, so nothing else changes.
@Injectable({
  providedIn: 'root',
})
export class TenantThemeService {
  private document = inject(DOCUMENT);

  apply(brand: TenantBrand | null | undefined): void {
    this.reset();
    if (!brand) return;

    const style = this.document.documentElement.style;
    const primary = this.validColor(brand.primary);
    if (primary) {
      style.setProperty('--color-primary', primary);
      style.setProperty('--color-primary-hover', `color-mix(in srgb, ${primary} 85%, black)`);
      // Mixed with the page surface, not white, so the tint stays dark in dark mode (.dark sets the strength)
      style.setProperty('--color-primary-light', `color-mix(in srgb, ${primary} var(--color-primary-light-mix, 10%), var(--color-surface-0))`);
      style.setProperty('--color-primary-contrast', this.contrastText(primary));
    }

    const accent = this.validColor(brand.accent);
    if (accent) {
      style.setProperty('--color-accent', accent);
      style.setProperty('--color-accent-hover', `color-mix(in srgb, ${accent} 85%, black)`);
    }
  }

  // Back to the platform brand
  reset(): void {
    const style = this.document.documentElement.style;
    BRAND_VARIABLES.forEach((name) => style.removeProperty(name));
  }

  private validColor(value: string | null | undefined): string | null {
    const color = value?.trim() ?? '';
    return HEX_COLOR.test(color) ? color : null;
  }

  // White or near-black text, whichever reads better on the colour (WCAG relative luminance)
  private contrastText(hex: string): string {
    const full =
      hex.length === 4
        ? hex
            .slice(1)
            .split('')
            .map((c) => c + c)
            .join('')
        : hex.slice(1);
    const [r, g, b] = [0, 2, 4].map((i) => {
      const channel = parseInt(full.slice(i, i + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const contrastWithWhite = 1.05 / (luminance + 0.05);
    return contrastWithWhite >= 4.5 ? '#ffffff' : '#0f172a';
  }
}
