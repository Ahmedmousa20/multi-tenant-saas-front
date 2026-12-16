import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, Subject, takeUntil } from 'rxjs';
import { ProductService } from '@/services/merchant/product.service';
import { ProductAnalytics, ProductPackageStat } from '@/models/merchant/insights/merchant-insights';
import { SharedService } from '@/services/shared.service';
import { DateRange, isoDay, RangePickerComponent } from '@/shared/range-picker/range-picker.component';

@Component({
  selector: 'app-product-analytics',
  imports: [RouterModule, TranslateModule, DecimalPipe, RangePickerComponent],
  templateUrl: './product-analytics.component.html',
  styleUrls: ['../product-insights.scss', './product-analytics.component.scss'],
})
export class ProductAnalyticsComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private service = inject(ProductService);
  sharedService = inject(SharedService);
  private destroy$ = new Subject<void>();

  id = 0;
  productName = '';
  // Default: today, like the original
  range: DateRange = { from: isoDay(new Date()), to: isoDay(new Date()) };
  analytics: ProductAnalytics | null = null;
  loading = false;
  loadFailed = false;
  chartMax = 1;
  gridLines = [0, 1, 2, 3];
  topQuantity: number | null = null;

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
      .getAnalytics(this.id, this.range.from, this.range.to)
      .pipe(finalize(() => (this.loading = false)), takeUntil(this.destroy$))
      .subscribe({
        next: (analytics) => {
          this.analytics = analytics;
          this.chartMax = Math.max(1, ...analytics.packages.map((p) => p.total_orders));
          const top = [...analytics.packages].sort((a, b) => b.total_orders - a.total_orders)[0];
          this.topQuantity = top && top.total_orders > 0 ? top.quantity : null;
        },
        error: () => (this.loadFailed = true),
      });
  }

  barHeight(value: number): number {
    return (value / this.chartMax) * 100;
  }

  trackPackage(_: number, pkg: ProductPackageStat): number {
    return pkg.quantity;
  }
}
