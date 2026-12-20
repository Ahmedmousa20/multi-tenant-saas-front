import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

// Title row of the merchant pages (the menu button is in the top bar): title, optional subtitle and back link, actions on the other side.
@Component({
  selector: 'app-page-header',
  imports: [TranslateModule, RouterLink],
  template: `
    @if (backLink(); as link) {
      <a class="mw-back" [routerLink]="link"><i class="pi pi-arrow-right rtl-only" aria-hidden="true"></i
        ><i class="pi pi-arrow-left ltr-only" aria-hidden="true"></i>{{ backLabel() | translate }}</a>
    }
    <header class="mw-header">
      <div>
        <div class="mw-title">
          <h1 dir="auto">{{ title() | translate }}</h1>
          <ng-content select="[titleExtra]"></ng-content>
        </div>
        @if (subtitle()) {
          <p class="mw-subtitle">{{ subtitle() | translate }}</p>
        }
      </div>
      <div class="mw-actions"><ng-content></ng-content></div>
    </header>
  `,
  styles: `
    :host { display: block; }
    :host-context([dir='ltr']) .rtl-only, :host-context([dir='rtl']) .ltr-only { display: none; }
  `,
})
export class PageHeaderComponent {
  // Translation key, or plain text (a product name)
  title = input.required<string>();
  subtitle = input<string>('');
  backLink = input<string | unknown[] | null>(null);
  backLabel = input<string>('COMMON.BACK');
}
