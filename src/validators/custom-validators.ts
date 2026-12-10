import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { isValidValue } from '@/utils/utils';
import { isEgyptMobile } from '@/utils/general-helper';

const defaultLengths = {
  MIN_LENGTH: 3,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 50,
  USER_NAME_MAX: 50,
  NAME_MAX: 150,
  PRODUCT_NAME_MAX: 200,
  DESCRIPTION_MAX: 4000,
  SUBDOMAIN_MAX: 63,
  EMAIL_MAX: 200,
  PHONE_NUMBER_MAX: 20,
  NOTES: 1000,
  CITY_MAX: 100,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 500,
  ORDER_QUANTITY_MAX: 100,
  MONEY_MAX: 9999999,
};

export function pattern(patternName: customValidationTypes): ValidatorFn {
  if (!patternName || !validationPatterns.hasOwnProperty(patternName)) {
    return Validators.nullValidator;
  }

  return (control: AbstractControl): ValidationErrors | null => {
    if (!isValidValue(control.value)) {
      return null;
    }
    const response: object = {};
    // @ts-ignore
    response[patternName] = true;
    return !validationPatterns[patternName].test(control.value) ? response : null;
  };
}

export type customValidationTypes =
  | 'EMAIL'
  | 'PHONE_NUMBER'
  | 'PASSWORD'
  | 'SUBDOMAIN'
  | 'USER_NAME'
  | 'INTEGER';

export const validationPatterns: Record<customValidationTypes, RegExp> = {
  EMAIL: new RegExp(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
  PHONE_NUMBER: new RegExp(/^[+]?[0-9]+$/),
  // Same rule as the API: at least 8 characters with a digit
  PASSWORD: new RegExp(/^(?=.*\d).{8,}$/),
  // A DNS label: lowercase letters, digits and hyphens, not starting or ending with a hyphen
  SUBDOMAIN: new RegExp(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/),
  USER_NAME: new RegExp(/^[a-zA-Z0-9._@+-]+$/),
  INTEGER: new RegExp(/^-?\d+$/),
};

// Egyptian mobile number. Arabic digits, spaces and the +20 prefix are accepted (see normalizeEgyptMobile).
export function egyptMobile(control: AbstractControl): ValidationErrors | null {
  if (!isValidValue(control.value)) {
    return null;
  }
  return isEgyptMobile(control.value) ? null : { EG_MOBILE: true };
}

export const CustomValidators = {
  defaultLengths,
  pattern,
  egyptMobile,
};
