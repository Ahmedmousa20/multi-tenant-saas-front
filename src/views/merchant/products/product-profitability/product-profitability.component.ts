import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { finalize, Subject, takeUntil } from 'rxjs';
import { ProductService } from '@/services/merchant/product.service';
import { ProductProfitability, ProductProfitabilityDay } from '@/models/merchant/insights/merchant-insights';
import { SharedService } from '@/services/shared.service';
import { LanguageService } from '@/services/shared/language.service';
import { DateRange, isoDay, RangePickerComponent } from '@/shared/range-picker/range-picker.component';
import { ORDER_BACKDROP_CLASS, ORDER_PANEL_CLASS } from '../../orders/order-ui';
import { ExpenseDialogComponent } from './expense-dialog/expense-dialog.component';

@Component({
  selector: 'app-product-profitability',
  imports: [RouterModule, TranslateModule, DecimalPipe, RangePickerComponent],
  templateUrl: './product-profitability.component.html',
  styleUrls: ['../product-insights.scss', './product-profitability.component.scss'],
})
export class ProductProfitabilityComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private service = inject(ProductService);
  private matDialog = inject(MatDialog);
  private langService = inject(LanguageService);
  private translate = inject(TranslateService);
  sharedService = inject(SharedService);
  private destroy$ = new Subject<void>();

  id = 0;
  productName = '';
  // Default: today, like the original
  range: DateRange = { from: isoDay(new Date()), to: isoDay(new Date()) };
  data: ProductProfitability | null = null;
  loading = false;
  loadFailed = false;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.service
      .getProduct(this.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({ next: (product) => (this.productName = product.name), error: () => undefined });
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setRange(range: DateRange): void {
    this.range = range;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service
      .getProfitability(this.id, this.range.from, this.range.to)
      .pipe(finalize(() => (this.loading = false)), takeUntil(this.destroy$))
      .subscribe({ next: (data) => (this.data = data), error: () => (this.loadFailed = true) });
  }

  // "Tuesday 15 December 2026" in the page language
  dayLabel(date: string): string {
    return new Intl.DateTimeFormat(this.langService.getCurrentLanguage() === 'ar' ? 'ar-EG' : 'en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn',
    }).format(new Date(date + 'T12:00:00'));
  }

  scrollToTable(event: Event): void {
    event.preventDefault();
    document.getElementById('dailyPerformance')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  enterExpenses(day: ProductProfitabilityDay): void {
    this.matDialog
      .open(ExpenseDialogComponent, {
        width: '100%',
        maxWidth: '480px',
        direction: this.langService.getDirection(),
        panelClass: ORDER_PANEL_CLASS,
        backdropClass: ORDER_BACKDROP_CLASS,
        ariaLabel: this.translate.instant('PRODUCTS.ENTER_EXPENSES'),
        data: { productId: this.id, day, dayLabel: this.dayLabel(day.date) },
      })
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe((saved) => saved && this.load());
  }
}
