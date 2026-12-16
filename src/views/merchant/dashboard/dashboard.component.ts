import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, EMPTY, finalize, Subject, switchMap, takeUntil, tap } from 'rxjs';
import { OrderService } from '@/services/merchant/order.service';
import { ProductService } from '@/services/merchant/product.service';
import { Product } from '@/models/merchant/product/product';
import { DailyCount, OrderOverview } from '@/models/merchant/insights/merchant-insights';
import { ORDER_STATUS, getOrderStatusLabelKey } from '@/constants/order-status';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';

interface StatusCard {
  key: string;
  label: string;
  icon: string;
  tone: string;
}

interface ChartPoint {
  x: number;
  y: number;
  day: DailyCount;
}

// yyyy-MM-dd in the browser's time zone
export function toIsoDate(date: Date): string {
  const pad = (value: number) => `${value}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const CHART_DAYS = 30;

@Component({
  selector: 'app-dashboard',
  imports: [RouterModule, TranslateModule, FormsModule, DatePipe, DecimalPipe, PageHeaderComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private orderService = inject(OrderService);
  private productService = inject(ProductService);
  private destroy$ = new Subject<void>();
  private reload$ = new Subject<void>();

  readonly cards: StatusCard[] = [
    { key: 'all', label: 'DASHBOARD.ALL_ORDERS', icon: 'pi-shopping-bag', tone: 'accent' },
    { key: ORDER_STATUS.NEW, label: getOrderStatusLabelKey(ORDER_STATUS.NEW), icon: 'pi-inbox', tone: 'info' },
    { key: ORDER_STATUS.UNREACHABLE, label: getOrderStatusLabelKey(ORDER_STATUS.UNREACHABLE), icon: 'pi-phone', tone: 'warn' },
    { key: ORDER_STATUS.DEFERRED, label: getOrderStatusLabelKey(ORDER_STATUS.DEFERRED), icon: 'pi-clock', tone: 'muted' },
    { key: ORDER_STATUS.CONFIRMED, label: getOrderStatusLabelKey(ORDER_STATUS.CONFIRMED), icon: 'pi-check-circle', tone: 'success' },
    { key: ORDER_STATUS.CANCELLED, label: getOrderStatusLabelKey(ORDER_STATUS.CANCELLED), icon: 'pi-times-circle', tone: 'danger' },
  ];

  readonly today = toIsoDate(new Date());
  date = this.today;
  productId: number | null = null;
  products: Product[] = [];
  overview: OrderOverview | null = null;
  loading = false;
  loadFailed = false;
  showTable = false;
  hovered: ChartPoint | null = null;

  // Chart geometry (SVG user units)
  readonly width = 720;
  readonly height = 240;
  readonly pad = { top: 16, right: 16, bottom: 28, left: 36 };
  points: ChartPoint[] = [];
  yTicks: number[] = [];
  xLabels: ChartPoint[] = [];
  linePath = '';
  areaPath = '';

  ngOnInit(): void {
    this.reload$
      .pipe(
        tap(() => {
          this.loading = true;
          this.loadFailed = false;
        }),
        switchMap(() => {
          const chartTo = new Date();
          const chartFrom = new Date();
          chartFrom.setDate(chartFrom.getDate() - (CHART_DAYS - 1));
          return this.orderService
            .getOverview({
              date_from: this.date,
              date_to: this.date,
              chart_from: toIsoDate(chartFrom),
              chart_to: toIsoDate(chartTo),
              product_id: this.productId,
            })
            .pipe(
              catchError(() => {
                this.loadFailed = true;
                return EMPTY;
              }),
              finalize(() => (this.loading = false)),
            );
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((overview) => {
        this.overview = overview;
        this.buildChart(overview.daily);
      });
    this.load();
    this.productService
      .load()
      .pipe(takeUntil(this.destroy$))
      .subscribe({ next: (products) => (this.products = products), error: () => (this.products = []) });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.reload$.next();
  }

  resetDate(): void {
    this.date = this.today;
    this.load();
  }

  count(key: string): number | null {
    if (!this.overview) return null;
    if (key === 'all') return this.overview.total;
    return this.overview.status_counts[key] ?? 0;
  }

  cardParams(key: string): Record<string, string | number> {
    const params: Record<string, string | number> = { tab: key, date_from: this.date, date_to: this.date };
    if (this.productId) params['product_id'] = this.productId;
    return params;
  }

  private buildChart(days: DailyCount[]): void {
    const innerW = this.width - this.pad.left - this.pad.right;
    const innerH = this.height - this.pad.top - this.pad.bottom;
    const max = Math.max(...days.map((d) => d.count), 0);
    const step = niceStep(max);
    const top = Math.max(step, Math.ceil(max / step) * step);
    this.yTicks = [];
    for (let value = 0; value <= top; value += step) this.yTicks.push(value);

    const span = Math.max(1, days.length - 1);
    this.points = days.map((day, index) => ({
      x: this.pad.left + (index / span) * innerW,
      y: this.pad.top + innerH - (day.count / top) * innerH,
      day,
    }));
    this.linePath = this.points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const base = this.pad.top + innerH;
    this.areaPath = this.points.length
      ? `${this.linePath} L${this.points[this.points.length - 1].x.toFixed(1)},${base} L${this.points[0].x.toFixed(1)},${base} Z`
      : '';
    const every = Math.max(1, Math.ceil(this.points.length / 6));
    this.xLabels = this.points.filter((_, i) => i % every === 0 || i === this.points.length - 1);
  }

  yFor(value: number): number {
    const innerH = this.height - this.pad.top - this.pad.bottom;
    const top = this.yTicks[this.yTicks.length - 1] || 1;
    return this.pad.top + innerH - (value / top) * innerH;
  }

  hoverAt(event: MouseEvent, svg: Element): void {
    if (!this.points.length) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * this.width;
    let nearest = this.points[0];
    for (const point of this.points) if (Math.abs(point.x - x) < Math.abs(nearest.x - x)) nearest = point;
    this.hovered = nearest;
  }

  tooltipLeft(point: ChartPoint): string {
    return `${(point.x / this.width) * 100}%`;
  }

  tooltipTop(point: ChartPoint): string {
    return `${(point.y / this.height) * 100}%`;
  }
}

function niceStep(max: number): number {
  if (max <= 4) return 1;
  const raw = max / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = raw / magnitude;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * magnitude;
}
