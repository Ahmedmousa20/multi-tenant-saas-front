import { AfterViewInit, Component, ElementRef, inject, input, NgZone, OnDestroy, output, signal, ViewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { LanguageService } from '@/services/shared/language.service';
import { loadTurnstile, TurnstileApi } from '@/utils/turnstile';

// The CAPTCHA of a storefront order form (Cloudflare Turnstile). Shown only when the store has a site key.
@Component({
  selector: 'app-store-captcha',
  imports: [TranslateModule],
  template: `
    <div class="captcha-box">
      <div #box></div>
      @if (showError()) {
        <small class="captcha-error" role="alert">{{ 'STORE.CAPTCHA_REQUIRED' | translate }}</small>
      }
    </div>
  `,
  styles: `
    .captcha-box { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; margin-top: 1rem; }
    .captcha-error { color: var(--color-danger, #dc2626); }
  `,
})
export class StoreCaptchaComponent implements AfterViewInit, OnDestroy {
  private ngZone = inject(NgZone);
  private languageService = inject(LanguageService);

  siteKey = input.required<string>();
  tokenChange = output<string | null>();
  readonly showError = signal(false);

  @ViewChild('box') box?: ElementRef<HTMLElement>;
  private turnstile: TurnstileApi | null = null;
  private widgetId: string | null = null;

  ngAfterViewInit(): void {
    loadTurnstile()
      .then((turnstile) => {
        if (!this.box) return;
        this.turnstile = turnstile;
        this.widgetId = turnstile.render(this.box.nativeElement, {
          sitekey: this.siteKey(),
          language: this.languageService.getCurrentLanguage(),
          callback: (token: string) =>
            this.ngZone.run(() => {
              this.showError.set(false);
              this.tokenChange.emit(token);
            }),
          'expired-callback': () => this.ngZone.run(() => this.tokenChange.emit(null)),
          'error-callback': () => this.ngZone.run(() => this.tokenChange.emit(null)),
        });
      })
      .catch(() => this.ngZone.run(() => this.showError.set(true)));
  }

  ngOnDestroy(): void {
    if (this.turnstile && this.widgetId) this.turnstile.remove(this.widgetId);
  }

  // An answer is good for one try only: after a failed order a new one is needed
  reset(): void {
    this.tokenChange.emit(null);
    if (this.turnstile && this.widgetId) this.turnstile.reset(this.widgetId);
  }

  markMissing(): void {
    this.showError.set(true);
  }
}
