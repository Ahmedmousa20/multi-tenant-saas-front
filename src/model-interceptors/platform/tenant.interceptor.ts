import { ModelInterceptorContract } from 'cast-response';
import { Tenant } from '@/models/platform/tenant/tenant';
import { emptyStringsToNull, toDateOnly } from '@/utils/general-helper';

export class TenantInterceptor implements ModelInterceptorContract<Tenant> {
  receive(model: Tenant): Tenant {
    return model;
  }

  send(model: Partial<Tenant>): Partial<Tenant> {
    emptyStringsToNull(model);
    model.subdomain = (model.subdomain ?? '').trim().toLowerCase();
    model.paid_until = toDateOnly(model.paid_until);
    model.monthly_fee = Number(model.monthly_fee ?? 0);
    return model;
  }
}
