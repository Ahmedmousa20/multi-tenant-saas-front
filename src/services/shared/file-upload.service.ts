import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UrlService } from '../url.service';
import { FileUploadModel, UploadedFile } from '@/models/shared/file-upload.model';
import { SingleResponseData } from '@/models/shared/response/single-response-data';

@Injectable({
  providedIn: 'root',
})
export class GlobalFileUploadService {
  protected urlService = inject(UrlService);
  private http = inject(HttpClient);

  getUrlSegment() {
    return this.urlService.URLS.FILE_UPLOAD;
  }

  // Saves the file on the server and returns its stored name and address
  uploadFile(model: FileUploadModel): Observable<UploadedFile> {
    return this.http
      .post<SingleResponseData<UploadedFile>>(this.getUrlSegment() + '/Upload', model, {
        withCredentials: true,
      })
      .pipe(map((response) => response.data));
  }

  // File -> the body of the upload end point (the content as a base64 data URL)
  readFile(file: File): Observable<FileUploadModel> {
    return new Observable<FileUploadModel>((subscriber) => {
      const reader = new FileReader();
      reader.onload = () => {
        const model = new FileUploadModel();
        model.name = file.name;
        model.mime_type = file.type;
        model.stream = reader.result as string;
        subscriber.next(model);
        subscriber.complete();
      };
      reader.onerror = () => subscriber.error(reader.error);
      reader.readAsDataURL(file);
    });
  }
}
