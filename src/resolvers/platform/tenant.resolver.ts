import { Tenant } from '@/models/platform/tenant/tenant';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { TenantService } from '@/services/platform/tenant.service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

export const tenantResolver: ResolveFn<PaginatedList<Tenant>> = () => {
  const tenantService = inject(TenantService);
  return tenantService.loadPaginated(new PaginationParams());
};
