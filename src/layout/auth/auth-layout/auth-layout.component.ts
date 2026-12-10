import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LanguageService } from '@/services/shared/language.service';

@Component({
  selector: 'app-auth',
  imports: [RouterOutlet],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {
  languageService = inject(LanguageService);
  languageEnum = LANGUAGE_ENUM;

  get isArabic(): boolean {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
  }

  changeLanguage(lang: string) {
    this.languageService.setLanguage(lang);
  }
}
