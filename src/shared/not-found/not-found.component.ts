import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { StoreInfoService } from '@/services/store/store-info.service';
import { HOST_TYPE_ENUM } from '@/enums/host-type-enum';

@Component({
  selector: 'app-not-found',
  imports: [TranslatePipe],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss',
})
export class NotFoundComponent {
  private router = inject(Router);
  private storeInfoService = inject(StoreInfoService);

  // An address that does not belong to any store has nowhere to go back to
  get isUnknownHost(): boolean {
    return this.storeInfoService.info.host_type === HOST_TYPE_ENUM.UNKNOWN;
  }

  BackToHome() {
    this.router.navigateByUrl(this.storeInfoService.homeUrl);
  }
}
