import { Component, inject, OnInit } from '@angular/core';
import { LanguageService } from '@/services/shared/language.service';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { CookieService } from '@/services/shared/cookie.service';
import { AuthService } from '@/services/auth/auth.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { PrimeNG } from 'primeng/config';

@Component({
  selector: 'app-base-app',
  imports: [],
  templateUrl: './base-app.component.html',
  styleUrl: './base-app.component.scss',
})
export class BaseAppComponent implements OnInit {
  private languageService = inject(LanguageService);
  private cookieService = inject(CookieService);
  private authService = inject(AuthService);
  private storeInfoService = inject(StoreInfoService);
  private router = inject(Router);
  private primeNGConfig = inject(PrimeNG);
  titleService = inject(Title);
  translate = inject(TranslateService);

  ngOnInit() {
    this.setLoggedInUser();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    this.updateTitle();
    this.setDatepickerLanguage(this.languageService.getCurrentLanguage());
    // update the title and the calendar texts when the language changes
    this.translate.onLangChange.subscribe((event) => {
      this.updateTitle();
      this.setDatepickerLanguage(event.lang);
    });
  }

  // A store shows its brand name, the owner area shows the product name
  updateTitle() {
    const brandName = this.storeInfoService.info.brand_name;
    this.titleService.setTitle(brandName || this.translate.instant('LOGO.APP_TITLE'));
  }

  setLoggedInUser() {
    const userDataCookie = this.cookieService.getCookie(COOKIE_ENUM.USER_DATA);
    userDataCookie && this.authService.setUser(userDataCookie);
  }

  setDatepickerLanguage(lang: string): void {
    if (lang === LANGUAGE_ENUM.ARABIC) {
      this.primeNGConfig.setTranslation({
        firstDayOfWeek: 6,
        dayNames: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
        dayNamesShort: ['أحد', 'اثن', 'ثلث', 'أرب', 'خمي', 'جمع', 'سبت'],
        dayNamesMin: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
        monthNames: [
          'يناير',
          'فبراير',
          'مارس',
          'أبريل',
          'مايو',
          'يونيو',
          'يوليو',
          'أغسطس',
          'سبتمبر',
          'أكتوبر',
          'نوفمبر',
          'ديسمبر',
        ],
        monthNamesShort: [
          'يناير',
          'فبراير',
          'مارس',
          'أبريل',
          'مايو',
          'يونيو',
          'يوليو',
          'أغسطس',
          'سبتمبر',
          'أكتوبر',
          'نوفمبر',
          'ديسمبر',
        ],
        today: 'اليوم',
        clear: 'مسح',
        am: 'ص',
        pm: 'م',
        emptyMessage: 'لا توجد نتائج',
        emptyFilterMessage: 'لا توجد نتائج',
      });
    } else {
      this.primeNGConfig.setTranslation({
        firstDayOfWeek: 0,
        dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        dayNamesMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
        monthNames: [
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December',
        ],
        monthNamesShort: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ],
        today: 'Today',
        clear: 'Clear',
        am: 'AM',
        pm: 'PM',
        emptyMessage: 'No results found',
        emptyFilterMessage: 'No results found',
      });
    }
  }
}
