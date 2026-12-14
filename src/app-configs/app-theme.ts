import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

export const AppTheme = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{blue.50}',
      100: '{blue.100}',
      200: '{blue.200}',
      300: '{blue.300}',
      400: '{blue.400}',
      500: '{blue.500}',
      600: '{blue.600}',
      700: '{blue.700}',
      800: '{blue.800}',
      900: '{blue.900}',
      950: '{blue.950}',
      color: 'var(--bg-primary)',
      contrastColor: 'var(--color-white)',
      hoverColor: 'var(--bg-primary-hover)',
      activeColor: 'var(--bg-primary-hover)',
    },
    text: {
      color: 'var(--color-onyx)',
      hoverColor: 'var(--color-onyx)',
      mutedColor: 'var(--color-smoke)',
      hoverMutedColor: 'var(--color-slate)',
    },
    focusRing: {
      width: '2px',
      color: 'var(--focus-color)',
    },
    highlight: {
      background: 'var(--bg-primary-soft)',
      focusBackground: 'var(--bg-primary-soft-hover)',
      color: 'var(--bg-primary)',
      focusColor: 'var(--bg-primary)',
    },
    content: {
      background: 'var(--bg-white)',
      borderRadius: 'var(--control-radius)',
      hoverBackground: 'var(--bg-gray-soft)',
      borderColor: 'var(--border-silver)',
    },
    formField: {
      borderRadius: 'var(--control-radius)',
      background: 'var(--bg-white)',
      filledBackground: 'var(--bg-gray-light)',
      disabledBackground: 'var(--bg-gray-light)',
      color: 'var(--color-onyx)',
      placeholderColor: 'var(--color-smoke)',
      disabledColor: 'var(--color-smoke)',
      iconColor: 'var(--color-smoke)',
      borderColor: 'var(--border-smoke)',
      hoverBorderColor: 'var(--border-storm)',
      invalidBorderColor: 'var(--color-crimson)',
      focusRing: {
        width: '{focus.ring.width}',
        style: '{focus.ring.style}',
        color: '{focus.ring.color}',
        offset: '{focus.ring.offset}',
      },
    },
  },
  components: {
    datatable: {
      headerCell: { background: 'var(--bg-table-header)' },
      row: { hoverBackground: 'var(--bg-row-hover)' },
    },
    tag: {
      success: { background: 'var(--bg-success-soft)', color: 'var(--color-success)' },
      danger: { background: 'var(--bg-crimson-soft)', color: 'var(--color-crimson)' },
    },
    toast: {
      info: { background: 'var(--bg-primary-soft)', color: 'var(--color-info)' },
      success: { background: 'var(--bg-success-soft)', color: 'var(--color-success)' },
      warn: { background: 'var(--bg-warning-soft)', color: 'var(--color-warning)' },
      error: { background: 'var(--bg-crimson-soft)', color: 'var(--color-crimson)' },
    },
  },
});
