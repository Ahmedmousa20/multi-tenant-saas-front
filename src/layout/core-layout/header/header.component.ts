import { Component, inject } from '@angular/core';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LanguageService } from '@/services/shared/language.service';
import { SharedService } from '@/services/shared.service';
import { AuthService } from '@/services/auth/auth.service';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-header',
  imports: [TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  languageService = inject(LanguageService);
  sharedService = inject(SharedService);
  authService = inject(AuthService);
  languageEnum = LANGUAGE_ENUM;

  get isArabic(): boolean {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
  }

  getName(): string {
    return this.authService.getUser().value?.user_name ?? '';
  }

  changeLanguage(lang: string) {
    this.languageService.setLanguage(lang);
  }

  toggleSideMenu() {
    this.sharedService.toggleSideMenu();
  }
}
