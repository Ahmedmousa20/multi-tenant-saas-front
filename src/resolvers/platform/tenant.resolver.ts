import { Tenant } from '@/models/platform/tenant/tenant';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { TenantService } from '@/services/platform/tenant.service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, of } from 'rxjs';

export const tenantResolver: ResolveFn<PaginatedList<Tenant> | null> = () => {
  const tenantService = inject(TenantService);
  return tenantService.loadPaginated(new PaginationParams()).pipe(catchError(() => of(null)));
};
