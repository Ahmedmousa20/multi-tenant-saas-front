import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { OrderConfirmation } from '@/models/store/order-confirmation';
import { StoreOrderService } from '@/services/store/store-order.service';
import { StoreInfoService } from '@/services/store/store-info.service';

// /store/:store/order-confirmed/:order_number — shown after the order was placed
@Component({
  selector: 'app-order-confirmed',
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './order-confirmed.component.html',
  styleUrl: './order-confirmed.component.scss',
})
export class OrderConfirmedComponent implements OnInit {
  activatedRoute = inject(ActivatedRoute);
  storeOrderService = inject(StoreOrderService);
  storeInfoService = inject(StoreInfoService);

  orderNumber = '';
  // The details exist only right after placing the order. After a refresh the page keeps the number
  // from the address; there is no public end point that returns an order.
  confirmation: OrderConfirmation | null = null;

  ngOnInit(): void {
    this.orderNumber = this.activatedRoute.snapshot.paramMap.get('order_number') ?? '';

    const last = this.storeOrderService.lastConfirmation;
    this.confirmation = last && String(last.order_number) === this.orderNumber ? last : null;
  }
}
