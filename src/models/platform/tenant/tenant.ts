import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { TenantService } from '@/services/platform/tenant.service';
import { TenantInterceptor } from '@/model-interceptors/platform/tenant.interceptor';

const { send, receive } = new TenantInterceptor();

// Property names are the column names of the "tenants" table
@InterceptModel({ send, receive })
export class Tenant extends BaseCrudModel<Tenant, TenantService> {
  override $$__service_name__$$: string = 'TenantService';
  declare brand_name: string;
  declare subdomain: string;
  declare is_active: boolean;
  declare monthly_fee: number;
  declare paid_until: string | null; // YYYY-MM-DD
  declare contact_name: string | null;
  declare contact_phone: string | null;
  declare contact_email: string | null;
  declare notes: string | null;
  declare created_at: string;
  declare updated_at: string | null;
  declare row_version: number;

  // Read only: paid_until is empty or in the past
  declare is_overdue: boolean;

  // Sent only when the tenant is created: the login account of the merchant
  declare merchant_user_name: string | null;
  declare merchant_password: string | null;

  getName(): string {
    return this.brand_name;
  }

  buildForm(isCreateMode: boolean) {
    const {
      brand_name,
      subdomain,
      is_active,
      monthly_fee,
      paid_until,
      contact_name,
      contact_phone,
      contact_email,
      notes,
    } = this;

    const form: Record<string, unknown[]> = {
      brand_name: [
        brand_name,
        [Validators.required, Validators.maxLength(CustomValidators.defaultLengths.NAME_MAX)],
      ],
      subdomain: [
        subdomain,
        [
          Validators.required,
          Validators.maxLength(CustomValidators.defaultLengths.SUBDOMAIN_MAX),
          CustomValidators.pattern('SUBDOMAIN'),
        ],
      ],
      monthly_fee: [
        monthly_fee ?? 0,
        [
          Validators.required,
          Validators.min(0),
          Validators.max(CustomValidators.defaultLengths.MONEY_MAX),
        ],
      ],
      paid_until: [paid_until ?? null],
      contact_name: [
        contact_name,
        [Validators.maxLength(CustomValidators.defaultLengths.NAME_MAX)],
      ],
      contact_phone: [
        contact_phone,
        [
          Validators.maxLength(CustomValidators.defaultLengths.PHONE_NUMBER_MAX),
          CustomValidators.pattern('PHONE_NUMBER'),
        ],
      ],
      contact_email: [
        contact_email,
        [
          Validators.maxLength(CustomValidators.defaultLengths.EMAIL_MAX),
          CustomValidators.pattern('EMAIL'),
        ],
      ],
      notes: [notes, [Validators.maxLength(CustomValidators.defaultLengths.NOTES)]],
      is_active: [is_active !== undefined ? is_active : true],
    };

    if (isCreateMode) {
      form['merchant_user_name'] = [
        '',
        [
          Validators.required,
          Validators.minLength(CustomValidators.defaultLengths.MIN_LENGTH),
          Validators.maxLength(CustomValidators.defaultLengths.USER_NAME_MAX),
          CustomValidators.pattern('USER_NAME'),
        ],
      ];
      form['merchant_password'] = [
        '',
        [
          Validators.required,
          Validators.maxLength(CustomValidators.defaultLengths.PASSWORD_MAX),
          CustomValidators.pattern('PASSWORD'),
        ],
      ];
    }

    return form;
  }
}
