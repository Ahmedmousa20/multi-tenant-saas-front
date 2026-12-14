import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { DatePickerModule } from 'primeng/datepicker';
import { Select } from 'primeng/select';
import { finalize } from 'rxjs';
import { Category } from '@/models/merchant/category/category';
import { OrderReportFilter } from '@/models/merchant/order/order-report';
import { OrderService } from '@/services/merchant/order.service';
import { ToastService } from '@/services/shared/toast-service.service';

// Number of orders in a date range, optionally for one category
@Component({
  selector: 'app-orders-report',
  imports: [FormsModule, TranslateModule, DatePickerModule, Select],
  templateUrl: './orders-report.component.html',
  styleUrl: './orders-report.component.scss',
})
export class OrdersReportComponent implements OnInit {
  orderService = inject(OrderService);
  toastService = inject(ToastService);
  activatedRoute = inject(ActivatedRoute);

  filterModel: OrderReportFilter = new OrderReportFilter();
  // All the categories of the store, from the route resolver
  categories: Category[] = [];
  // null until a report is shown
  ordersCount: number | null = null;
  loading = false;
  loadFailed = false;

  ngOnInit(): void {
    this.categories = this.activatedRoute.snapshot.data['categories'] ?? [];
  }

  showReport(): void {
    const { date_from, date_to, category_id } = this.filterModel;

    if (date_from && date_to && date_from > date_to) {
      this.toastService.show('error', 'COMMON.ORDER_REPORT_INVALID_RANGE');
      return;
    }

    this.loading = true;
    this.loadFailed = false;
    this.orderService
      .getReport({
        date_from: date_from || null,
        date_to: date_to || null,
        category_id: category_id ?? null,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (report) => (this.ordersCount = report.orders_count),
        error: () => (this.loadFailed = true),
      });
  }

  reset(): void {
    this.filterModel = new OrderReportFilter();
    this.ordersCount = null;
    this.loadFailed = false;
  }
}
