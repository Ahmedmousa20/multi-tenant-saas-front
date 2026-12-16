import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { ActivityLogEntry, ActivityLogFilter, Page } from '@/models/merchant/insights/merchant-insights';

@Injectable({ providedIn: 'root' })
export class ActivityLogService {
  private http = inject(HttpClient);
  private urlService = inject(UrlService);

  list(filter: ActivityLogFilter, pageNumber: number, pageSize: number): Observable<Page<ActivityLogEntry>> {
    let params = new HttpParams().set('page_number', pageNumber).set('page_size', pageSize);
    for (const [key, value] of Object.entries(filter)) {
      if (value !== null && value !== undefined && `${value}`.trim() !== '') params = params.set(key, `${value}`.trim());
    }
    return this.http
      .get<SingleResponseData<Page<ActivityLogEntry>>>(this.urlService.URLS.ACTIVITY_LOGS, { params, withCredentials: true })
      .pipe(map((response) => response.data));
  }
}
