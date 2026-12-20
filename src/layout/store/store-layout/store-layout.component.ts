import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LanguageService } from '@/services/shared/language.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { CartService } from '@/services/store/cart.service';
import { CartDrawerComponent } from '../../../views/store/shared/cart-drawer/cart-drawer.component';
import { CategoryNavComponent } from '../../../views/store/shared/category-nav/category-nav.component';

// The frame of the public storefront: brand mark and name, language, page content, footer.
@Component({
  selector: 'app-store-layout',
  imports: [RouterModule, TranslatePipe, CartDrawerComponent, CategoryNavComponent],
  templateUrl: './store-layout.component.html',
  styleUrl: './store-layout.component.scss',
})
export class StoreLayoutComponent {
  languageService = inject(LanguageService);
  storeInfoService = inject(StoreInfoService);
  cart = inject(CartService);
  languageEnum = LANGUAGE_ENUM;
  year = new Date().getFullYear();

  get brandName(): string {
    return this.storeInfoService.info.brand_name ?? '';
  }

  // The first letter of the brand, shown as its mark (no logo upload yet)
  get brandInitial(): string {
    return Array.from(this.brandName.trim())[0]?.toUpperCase() ?? '';
  }

  get isArabic(): boolean {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
  }

  changeLanguage(lang: string) {
    this.languageService.setLanguage(lang);
  }
}
