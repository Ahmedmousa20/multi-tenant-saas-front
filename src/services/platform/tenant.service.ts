import { BaseCrudService } from '@/abstracts/base-crud-service';
import { Tenant } from '@/models/platform/tenant/tenant';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { Injectable } from '@angular/core';
import { CastResponse, CastResponseContainer } from 'cast-response';
import { map, Observable } from 'rxjs';

@CastResponseContainer({
  $default: {
    model: () => Tenant,
  },
  $pagination: {
    model: () => PaginatedList<Tenant>,
    shape: { 'list.*': () => Tenant },
  },
})
@Injectable({
  providedIn: 'root',
})
export class TenantService extends BaseCrudService<Tenant> {
  override serviceName: string = 'TenantService';

  override getUrlSegment(): string {
    return this.urlService.URLS.TENANTS;
  }

  // Suspend a tenant (unpaid subscription) or restore it
  @CastResponse()
  setStatus(id: number, is_active: boolean): Observable<Tenant> {
    return this.http
      .put<SingleResponseData<Tenant>>(
        this.getUrlSegment() + '/' + id + '/status',
        { is_active: is_active },
        { withCredentials: true }
      )
      .pipe(map((response) => response.data));
  }
}
