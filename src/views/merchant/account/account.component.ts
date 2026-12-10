import { Component, inject, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { finalize } from 'rxjs';
import { AuthService } from '@/services/auth/auth.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { ChangeCredentials } from '@/models/auth/change-credentials';
import { CustomValidators } from '@/validators/custom-validators';
import { ValidationErrorKeyEnum } from '@/enums/validation-error-key-enum';
import { markFormGroupTouched } from '@/utils/general-helper';
import { ValidationMessagesComponent } from '../../../shared/validation-message/validation-message.component';
import { GeniricAstricComponent } from '../../../shared/geniric-astric/geniric-astric.component';

// The merchant changes the user name, the password, or both. The current password is always required.
@Component({
  selector: 'app-account',
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    InputTextModule,
    PasswordModule,
    ValidationMessagesComponent,
    GeniricAstricComponent,
  ],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss',
})
export class AccountComponent implements OnInit {
  authService = inject(AuthService);
  toastService = inject(ToastService);
  fb = inject(FormBuilder);
  declare form: FormGroup;
  saving = false;
  private currentUserName = '';

  ngOnInit(): void {
    this.currentUserName = this.authService.getUser().value?.user_name ?? '';

    this.form = this.fb.group({
      current_password: ['', [Validators.required]],
      new_user_name: [
        this.currentUserName,
        [
          Validators.required,
          Validators.minLength(CustomValidators.defaultLengths.MIN_LENGTH),
          Validators.maxLength(CustomValidators.defaultLengths.USER_NAME_MAX),
          CustomValidators.pattern('USER_NAME'),
        ],
      ],
      new_password: [
        '',
        [
          Validators.maxLength(CustomValidators.defaultLengths.PASSWORD_MAX),
          CustomValidators.pattern('PASSWORD'),
        ],
      ],
      confirm_password: ['', [(control: AbstractControl) => this.matchNewPassword(control)]],
    });

    // The confirmation is checked again when the new password changes
    this.newPasswordControl.valueChanges.subscribe(() =>
      this.confirmPasswordControl.updateValueAndValidity()
    );
  }

  get currentPasswordControl() {
    return this.form.get('current_password') as FormControl;
  }

  get newUserNameControl() {
    return this.form.get('new_user_name') as FormControl;
  }

  get newPasswordControl() {
    return this.form.get('new_password') as FormControl;
  }

  get confirmPasswordControl() {
    return this.form.get('confirm_password') as FormControl;
  }

  save(): void {
    markFormGroupTouched(this.form);
    if (this.form.invalid || this.saving) return;

    const { current_password, new_user_name, new_password } = this.form.value;
    const userName = (new_user_name ?? '').trim();

    const model = new ChangeCredentials();
    model.current_password = current_password;
    model.new_user_name = userName !== this.currentUserName ? userName : null;
    model.new_password = new_password ? new_password : null;

    if (!model.new_user_name && !model.new_password) {
      this.toastService.show('info', 'COMMON.AUTH_NOTHING_TO_CHANGE');
      return;
    }

    this.saving = true;
    this.authService
      .changeCredentials(model)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: () => {
          // The API renewed the session cookies: the header shows the new user name from them
          this.currentUserName = userName;
          this.form.reset({ current_password: '', new_user_name: userName, new_password: '', confirm_password: '' });
          this.toastService.show('success', 'ACCOUNT.CHANGED_SUCCESSFULLY');
        },
        error: () => {
          // already shown to the user by the auth interceptor
        },
      });
  }

  private matchNewPassword(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.parent?.get('new_password')?.value ?? '';
    return (control.value ?? '') === newPassword
      ? null
      : { [ValidationErrorKeyEnum.PASSWORD_MISMATCH]: true };
  }
}
