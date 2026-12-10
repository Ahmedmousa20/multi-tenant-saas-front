import { BaseCrudServiceContract } from '@/contracts/base-crud-service-contract';
import { OptionsContract } from '@/contracts/options-contract';
import { catchError, map, Observable } from 'rxjs';
import { inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { UrlService } from '@/services/url.service';
import { CastResponse, HasInterception, InterceptParam } from 'cast-response';
import { ServiceContract } from '@/contracts/service-contract';
import { RegisterServiceMixin } from '@/mixins/register-service-mixin';
import { ListResponseData } from '@/models/shared/response/list-response-data';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { PaginatedListResponseData } from '@/models/shared/response/paginated-list-response-data';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { PaginationParams } from '@/models/shared/pagination-params';

export abstract class BaseCrudService<Model, PrimaryKey = number>
  extends RegisterServiceMixin(class {})
  implements BaseCrudServiceContract<Model, PrimaryKey>, ServiceContract
{
  abstract serviceName: string;
  protected urlService = inject(UrlService);
  protected http = inject(HttpClient);

  abstract getUrlSegment(): string;

  @CastResponse()
  load(options?: OptionsContract | undefined): Observable<Model[]> {
    return this.http
      .get<ListResponseData<Model>>(this.getUrlSegment(), {
        params: new HttpParams({
          fromObject: options as never,
        }),
        withCredentials: true,
      })
      .pipe(map((response) => response.data as Model[]))
      .pipe(
        catchError((err) => {
          // Let the global ErrorHandler handle it
          throw err;
        })
      );
  }

  @CastResponse(undefined, { fallback: '$pagination' })
  loadPaginated(
    paginationParams?: PaginationParams,
    filterOptions?: OptionsContract | undefined
  ): Observable<PaginatedList<Model>> {
    const httpParams = new HttpParams({
      fromObject: paginationParams as unknown as never,
    });
    return this.http
      .post<PaginatedListResponseData<Model>>(
        this.getUrlSegment() + '/GetWithPaging',
        filterOptions || {},
        {
          params: httpParams, // <-- query string
          withCredentials: true,
        }
      )
      .pipe(
        map((response) => {
          return {
            list: response.data.list as Model[],
            pagination_info: response.data.pagination_info,
          };
        })
      )
      .pipe(
        catchError((err) => {
          // Let the global ErrorHandler handle it
          throw err;
        })
      );
  }

  @CastResponse()
  @HasInterception
  create(@InterceptParam() model: Model): Observable<Model> {
    return this.http
      .post<SingleResponseData<Model>>(this.getUrlSegment(), model, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  @CastResponse()
  @HasInterception
  update(@InterceptParam() model: Model): Observable<Model> {
    return this.http
      .put<SingleResponseData<Model>>(this.getUrlSegment(), model, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  @CastResponse()
  delete(id: PrimaryKey): Observable<Model> {
    return this.http
      .delete<SingleResponseData<Model>>(this.getUrlSegment() + '/' + id, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  @CastResponse()
  getById(id: PrimaryKey): Observable<Model> {
    return this.http
      .get<SingleResponseData<Model>>(this.getUrlSegment() + '/' + id, { withCredentials: true })
      .pipe(map((response) => response.data));
  }
}
