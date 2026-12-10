import { ValidationMessagesComponent } from './../../../../shared/validation-message/validation-message.component';
import { Component, Inject, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { Category } from '@/models/merchant/category/category';
import { BasePopupComponent } from '@/abstracts/base-components/base-popup/base-popup.component';
import { AlertService } from '@/services/shared/alert.service';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { GenericCheckboxComponent } from '../../../../shared/geniric-checkbox/geniric-checkbox.component';
import { GeniricAstricComponent } from '../../../../shared/geniric-astric/geniric-astric.component';

@Component({
  selector: 'app-category-modal',
  imports: [
    InputTextModule,
    ReactiveFormsModule,
    TranslateModule,
    GenericCheckboxComponent,
    ValidationMessagesComponent,
    GeniricAstricComponent,
  ],
  templateUrl: './category-modal.component.html',
  styleUrl: './category-modal.component.scss',
})
export class CategoryModalComponent extends BasePopupComponent<Category> implements OnInit {
  declare model: Category;
  declare form: FormGroup;
  alertService = inject(AlertService);
  fb = inject(FormBuilder);
  isCreateMode = false;
  declare viewMode: ViewModeEnum;

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    super();
  }

  get nameControl() {
    return this.form.get('name') as FormControl;
  }

  override saveFail(error: Error): void {
    // The error message is shown by the auth interceptor; the popup stays open so the user can fix the input
  }

  override prepareModel(model: Category, form: FormGroup): Category | Observable<Category> {
    this.model = Object.assign(model, { ...form.value });
    return this.model;
  }

  override initPopup() {
    this.model = this.data.model;
    this.viewMode = this.data.viewMode;
    this.isCreateMode = this.viewMode == ViewModeEnum.CREATE;
  }

  override buildForm() {
    this.form = this.fb.group(this.model.buildForm());
  }

  beforeSave(model: Category, form: FormGroup) {
    // manipulation before save
    return form.valid;
  }

  afterSave() {
    const successObject = { messages: ['COMMON.SAVED_SUCCESSFULLY'] };
    this.alertService.showSuccessMessage(successObject);
  }
}
