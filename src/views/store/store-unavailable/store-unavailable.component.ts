import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

// A neutral page for a suspended store: it does not say why the store is unavailable.
@Component({
  selector: 'app-store-unavailable',
  imports: [TranslatePipe],
  templateUrl: './store-unavailable.component.html',
  styleUrl: './store-unavailable.component.scss',
})
export class StoreUnavailableComponent {}
