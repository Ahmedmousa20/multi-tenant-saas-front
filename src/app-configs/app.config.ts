import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from '@/routes/app.routes';
import { GeneralInterceptor } from '@/model-interceptors/general-interceptor';
import configInit from '../inits/config.init';
import { HttpClient, provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { loadingInterceptor } from '@/http-interceptors/loading.interceptor';
import { SpinnerService } from '@/services/shared/spinner.service';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { HttpLoaderFactory } from '@/configs/translate-loader';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { provideInterceptors } from 'cast-response';
import { AuthInterceptor } from '@/http-interceptors/auth.interceptor';
import { MessageService } from 'primeng/api';
import { AppTheme } from '@/configs/app-theme';

export const appConfig: ApplicationConfig = {
  providers: [
    configInit,
    SpinnerService,

    provideHttpClient(
      withFetch(),
      withInterceptors([loadingInterceptor, AuthInterceptor]) // Functional interceptor
    ),
    provideRouter(routes),
    MessageService,
    provideInterceptors([GeneralInterceptor]),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: AppTheme,
        options: {
          // Dark mode is on while <html> has this class (set in index.html)
          darkModeSelector: '.app-dark',
          cssLayer: {
            name: 'primeng',
            order: 'theme, base, primeng, components, utilities',
          },
        },
      },
    }),
    importProvidersFrom(
      TranslateModule.forRoot({
        defaultLanguage: LANGUAGE_ENUM.ARABIC,
        loader: {
          provide: TranslateLoader,
          useFactory: HttpLoaderFactory,
          deps: [HttpClient],
        },
      })
    ),
  ],
};
