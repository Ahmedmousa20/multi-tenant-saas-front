import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// A neutral theme (no brand color): the PrimeNG components use dark gray as the primary color
export const AppTheme = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{zinc.50}',
      100: '{zinc.100}',
      200: '{zinc.200}',
      300: '{zinc.300}',
      400: '{zinc.400}',
      500: '{zinc.500}',
      600: '{zinc.600}',
      700: '{zinc.700}',
      800: '{zinc.800}',
      900: '{zinc.900}',
      950: '{zinc.950}',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{zinc.900}',
          contrastColor: '#ffffff',
          hoverColor: '{zinc.800}',
          activeColor: '{zinc.700}',
        },
        highlight: {
          background: '{zinc.900}',
          focusBackground: '{zinc.700}',
          color: '#ffffff',
          focusColor: '#ffffff',
        },
      },
      // Matches --bg-primary / --bg-primary-hover of .app-dark in styles.scss
      dark: {
        primary: {
          color: '{zinc.600}',
          contrastColor: '#ffffff',
          hoverColor: '{zinc.500}',
          activeColor: '{zinc.400}',
        },
        highlight: {
          background: '{zinc.700}',
          focusBackground: '{zinc.600}',
          color: '#ffffff',
          focusColor: '#ffffff',
        },
      },
    },
  },
});
