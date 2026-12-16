import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { UrlService } from '@/services/url.service';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { Page, StaffUser, StaffUserWrite } from '@/models/merchant/insights/merchant-insights';

@Injectable({ providedIn: 'root' })
export class StaffService {
  private http = inject(HttpClient);
  private urlService = inject(UrlService);

  private get url(): string {
    return this.urlService.URLS.USERS;
  }

  list(search: string | null, pageNumber: number, pageSize: number): Observable<Page<StaffUser>> {
    let params = new HttpParams().set('page_number', pageNumber).set('page_size', pageSize);
    if (search?.trim()) params = params.set('search', search.trim());
    return this.http
      .get<SingleResponseData<Page<StaffUser>>>(this.url, { params, withCredentials: true })
      .pipe(map((response) => response.data));
  }

  create(model: StaffUserWrite): Observable<StaffUser> {
    return this.http
      .post<SingleResponseData<StaffUser>>(this.url, model, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  update(id: string, model: StaffUserWrite): Observable<StaffUser> {
    return this.http
      .put<SingleResponseData<StaffUser>>(`${this.url}/${id}`, model, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  setActive(id: string, isActive: boolean): Observable<StaffUser> {
    return this.http
      .put<SingleResponseData<StaffUser>>(`${this.url}/${id}/status`, { is_active: isActive }, { withCredentials: true })
      .pipe(map((response) => response.data));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, { withCredentials: true });
  }
}
