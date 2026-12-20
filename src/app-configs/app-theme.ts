import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// Aura writes most of its colours as light-dark(<light>, <dark>), which the browser resolves from
// color-scheme. Dark mode sets color-scheme: dark on <html> (for native controls and scrollbars), so
// those colours took their dark branch on top of app tokens that are already dark: a light dropdown
// panel with light text. The app's tokens flip by themselves under .dark, so the light branch is
// always the right one and is the only one kept.
const lightBranch = (value: string): string => {
  const open = 'light-dark(';
  let result = '';
  let from = 0;
  for (;;) {
    const start = value.indexOf(open, from);
    if (start < 0) return result + value.slice(from);
    let depth = 0;
    let comma = -1;
    let end = start + open.length - 1;
    for (; end < value.length; end++) {
      const char = value[end];
      if (char === '(') depth++;
      else if (char === ')' && --depth === 0) break;
      else if (char === ',' && depth === 1 && comma < 0) comma = end;
    }
    if (comma < 0 || end >= value.length) return result + value.slice(from);
    result += value.slice(from, start) + value.slice(start + open.length, comma).trim();
    from = end + 1;
  }
};

const keepLightBranch = <T>(node: T): T => {
  if (typeof node === 'string') return lightBranch(node) as T;
  if (Array.isArray(node)) return node.map(keepLightBranch) as T;
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, keepLightBranch(value)])) as T;
  }
  return node;
};

// PrimeNG reads the same CSS variables as Tailwind and the SCSS (tokens in tailwind.css @theme),
// so a tenant's brand colours, set at runtime by TenantThemeService, reach every PrimeNG component.
const mix = (percent: number, base = 'var(--color-surface-0)') =>
  `color-mix(in srgb, var(--color-primary) ${percent}%, ${base})`;

