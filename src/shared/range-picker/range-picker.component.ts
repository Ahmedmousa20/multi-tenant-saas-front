import { Component, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { LanguageService } from '@/services/shared/language.service';

export interface DateRange {
  from: string;
  to: string;
}

// yyyy-MM-dd in the browser's time zone
export function isoDay(date: Date): string {
  const pad = (value: number) => `${value}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function daysAgo(count: number): string {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return isoDay(date);
}

// The date button of the product statistics and profitability pages: shows the chosen day
// (or range) and opens a small panel with presets and from/to fields.
@Component({
  selector: 'app-range-picker',
  imports: [FormsModule, TranslateModule],
  template: `
    <button type="button" class="range-button" (click)="toggle()" [attr.aria-expanded]="open()">
      <i class="pi pi-calendar" aria-hidden="true"></i>
      <span>{{ label() }}</span>
    </button>
    @if (open()) {
      <div class="range-panel" role="dialog" [attr.aria-label]="'RANGE.TITLE' | translate">
        <div class="presets">
          @for (preset of presets; track preset.key) {
            <button type="button" (click)="applyPreset(preset.days)">{{ preset.key | translate }}</button>
          }
        </div>
        <label class="order-field">
          <span>{{ 'COMMON.FROM' | translate }}</span>
          <input type="date" [(ngModel)]="draftFrom" [max]="today" />
        </label>
        <label class="order-field">
          <span>{{ 'COMMON.TO' | translate }}</span>
          <input type="date" [(ngModel)]="draftTo" [max]="today" />
        </label>
        @if (draftInvalid) {
          <p class="error" role="alert">{{ 'COMMON.ORDER_REPORT_INVALID_RANGE' | translate }}</p>
        }
        <button type="button" class="order-button primary apply" [disabled]="draftInvalid" (click)="apply()">
          {{ 'RANGE.APPLY' | translate }}
        </button>
      </div>
    }
  `,
  styles: `
    :host { position: relative; display: inline-block; }
    .range-button {
      display: inline-flex; align-items: center; gap: 0.5rem;
      min-height: var(--control-height, 2.5rem); padding: 0.5rem 1rem;
      border: 1px solid var(--order-line); border-radius: var(--radius-lg, 0.75rem);
      background: var(--order-surface); color: var(--order-text); cursor: pointer; font: inherit; white-space: nowrap;
      &:hover { border-color: var(--order-accent); }
      i { color: var(--order-muted); }
    }
    .range-panel {
      position: absolute; z-index: 30; inset-block-start: calc(100% + 0.5rem); inset-inline-end: 0;
      display: grid; gap: 0.75rem; width: 17rem; padding: 1rem;
      border: 1px solid var(--order-line); border-radius: var(--radius-lg, 0.75rem);
      background: var(--order-surface); box-shadow: var(--shadow-lg);
    }
    .presets { display: flex; flex-wrap: wrap; gap: 0.375rem;
      button { border: 1px solid var(--order-line); border-radius: 999px; background: var(--order-soft); padding: 0.25rem 0.75rem; cursor: pointer; font: inherit; font-size: 0.85rem;
        &:hover { border-color: var(--order-accent); color: var(--order-accent); } } }
    .order-field { display: grid; gap: 0.25rem; }
    .error { margin: 0; color: var(--order-danger); font-size: 0.85rem; }
    .apply { justify-content: center; }
  `,
})
export class RangePickerComponent {
  private host = inject(ElementRef<HTMLElement>);
  private lang = inject(LanguageService);

  from = input.required<string>();
  to = input.required<string>();
  changed = output<DateRange>();

  readonly today = isoDay(new Date());
  readonly presets = [
    { key: 'RANGE.TODAY', days: 0 },
    { key: 'RANGE.LAST_7', days: 6 },
    { key: 'RANGE.LAST_30', days: 29 },
    { key: 'RANGE.LAST_90', days: 89 },
  ];
  open = signal(false);
  draftFrom = '';
  draftTo = '';

  get draftInvalid(): boolean {
    return !this.draftFrom || !this.draftTo || this.draftFrom > this.draftTo;
  }

  label(): string {
    const format = (value: string) =>
      new Intl.DateTimeFormat(this.lang.getCurrentLanguage() === 'ar' ? 'ar-EG' : 'en-GB', {
        day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn',
      }).format(new Date(value + 'T12:00:00'));
    return this.from() === this.to() ? format(this.from()) : `${format(this.from())} – ${format(this.to())}`;
  }

  toggle(): void {
    this.draftFrom = this.from();
    this.draftTo = this.to();
    this.open.update((value) => !value);
  }

  applyPreset(days: number): void {
    this.draftFrom = daysAgo(days);
    this.draftTo = this.today;
    this.apply();
  }

  apply(): void {
    if (this.draftInvalid) return;
    this.open.set(false);
    this.changed.emit({ from: this.draftFrom, to: this.draftTo });
  }

  @HostListener('document:click', ['$event'])
  closeOutside(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  close(): void {
    this.open.set(false);
  }
}
