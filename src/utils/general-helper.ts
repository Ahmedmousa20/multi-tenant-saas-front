import { FormArray, FormGroup } from '@angular/forms';

// Date -> 'YYYY-MM-DD' (the format of a date-only column such as paid_until)
export const toDateOnly = function (date: Date | string | null | undefined): string | null {
  if (!date) return null;
  if (typeof date === 'string') return date.substring(0, 10);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Empty strings are sent as null, so optional columns stay null instead of ''
export const emptyStringsToNull = function <T extends object>(model: T): T {
  const record = model as Record<string, unknown>;
  Object.keys(record).forEach((key) => {
    if (typeof record[key] === 'string' && (record[key] as string).trim() === '') {
      record[key] = null;
    }
  });
  return model;
};

export function markFormGroupTouched(form: FormGroup | FormArray) {
  Object.values(form.controls).forEach((control) => {
    control.markAsTouched();
    if (control instanceof FormGroup || control instanceof FormArray) {
      markFormGroupTouched(control);
    }
  });
}

// ٠١٢٣٤٥٦٧٨٩ / ۰۱۲۳۴۵۶۷۸۹ -> 0123456789 (Arabic keyboards type these digits)
export const toLatinDigits = function (value: string): string {
  return (value ?? '')
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
};

// "٠١٠ ١٢٣٤ ٥٦٧٨", "+20 10 1234 5678", "010-1234-5678" -> "01012345678" (the API does the same)
export const normalizeEgyptMobile = function (value: string): string {
  let phone = toLatinDigits(String(value ?? '')).replace(/[\s\-()]/g, '');
  if (phone.startsWith('+20')) phone = '0' + phone.substring(3);
  else if (phone.startsWith('0020')) phone = '0' + phone.substring(4);
  else if (phone.startsWith('20') && phone.length === 12) phone = '0' + phone.substring(2);
  return phone;
};

// 010 / 011 / 012 / 015 + 8 digits
export const isEgyptMobile = function (value: string): boolean {
  return /^01[0125][0-9]{8}$/.test(normalizeEgyptMobile(value));
};
