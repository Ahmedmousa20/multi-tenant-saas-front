import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { OrderService } from '@/services/merchant/order.service';
import { ORDERS_TODAY_TAB } from '@/resolvers/merchant/order.resolver';

@Component({
  selector: 'app-dashboard',
  imports: [RouterModule, TranslateModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  orderService = inject(OrderService);
  // null until the number arrives
  todayOrdersCount: number | null = null;
  loadFailed = false;
  todayTab = ORDERS_TODAY_TAB;

  ngOnInit(): void {
    this.loadTodayOrders();
  }

  loadTodayOrders(): void {
    this.loadFailed = false;
    this.orderService.getDashboard().subscribe({
      next: (dashboard) => (this.todayOrdersCount = dashboard.today_orders_count),
      error: () => (this.loadFailed = true),
    });
  }
}
