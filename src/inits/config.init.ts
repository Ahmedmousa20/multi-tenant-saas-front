import { inject, provideAppInitializer } from '@angular/core';
import { ConfigService } from '@/services/config.service';
import { UrlService } from '@/services/url.service';
import { LanguageService } from '@/services/shared/language.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { TenantThemeService } from '@/services/shared/tenant-theme.service';
import { forkJoin, switchMap, tap } from 'rxjs';

// Before the first screen: load the configuration and the translation file,
// then ask the API which area this host serves (platform owner or a merchant store)
// and apply that store's brand colours, if it has any.
export default provideAppInitializer(() => {
  return ((configService, urlService, languageService, storeInfoService, tenantThemeService) => {
    return forkJoin([configService.load(), languageService.init()])
      .pipe(
        tap(() => urlService.setConfigService(configService)),
        tap(() => urlService.prepareUrls())
      )
      .pipe(
        switchMap(() => storeInfoService.load()),
        tap((info) =>
          tenantThemeService.apply({ primary: info.primary_color, accent: info.accent_color })
        )
      );
  })(
    inject(ConfigService),
    inject(UrlService),
    inject(LanguageService),
    inject(StoreInfoService),
    inject(TenantThemeService)
  );
});
