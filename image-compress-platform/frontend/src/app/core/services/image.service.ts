import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpEvent, HttpParams } from "@angular/common/http";
import { environment } from "../../../environments/environment";
import { Observable } from "rxjs";
import { Image } from "../models/image.model";
import { JobStatusResponse } from "../models/job-status.model";

@Injectable({ providedIn: "root" })
export class ImageService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/images`;

  upload(
    file: File,
    latitude?: number,
    longitude?: number,
    watermarkText?: string
  ): Observable<Image> {
    return this.http.post<Image>(this.base, this.buildForm(file, latitude, longitude, watermarkText));
  }

  uploadAsync(
    file: File,
    latitude?: number,
    longitude?: number,
    watermarkText?: string
  ): Observable<{ jobId: string }> {
    const form = this.buildForm(file, latitude, longitude, watermarkText);
    return this.http.post<{ jobId: string }>(`${this.base}/async`, form);
  }

  uploadWithProgress(
    file: File,
    latitude?: number,
    longitude?: number,
    watermarkText?: string
  ): Observable<HttpEvent<Image>> {
    return this.http.post<Image>(this.base, this.buildForm(file, latitude, longitude, watermarkText), {
      reportProgress: true,
      observe: "events",
    });
  }

  getJobStatus(jobId: string): Observable<JobStatusResponse> {
    return this.http.get<JobStatusResponse>(`${this.base}/jobs/${jobId}`);
  }

  getPresignedPutUrl(objectName: string, expires?: number): Observable<{ url: string; objectName: string }> {
    const params = new HttpParams();
    if (expires != null) {
      return this.http.get<{ url: string; objectName: string }>(
        `${this.base}/presigned-put`,
        { params: params.set('objectName', objectName).set('expires', String(expires)) }
      );
    }
    return this.http.get<{ url: string; objectName: string }>(
      `${this.base}/presigned-put`,
      { params: params.set('objectName', objectName) }
    );
  }

  list(): Observable<Image[]> {
    return this.http.get<Image[]>(this.base);
  }

  get(id: string): Observable<Image> {
    return this.http.get<Image>(`${this.base}/${id}`);
  }

  content(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/${id}/content`, { responseType: "blob" });
  }

  originalContent(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/${id}/original`, { responseType: "blob" });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  private buildForm(
    file: File,
    latitude?: number,
    longitude?: number,
    watermarkText?: string
  ): FormData {
    const form = new FormData();
    form.append("file", file);
    if (latitude != null) form.append("latitude", String(latitude));
    if (longitude != null) form.append("longitude", String(longitude));
    if (watermarkText) form.append("watermarkText", watermarkText);
    return form;
  }
}
