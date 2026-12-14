import { inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import type { Translation } from 'primeng/api';
import { PrimeNG } from 'primeng/config';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LAYOUT_DIRECTION_ENUM } from '@/enums/layout-direction-enum';
import { TranslateService } from '@ngx-translate/core';
import { LOCALSTORAGE_ENUM } from '@/enums/local-storage-enum';
import { LocalStorageService } from '@/services/shared/local-storage.service';
import { FactoryService } from '@/services/factory-service';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  translateService = inject(TranslateService);
  localStorageService = inject(LocalStorageService);
  private document = inject(DOCUMENT);
  private primeNG = inject(PrimeNG);
  // Arabic is the default language
  private _currentLanguage: string = LANGUAGE_ENUM.ARABIC.toString();
  languageChanged$: BehaviorSubject<string> = new BehaviorSubject(this._currentLanguage);

  constructor() {
    FactoryService.registerService('LanguageService', this);
  }

  // Called once before the application starts: the translation file is loaded before the first screen is drawn
  init(): Observable<unknown> {
    const languages = [LANGUAGE_ENUM.ARABIC, LANGUAGE_ENUM.ENGLISH];
    this.translateService.addLangs(languages);
    this.translateService.setDefaultLang(LANGUAGE_ENUM.ARABIC);

    const storedLanguage = this.localStorageService.get(LOCALSTORAGE_ENUM.LANGUAGE);
    const langToUse = languages.includes(storedLanguage) ? storedLanguage : LANGUAGE_ENUM.ARABIC;

    return this.applyLanguage(langToUse);
  }

  getCurrentLanguage(): string {
    return this._currentLanguage;
  }

  getDirection(): LAYOUT_DIRECTION_ENUM {
    return this._currentLanguage == LANGUAGE_ENUM.ARABIC
      ? LAYOUT_DIRECTION_ENUM.RTL
      : LAYOUT_DIRECTION_ENUM.LTR;
  }

  setLanguage(lang: string) {
    this.applyLanguage(lang).subscribe();
  }

  private applyLanguage(lang: string): Observable<unknown> {
    this._currentLanguage = lang;
    this.localStorageService.set(LOCALSTORAGE_ENUM.LANGUAGE, lang);

    this.document.documentElement.dir = this.getDirection(); // sets <html dir="rtl|ltr">
    this.document.documentElement.lang = lang; // sets <html lang="ar|en">

    this.languageChanged$.next(this._currentLanguage);
    return this.translateService.use(lang).pipe(
      tap(() => {
        const locale: Translation = this.translateService.instant('PRIMENG');
        this.primeNG.setTranslation({
          ...locale,
          aria: { ...this.primeNG.translation.aria, ...locale.aria },
        });
      })
    );
  }
}
