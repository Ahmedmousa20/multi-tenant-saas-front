import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SharedService } from '@/services/shared.service';

// Title row of the merchant pages: menu button, title, optional subtitle and back link, actions on the other side.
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
          <button type="button" class="order-button icon-only" [attr.aria-label]="'COMMON.MENU' | translate"
            (click)="sharedService.toggleSideMenu()"><i class="pi pi-objects-column" aria-hidden="true"></i></button>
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
  sharedService = inject(SharedService);
  // Translation key, or plain text (a product name)
  title = input.required<string>();
  subtitle = input<string>('');
  backLink = input<string | unknown[] | null>(null);
  backLabel = input<string>('COMMON.BACK');
}
