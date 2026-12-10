import { inject, provideAppInitializer } from '@angular/core';
import { ConfigService } from '@/services/config.service';
import { UrlService } from '@/services/url.service';
import { LanguageService } from '@/services/shared/language.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { forkJoin, switchMap, tap } from 'rxjs';

// Before the first screen: load the configuration and the translation file,
// then ask the API which area this host serves (platform owner or a merchant store).
export default provideAppInitializer(() => {
  return ((configService, urlService, languageService, storeInfoService) => {
    return forkJoin([configService.load(), languageService.init()])
      .pipe(
        tap(() => urlService.setConfigService(configService)),
        tap(() => urlService.prepareUrls())
      )
      .pipe(switchMap(() => storeInfoService.load()));
  })(
    inject(ConfigService),
    inject(UrlService),
    inject(LanguageService),
    inject(StoreInfoService)
  );
});
