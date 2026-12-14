import { SpinnerService } from '@/services/shared/spinner.service';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-spinner',
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.scss',
  standalone: true,
  imports: [TranslatePipe],
})
export class SpinnerComponent implements OnInit, OnDestroy {
  isLoading = false;
  private subscription: Subscription = new Subscription();

  constructor(private SpinnerService: SpinnerService) {}

  ngOnInit(): void {
    this.subscription = this.SpinnerService.loading$.subscribe((loading) => {
      // The value may change while a screen is being checked: apply it on the next tick
      Promise.resolve().then(() => (this.isLoading = loading));
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
