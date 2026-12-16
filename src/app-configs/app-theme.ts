import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// PrimeNG reads the same CSS variables as Tailwind and the SCSS (tokens in tailwind.css @theme),
// so a tenant's brand colours, set at runtime by TenantThemeService, reach every PrimeNG component.
const mix = (percent: number, base = 'var(--color-surface-0)') =>
  `color-mix(in srgb, var(--color-primary) ${percent}%, ${base})`;

export const AppTheme = definePreset(Aura, {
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
      focusBackground: 'var(--color-border-hover)',
      color: 'var(--color-primary)',
      focusColor: 'var(--color-primary)',
    },
    content: {
      background: 'var(--color-surface-0)',
      borderRadius: 'var(--radius-md)',
      hoverBackground: 'var(--color-surface-100)',
      borderColor: 'var(--color-surface-200)',
    },
    overlay: {
      select: { borderRadius: 'var(--radius-md)', shadow: 'var(--shadow-md)' },
      popover: { borderRadius: 'var(--radius-md)', shadow: 'var(--shadow-md)' },
      modal: { borderRadius: 'var(--radius-lg)', shadow: 'var(--shadow-lg)' },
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
