import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LanguageService } from '@/services/shared/language.service';
import { StoreInfoService } from '@/services/store/store-info.service';

// The frame of the public storefront: brand name, language, page content.
@Component({
  selector: 'app-store-layout',
  imports: [RouterModule, TranslatePipe],
  templateUrl: './store-layout.component.html',
  styleUrl: './store-layout.component.scss',
})
export class StoreLayoutComponent {
  languageService = inject(LanguageService);
  storeInfoService = inject(StoreInfoService);
  languageEnum = LANGUAGE_ENUM;

  get brandName(): string {
    return this.storeInfoService.info.brand_name ?? '';
  }

  get isArabic(): boolean {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
  }

  changeLanguage(lang: string) {
    this.languageService.setLanguage(lang);
  }
}
