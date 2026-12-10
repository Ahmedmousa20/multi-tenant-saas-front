import {
  Component,
  EnvironmentInjector,
  inject,
  input,
  OnInit,
  runInInjectionContext,
} from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { debounceTime, map, merge, Observable, of, startWith, switchMap } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { ValidationErrorKeyEnum } from '@/enums/validation-error-key-enum';
import { toObservable } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-validation-messages',
  imports: [TranslatePipe, AsyncPipe],
  standalone: true,
  templateUrl: './validation-message.component.html',
  styleUrl: './validation-message.component.scss',
})
export class ValidationMessagesComponent implements OnInit {
  control = input.required<AbstractControl>();
  activeErrors$!: Observable<{ key: string; value: any }[]>;
  errorKey = ValidationErrorKeyEnum;
  translateService = inject(TranslateService);
  private env = inject(EnvironmentInjector);

  ngOnInit(): void {
    runInInjectionContext(this.env, () => {
      this.activeErrors$ = toObservable(this.control).pipe(
        switchMap((ctrl) =>
          merge(of(null), ctrl.statusChanges).pipe(
            startWith(null),
            debounceTime(100),
            map(() => {
              const errors = ctrl.errors ?? {};
              return Object.entries(errors).map(([key, value]) => ({ key, value }));
            })
          )
        )
      );
    });
  }

  getMessage(key: string): string | null {
    const message = this.validationMessages[key as ValidationErrorKeyEnum];

    if (!message) return null;

    // Handle dynamic messages with parameters
    const error = this.control().errors?.[key];
    if (error && typeof error === 'object') {
      return this.formatMessage(this.translateService.instant(message), error);
    }

    return message;
  }

  private formatMessage(message: string, errorData: any): string {
    // Handle maxlength and minlength with dynamic values
    if (errorData.requiredLength !== undefined) {
      return message.replace('{length}', errorData.requiredLength.toString());
    }

    // Handle min / max number validation
    if (errorData.min !== undefined) {
      return message.replace('{min}', errorData.min.toString());
    }
    if (errorData.max !== undefined) {
      return message.replace('{max}', errorData.max.toString());
    }

    return message;
  }

  validationMessages: Record<ValidationErrorKeyEnum, string> = {
    [ValidationErrorKeyEnum.REQUIRED]: 'COMMON.REQUIRED_FIELD',
    [ValidationErrorKeyEnum.MIN_LENGTH]: 'COMMON.MIN_LENGTH',
    [ValidationErrorKeyEnum.MAX_LENGTH]: 'COMMON.MAX_LENGTH',
    [ValidationErrorKeyEnum.MIN]: 'COMMON.MIN_VALUE',
    [ValidationErrorKeyEnum.MAX]: 'COMMON.MAX_VALUE',
    [ValidationErrorKeyEnum.EMAIL]: 'COMMON.EMAIL_VALIDATION',
    [ValidationErrorKeyEnum.PASSWORD]: 'COMMON.PASSWORD_VALID',
    [ValidationErrorKeyEnum.PHONE_NUMBER]: 'COMMON.PHONE_NUMBER_VALIDATION',
    [ValidationErrorKeyEnum.SUBDOMAIN]: 'COMMON.SUBDOMAIN_VALIDATION',
    [ValidationErrorKeyEnum.USER_NAME]: 'COMMON.USER_NAME_VALIDATION',
    [ValidationErrorKeyEnum.INTEGER]: 'COMMON.INTEGER_VALIDATION',
    [ValidationErrorKeyEnum.EG_MOBILE]: 'COMMON.EG_MOBILE_VALIDATION',
    [ValidationErrorKeyEnum.PASSWORD_MISMATCH]: 'COMMON.PASSWORD_MISMATCH',
  };
}
