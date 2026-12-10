import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-geniric-checkbox',
  imports: [ReactiveFormsModule, TranslateModule],
  templateUrl: './geniric-checkbox.component.html',
  styleUrl: './geniric-checkbox.component.scss',
})
export class GenericCheckboxComponent {
  @Input() form!: FormGroup;
  @Input() controlName!: string;
  @Input() labelKey: string = 'COMMON.ACTIVE';
  @Input() hLine: boolean = false;
}
