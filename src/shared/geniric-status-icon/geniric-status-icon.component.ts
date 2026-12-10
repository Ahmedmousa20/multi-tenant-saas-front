import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-geniric-status-icon',
  imports: [],
  templateUrl: './geniric-status-icon.component.html',
  styleUrl: './geniric-status-icon.component.scss',
})
export class GeniricStatusIconComponent {
  @Input() value: boolean = false;
}
