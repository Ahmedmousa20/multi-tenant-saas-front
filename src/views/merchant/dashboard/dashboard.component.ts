import { AfterViewInit, Component, ElementRef, inject, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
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
import { LanguageService } from '@/services/shared/language.service';
import { LANGUAGE_ENUM } from '@/enums/language-enum';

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
  imports: [RouterModule, TranslateModule, FormsModule, DecimalPipe, PageHeaderComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private orderService = inject(OrderService);
  private productService = inject(ProductService);
  private languageService = inject(LanguageService);
  private zone = inject(NgZone);
  private resizeObserver?: ResizeObserver;
  @ViewChild('chartBox') chartBox?: ElementRef<HTMLElement>;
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
  hovered: ChartPoint | null = null;

  // Chart geometry in CSS pixels: the width follows the card, so text is never stretched
  width = 720;
  readonly height = 250;
  readonly pad = { top: 12, right: 12, bottom: 36, left: 56 };
  points: ChartPoint[] = [];
  yTicks: number[] = [];
  xLabels: ChartPoint[] = [];
  linePath = '';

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
        this.hovered = null;
        this.buildChart(overview.daily);
      });
    this.load();
    this.productService
      .load()
      .pipe(takeUntil(this.destroy$))
      .subscribe({ next: (products) => (this.products = products), error: () => (this.products = []) });
  }

  ngAfterViewInit(): void {
    const box = this.chartBox?.nativeElement;
    if (!box || typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0 && next !== this.width) {
        this.zone.run(() => {
          this.width = next;
          this.hovered = null;
          if (this.overview) this.buildChart(this.overview.daily);
        });
      }
    });
    this.resizeObserver.observe(box);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.reload$.next();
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
    const innerW = Math.max(1, this.width - this.pad.left - this.pad.right);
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
    this.linePath = smoothPath(this.points);

    // About ten evenly spaced day labels, always ending on the last day
    const every = Math.max(1, Math.ceil(this.points.length / 10));
    const last = this.points.length - 1;
    this.xLabels = this.points.filter((_, i) => (i % every === 0 && last - i >= every) || i === last);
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

  private get locale(): string {
    return this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC ? 'ar-EG-u-nu-latn' : 'en-GB';
  }

  /** '19 نوفمبر' */
  dayLabel(iso: string): string {
    return new Intl.DateTimeFormat(this.locale, { day: 'numeric', month: 'long' }).format(parseIsoDate(iso));
  }

  /** '18 ديسمبر 2026' */
  fullDate(iso: string): string {
    if (!iso) return '';
    return new Intl.DateTimeFormat(this.locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(parseIsoDate(iso));
  }

  /** '19 نوفمبر 2026 – 18 ديسمبر 2026' */
  rangeLabel(): string {
    const days = this.overview?.daily ?? [];
    if (!days.length) return '';
    return `${this.fullDate(days[0].date)} – ${this.fullDate(days[days.length - 1].date)}`;
  }

  // Chrome only opens the date picker from its own icon; open it from anywhere on the pill
  openPicker(event: MouseEvent): void {
    const input = event.target as HTMLInputElement;
    try {
      input.showPicker?.();
    } catch {
      // Older browsers: the input's own click behaviour still applies
    }
  }

  /** '2026/12/03' */
  slashDate(iso: string): string {
    return iso.replace(/-/g, '/');
  }
}

function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Monotone cubic curve (Fritsch–Carlson): smooth, and never dips below zero or overshoots a peak
function smoothPath(points: { x: number; y: number }[]): string {
  const n = points.length;
  if (!n) return '';
  if (n === 1) return `M${points[0].x},${points[0].y}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    slope.push((points[i + 1].y - points[i].y) / dx[i]);
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) tangent.push(0);
    else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangent.push((w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]));
    }
  }
  tangent.push(slope[n - 2]);
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(points[0].x)},${f(points[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p = points[i];
    const q = points[i + 1];
    const h = dx[i] / 3;
    d += ` C${f(p.x + h)},${f(p.y + tangent[i] * h)} ${f(q.x - h)},${f(q.y - tangent[i + 1] * h)} ${f(q.x)},${f(q.y)}`;
  }
  return d;
}

function niceStep(max: number): number {
  if (max <= 4) return 1;
  const raw = max / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = raw / magnitude;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * magnitude;
}
