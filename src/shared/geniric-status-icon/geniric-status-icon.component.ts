import { Component, Input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-geniric-status-icon',
  imports: [TranslatePipe],
  templateUrl: './geniric-status-icon.component.html',
  styleUrl: './geniric-status-icon.component.scss',
})
export class GeniricStatusIconComponent {
  @Input() value: boolean = false;
}