export const AppTheme = definePreset(keepLightBranch(Aura), {
  semantic: {
    primary: {
      50: 'var(--color-primary-light)',
      100: mix(16),
      200: mix(32),
      300: mix(48),
      400: mix(72),
      500: 'var(--color-primary)',
      600: 'var(--color-primary-hover)',
      700: mix(80, 'black'),
      800: mix(65, 'black'),
      900: mix(50, 'black'),
      950: mix(35, 'black'),
      color: 'var(--color-primary)',
      contrastColor: 'var(--color-primary-contrast)',
      hoverColor: 'var(--color-primary-hover)',
      activeColor: 'var(--color-primary-hover)',
    },
    surface: {
      0: 'var(--color-surface-0)',
      50: 'var(--color-surface-50)',
      100: 'var(--color-surface-100)',
      200: 'var(--color-surface-200)',
      300: 'var(--color-surface-300)',
      400: 'var(--color-surface-400)',
      500: 'var(--color-surface-500)',
      600: 'var(--color-surface-600)',
      700: 'var(--color-surface-700)',
      800: 'var(--color-surface-800)',
      900: 'var(--color-surface-900)',
      950: 'var(--color-surface-900)',
    },
    text: {
      color: 'var(--color-surface-700)',
      hoverColor: 'var(--color-surface-900)',
      mutedColor: 'var(--color-surface-500)',
      hoverMutedColor: 'var(--color-surface-600)',
    },
    focusRing: {
      width: '2px',
      style: 'solid',
      color: 'var(--color-focus-ring)',
      offset: '2px',
    },
    highlight: {
      background: 'var(--color-selected)',
      focusBackground: 'var(--color-selected-hover)',
      color: 'var(--color-primary-text)',
      focusColor: 'var(--color-primary-text)',
    },
    content: {
      background: 'var(--color-surface-0)',
      borderRadius: 'var(--radius-md)',
      hoverBackground: 'var(--color-surface-100)',
      borderColor: 'var(--color-surface-200)',
      color: 'var(--color-surface-700)',
      hoverColor: 'var(--color-surface-900)',
    },
    // Every floating panel: select / multiselect / autocomplete / datepicker panels, popovers, menus
    overlay: {
      select: {
        borderRadius: 'var(--radius-md)',
        shadow: 'var(--shadow-overlay)',
        background: 'var(--color-surface-0)',
        borderColor: 'var(--color-surface-200)',
        color: 'var(--color-surface-700)',
      },
      popover: {
        borderRadius: 'var(--radius-md)',
        shadow: 'var(--shadow-overlay)',
        background: 'var(--color-surface-0)',
        borderColor: 'var(--color-surface-200)',
        color: 'var(--color-surface-700)',
      },
      modal: { borderRadius: 'var(--radius-lg)', shadow: 'var(--shadow-lg)' },
      navigation: { shadow: 'var(--shadow-overlay)' },
    },
    // The options inside select / multiselect / autocomplete / listbox panels
    list: {
      padding: '0.375rem',
      gap: '2px',
      header: { padding: '0.5rem 0.75rem 0.25rem' },
      option: {
        padding: '0.5rem 0.75rem',
        borderRadius: 'var(--radius-sm)',
        focusBackground: 'var(--color-surface-100)',
        selectedBackground: 'var(--color-selected)',
        selectedFocusBackground: 'var(--color-selected-hover)',
        color: 'var(--color-surface-700)',
        focusColor: 'var(--color-surface-900)',
        selectedColor: 'var(--color-primary-text)',
        selectedFocusColor: 'var(--color-primary-text)',
        selectedFontWeight: '600',
        icon: { color: 'var(--color-surface-400)', focusColor: 'var(--color-surface-500)' },
      },
      optionGroup: {
        padding: '0.625rem 0.75rem 0.25rem',
        fontWeight: '700',
        fontSize: '0.75rem',
        background: 'transparent',
        color: 'var(--color-surface-500)',
      },
    },
    // The items of popup menus (user menu, row actions)
    navigation: {
      list: { padding: '0.375rem', gap: '2px' },
      item: {
        padding: '0.5rem 0.75rem',
        borderRadius: 'var(--radius-sm)',
        gap: '0.625rem',
        focusBackground: 'var(--color-surface-100)',
        activeBackground: 'var(--color-selected)',
        color: 'var(--color-surface-700)',
        focusColor: 'var(--color-surface-900)',
        activeColor: 'var(--color-primary-text)',
        icon: {
          color: 'var(--color-surface-400)',
          focusColor: 'var(--color-surface-600)',
          activeColor: 'var(--color-primary-text)',
        },
      },
      submenuLabel: {
        padding: '0.625rem 0.75rem 0.25rem',
        fontWeight: '700',
        fontSize: '0.75rem',
        color: 'var(--color-surface-500)',
      },
      submenuIcon: {
        color: 'var(--color-surface-400)',
        focusColor: 'var(--color-surface-600)',
        activeColor: 'var(--color-primary-text)',
      },
    },
    mask: {
      background: 'var(--overlay-backdrop)',
    },
    formField: {
      paddingX: '0.75rem',
      paddingY: '0.5rem',
      borderRadius: 'var(--radius-sm)',
      background: 'var(--color-surface-0)',
      filledBackground: 'var(--color-surface-50)',
      filledHoverBackground: 'var(--color-surface-50)',
      filledFocusBackground: 'var(--color-surface-50)',
      disabledBackground: 'var(--color-surface-100)',
      color: 'var(--color-surface-900)',
      placeholderColor: 'var(--color-surface-400)',
      disabledColor: 'var(--color-surface-300)',
      iconColor: 'var(--color-surface-400)',
      borderColor: 'var(--color-border-input)',
      hoverBorderColor: 'var(--color-border-hover)',
      focusBorderColor: 'var(--color-primary)',
      invalidBorderColor: 'var(--color-danger)',
      invalidPlaceholderColor: 'var(--color-danger-text)',
      floatLabelColor: 'var(--color-surface-500)',
      floatLabelFocusColor: 'var(--color-primary-text)',
      floatLabelActiveColor: 'var(--color-surface-500)',
      focusRing: {
        width: '{focus.ring.width}',
        style: '{focus.ring.style}',
        color: '{focus.ring.color}',
        offset: '0',
      },
    },
  },
  components: {
    datatable: {
      headerCell: {
        background: 'var(--color-surface-100)',
        color: 'var(--color-surface-600)',
        padding: '0.75rem 1rem',
        sm: { padding: '0.5rem 0.75rem' },
      },
      bodyCell: {
        padding: '0.75rem 1rem',
        sm: { padding: '0.5rem 0.75rem' },
      },
      row: {
        hoverBackground: 'var(--color-surface-50)',
        stripedBackground: 'var(--color-surface-50)',
      },
    },
    tag: {
      root: { fontSize: '0.75rem', fontWeight: '500', padding: '0.125rem 0.5rem' },
      primary: { background: 'var(--color-primary-light)', color: 'var(--color-primary)' },
      success: { background: 'var(--color-success-light)', color: 'var(--color-success-text)' },
      info: { background: 'var(--color-info-light)', color: 'var(--color-info-text)' },
      warn: { background: 'var(--color-warning-light)', color: 'var(--color-warning-text)' },
      danger: { background: 'var(--color-danger-light)', color: 'var(--color-danger-text)' },
    },
    toast: {
      info: {
        background: 'var(--color-info-light)',
        borderColor: 'var(--color-info-border)',
        color: 'var(--color-info-text)',
        detailColor: 'var(--color-surface-700)',
      },
      success: {
        background: 'var(--color-success-light)',
        borderColor: 'var(--color-success-border)',
        color: 'var(--color-success-text)',
        detailColor: 'var(--color-surface-700)',
      },
      warn: {
        background: 'var(--color-warning-light)',
        borderColor: 'var(--color-warning-border)',
        color: 'var(--color-warning-text)',
        detailColor: 'var(--color-surface-700)',
      },
      error: {
        background: 'var(--color-danger-light)',
        borderColor: 'var(--color-danger-border)',
        color: 'var(--color-danger-text)',
        detailColor: 'var(--color-surface-700)',
      },
    },
    dialog: {
      header: { padding: '1rem 1.5rem' },
      title: { fontSize: '1.125rem', fontWeight: '600' },
      content: { padding: '1rem 1.5rem' },
      footer: { padding: '0.75rem 1.5rem', gap: '0.75rem' },
    },
    card: {
      root: { borderRadius: 'var(--radius-lg)', shadow: 'var(--shadow-sm)' },
      body: { padding: '1.25rem' },
    },
  },
});
