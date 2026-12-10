import { TranslateModule } from '@ngx-translate/core';
import { Component, Input } from '@angular/core';

// The label of a required field: a red asterisk followed by the translated label
@Component({
  selector: 'app-geniric-astric',
  imports: [TranslateModule],
  templateUrl: './geniric-astric.component.html',
  styleUrl: './geniric-astric.component.scss',
})
export class GeniricAstricComponent {
  @Input() labelKey!: string;
  @Input() for?: string;
  @Input() extraClass: string = ''; // default empty
}
