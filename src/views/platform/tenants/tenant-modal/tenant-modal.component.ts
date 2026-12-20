import { ValidationMessagesComponent } from './../../../../shared/validation-message/validation-message.component';
import { Component, Inject, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { PasswordModule } from 'primeng/password';
import { DatePickerModule } from 'primeng/datepicker';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { Tenant } from '@/models/platform/tenant/tenant';
import { BasePopupComponent } from '@/abstracts/base-components/base-popup/base-popup.component';
import { AlertService } from '@/services/shared/alert.service';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { GenericCheckboxComponent } from '../../../../shared/geniric-checkbox/geniric-checkbox.component';
import { GeniricAstricComponent } from '../../../../shared/geniric-astric/geniric-astric.component';
import { storefrontPrefix } from '@/utils/store-url';

@Component({
  selector: 'app-tenant-modal',
  imports: [
    InputTextModule,
    TextareaModule,
    PasswordModule,
    DatePickerModule,
    ReactiveFormsModule,
    TranslateModule,
    GenericCheckboxComponent,
    ValidationMessagesComponent,
    GeniricAstricComponent,
  ],
  templateUrl: './tenant-modal.component.html',
  styleUrl: './tenant-modal.component.scss',
})
export class TenantModalComponent extends BasePopupComponent<Tenant> implements OnInit {
  declare model: Tenant;
  declare form: FormGroup;
  alertService = inject(AlertService);
  fb = inject(FormBuilder);
  isCreateMode = false;
  declare viewMode: ViewModeEnum;
  // The storefront address is {main domain}/store/{slug}; the slug is typed after this prefix
  storefrontPrefix = storefrontPrefix();

  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    super();
  }

  get brandNameControl() {
    return this.form.get('brand_name') as FormControl;
  }

  get subdomainControl() {
    return this.form.get('subdomain') as FormControl;
  }

  get monthlyFeeControl() {
    return this.form.get('monthly_fee') as FormControl;
  }

  get contactNameControl() {
    return this.form.get('contact_name') as FormControl;
  }

  get contactPhoneControl() {
    return this.form.get('contact_phone') as FormControl;
  }

  get contactEmailControl() {
    return this.form.get('contact_email') as FormControl;
  }

  get notesControl() {
    return this.form.get('notes') as FormControl;
  }

  get merchantUserNameControl() {
    return this.form.get('merchant_user_name') as FormControl;
  }

  get merchantPasswordControl() {
    return this.form.get('merchant_password') as FormControl;
  }

  override saveFail(error: Error): void {
    // The error message is shown by the auth interceptor; the popup stays open so the user can fix the input
  }

  override prepareModel(model: Tenant, form: FormGroup): Tenant | Observable<Tenant> {
    this.model = Object.assign(model, { ...form.value });
    return this.model;
  }

  override initPopup() {
    this.model = this.data.model;
    this.viewMode = this.data.viewMode;
    this.isCreateMode = this.viewMode == ViewModeEnum.CREATE;
  }

  override buildForm() {
    this.form = this.fb.group(this.model.buildForm(this.isCreateMode));
  }

  beforeSave(model: Tenant, form: FormGroup) {
    // manipulation before save
    return form.valid;
  }

  afterSave() {
    const successObject = { messages: ['COMMON.SAVED_SUCCESSFULLY'] };
    this.alertService.showSuccessMessage(successObject);
  }
}
