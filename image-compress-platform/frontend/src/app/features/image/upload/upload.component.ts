import { Component, OnDestroy, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormBuilder, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { ImageOrientationService, OrientationAnalysis } from "../../../core/services/image-orientation.service";
import { ImageService } from "../../../core/services/image.service";
import { LocaleService } from "../../../core/services/locale.service";
import { Image } from "../../../core/models/image.model";
import { JobStatusResponse } from "../../../core/models/job-status.model";
import { ImageCompareComponent } from "../../../shared/image-compare.component";
import { interval } from "rxjs";
import { switchMap, takeWhile } from "rxjs/operators";

@Component({
  selector: "app-upload",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ImageCompareComponent],
  template: `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>{{ t("image.uploadTitle") }}</h1>
          <p>{{ t("image.uploadSubtitle") }}</p>
        </div>
      </div>

      <div class="upload-grid" [class.upload-grid--result]="!!uploaded">
        <form class="card card-padded" [formGroup]="form" (ngSubmit)="onSubmit()">
          <h2 class="card-title">{{ t("image.options") }}</h2>
          <p class="card-subtitle">{{ t("image.uploadSubtitle") }}</p>

          <div class="stack mt-4">
            <div class="field">
              <span class="field-label">{{ t("image.chooseFile") }}</span>
              <input
                id="file-input"
                class="file-input-hidden"
                type="file"
                accept="image/*"
                (change)="onFileSelected($event)"
              />
              <label
                class="dropzone"
                [class.dragover]="dragActive"
                for="file-input"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
              >
                <svg
                  class="dropzone__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V4M8 8l4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
                <p class="dropzone__title">{{ t("image.dropTitle") }}</p>
                <p class="dropzone__hint">{{ t("image.dropSubtitle") }}</p>
              </label>
              <span class="field-hint">{{ t("image.fileHint") }}</span>
              <span class="field-error" role="alert" *ngIf="fileError">{{ fileError }}</span>
            </div>

            <div class="file-preview" *ngIf="selectedFile">
              <img
                *ngIf="previewUrl"
                [src]="previewUrl"
                alt=""
                class="file-preview__thumb"
              />
              <div class="file-preview__info">
                <p class="file-preview__name" [title]="selectedFile.name">
                  {{ selectedFile.name }}
                </p>
                <p class="file-preview__meta">
                  {{ formatSize(selectedFile.size) }} • {{ selectedFile.type }}
                </p>
                <p class="file-preview__meta" *ngIf="orientationAnalysis">
                  {{ orientationAnalysis.side }} • xoay {{ orientationAnalysis.recommendedRotation }}° •
                  {{ orientationAnalysis.source }} ({{ orientationAnalysis.confidence }})
                </p>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" (click)="clearFile()">
                {{ t("common.remove") }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                (click)="rotateManual(90)"
              >
                ⟲ 90°
              </button>
            </div>

            <div class="form-section">
              <h3 class="form-section__title">{{ t("image.options") }}</h3>

              <div class="field">
                <label class="field-label" for="watermark">{{ t("image.watermark") }}</label>
                <input
                  id="watermark"
                  class="input"
                  type="text"
                  formControlName="watermarkText"
                  [placeholder]="t('image.watermarkPlaceholder')"
                />
                <span class="field-hint">{{ t("image.watermarkHint") }}</span>
              </div>

              <div class="form-row-2 mt-4">
                <div class="field">
                  <label class="field-label" for="latitude">{{ t("image.latitude") }}</label>
                  <input
                    id="latitude"
                    class="input"
                    type="number"
                    step="any"
                    formControlName="latitude"
                  />
                </div>
                <div class="field">
                  <label class="field-label" for="longitude">{{ t("image.longitude") }}</label>
                  <input
                    id="longitude"
                    class="input"
                    type="number"
                    step="any"
                    formControlName="longitude"
                  />
                </div>
              </div>

              <p class="field-hint">{{ t("image.exifHint") }}</p>
            </div>

            <div
              class="progress"
              role="progressbar"
              aria-label="{{ t('image.uploading') }}"
              [attr.aria-valuenow]="progress"
              aria-valuemin="0"
              aria-valuemax="100"
              *ngIf="loading"
            >
              <div class="progress__bar" [style.width.%]="progress"></div>
            </div>
            <p class="progress__meta" *ngIf="loading">
              {{ t("image.uploading") }} {{ progress }}%
            </p>

            <div class="alert alert-error" role="alert" *ngIf="error">{{ error }}</div>
            <div
              class="alert alert-success"
              role="status"
              *ngIf="success && !uploaded"
            >
              {{ t("image.uploadSuccess") }}
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-block"
              [disabled]="loading || !selectedFile"
            >
              <span class="spinner" *ngIf="loading" aria-hidden="true"></span>
              {{ loading ? t("common.loading") : t("image.compress") }}
            </button>
          </div>
        </form>

        <ng-container *ngIf="uploaded as result; else placeholder">
          <aside class="card card-padded upload-aside" aria-live="polite">
            <h2 class="card-title">{{ t("image.result") }}</h2>

            <div class="compare-meta">
              <span>{{ t("image.original") }}: {{ formatSize(result.originalSize) }}</span>
              <span>{{ t("image.compressed") }}: {{ formatSize(result.compressedSize) }}</span>
            </div>

            <app-image-compare
              [originalSrc]="previewUrl"
              [processedSrc]="compressedPreviewUrl"
              [originalLabel]="t('image.original')"
              [processedLabel]="t('image.compressed')"
            ></app-image-compare>

            <div class="result-summary">
              <div>
                <span>{{ t("image.savings") }}</span>
                <strong class="text-success">{{
                  savingsPercent(result.originalSize, result.compressedSize)
                }}%</strong>
              </div>
              <div>
                <span>{{ t("image.format") }}</span>
                <strong>{{ result.format }}</strong>
              </div>
              <div>
                <span>{{ t("image.dimensions") }}</span>
                <strong>{{ result.width }} × {{ result.height }}</strong>
              </div>
              <div>
                <span>{{ t("image.location") }}</span>
                <strong>{{ locationLabel(result) }}</strong>
              </div>
            </div>

            <div class="actions">
              <button type="button" class="btn btn-secondary" (click)="reset()">
                {{ t("image.uploadAnother") }}
              </button>
              <button type="button" class="btn btn-primary" (click)="goToGallery()">
                {{ t("image.viewGallery") }}
              </button>
            </div>
          </aside>
        </ng-container>

        <ng-template #placeholder>
          <aside class="card card-padded upload-aside upload-aside--empty">
            <h2 class="card-title">{{ t("image.result") }}</h2>
            <p class="text-muted">{{ t("image.resultHint") }}</p>
          </aside>
        </ng-template>
      </div>
    </div>
  `,
})
export class UploadComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly imageService = inject(ImageService);
  private readonly orientation = inject(ImageOrientationService);
  private readonly router = inject(Router);
  private readonly i18n = inject(LocaleService);

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  form: FormGroup;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  fileError = "";
  loading = false;
  progress = 0;
  error = "";
  success = false;
  uploaded: Image | null = null;
  compressedPreviewUrl: string | null = null;
  dragActive = false;
  orientationAnalysis: OrientationAnalysis | null = null;
  manualRotation = 0;
  jobId: string | null = null;

  private maxFileSize = 10 * 1024 * 1024;
  private previewObjectUrl: string | null = null;
  private compressedObjectUrl: string | null = null;
  private originalUploadFile: File | null = null;

  constructor() {
    this.form = this.fb.group({
      watermarkText: [""],
      latitude: [null as number | null],
      longitude: [null as number | null],
    });
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = "";
    await this.setFile(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragActive = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragActive = false;
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dragActive = false;
    await this.setFile(event.dataTransfer?.files?.[0] ?? null);
  }

  async onSubmit(): Promise<void> {
    if (this.loading || !this.selectedFile) {
      return;
    }

    this.loading = true;
    this.progress = 0;
    this.error = "";
    this.success = false;

    const watermark = String(this.form.get("watermarkText")?.value ?? "").trim();
    const latitude = this.optionalNumber("latitude");
    const longitude = this.optionalNumber("longitude");

    const fileToUpload = this.originalUploadFile ?? this.selectedFile;

    this.imageService
      .uploadAsync(fileToUpload, latitude, longitude, watermark || undefined)
      .subscribe({
        next: (res) => {
          this.jobId = res.jobId;
          this.startJobPolling();
        },
        error: () => {
          this.loading = false;
          this.progress = 0;
          this.error = this.t("image.uploadFailed");
        },
      });
  }

  private startJobPolling(): void {
    interval(1500)
      .pipe(
        switchMap(() => this.imageService.getJobStatus(this.jobId!)),
        takeWhile((status: JobStatusResponse) => status.status !== "DONE" && status.status !== "FAILED", true)
      )
      .subscribe({
        next: (status: JobStatusResponse) => {
          this.progress = Math.min(this.progress + 10, 95);
          if (status.status === "DONE") {
            this.loading = false;
            this.progress = 100;
            this.success = true;
            this.uploaded = status.image ?? null;
            if (this.uploaded) {
              this.loadCompressedPreview(this.uploaded.id);
            }
            this.jobId = null;
          } else if (status.status === "FAILED") {
            this.loading = false;
            this.progress = 0;
            this.error = status.errorMessage || this.t("image.uploadFailed");
            this.jobId = null;
          }
        },
        error: () => {
          this.loading = false;
          this.progress = 0;
          this.error = this.t("image.uploadFailed");
          this.jobId = null;
        },
      });
  }

  reset(): void {
    this.clearFile();
    this.form.reset();
    this.uploaded = null;
    this.success = false;
    this.error = "";
    this.progress = 0;
    this.jobId = null;
  }

  private loadCompressedPreview(id: string): void {
    this.revokeCompressedPreview();
    this.imageService.content(id).subscribe({
      next: (blob) => {
        this.compressedObjectUrl = URL.createObjectURL(blob);
        this.compressedPreviewUrl = this.compressedObjectUrl;
      },
      error: () => {
        this.compressedPreviewUrl = null;
      },
    });
  }

  private revokeCompressedPreview(): void {
    if (this.compressedObjectUrl) {
      URL.revokeObjectURL(this.compressedObjectUrl);
      this.compressedObjectUrl = null;
    }
    this.compressedPreviewUrl = null;
  }

  goToGallery(): void {
    void this.router.navigateByUrl("/dashboard");
  }

  clearFile(): void {
    this.revokePreview();
    this.revokeCompressedPreview();
    this.selectedFile = null;
    this.originalUploadFile = null;
    this.previewUrl = null;
    this.orientationAnalysis = null;
    this.manualRotation = 0;
    this.fileError = "";
    this.uploaded = null;
    this.success = false;
    this.progress = 0;
    this.jobId = null;
  }

  savingsPercent(original: number, compressed: number): number {
    if (original <= 0) {
      return 0;
    }
    return Math.max(0, Math.round((1 - compressed / original) * 100));
  }

  formatSize(bytes: number | null | undefined): string {
    if (!bytes) {
      return "0 B";
    }
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / 1024 ** index;
    return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
  }

  locationLabel(image: Image): string {
    if (image.latitude == null || image.longitude == null) {
      return "—";
    }
    return `${image.latitude.toFixed(4)}, ${image.longitude.toFixed(4)}`;
  }

  ngOnDestroy(): void {
    this.revokePreview();
    this.revokeCompressedPreview();
  }

  async rotateManual(degrees: number): Promise<void> {
    if (!this.selectedFile) {
      return;
    }
    this.manualRotation = (this.manualRotation + degrees) % 360;
    this.revokePreview();
    try {
      const rotated = await this.orientation.rotateBy(this.selectedFile, this.manualRotation);
      this.selectedFile = rotated;
      this.previewObjectUrl = URL.createObjectURL(rotated);
      this.previewUrl = this.previewObjectUrl;
      if (this.orientationAnalysis) {
        this.orientationAnalysis.recommendedRotation = this.manualRotation;
        this.orientationAnalysis.source = "manual";
        this.orientationAnalysis.confidence = "high";
      }
    } catch {
      this.previewObjectUrl = URL.createObjectURL(this.selectedFile);
      this.previewUrl = this.previewObjectUrl;
    }
  }

  private async setFile(file: File | null): Promise<void> {
    if (!file) {
      this.clearFile();
      return;
    }

    if (!file.type.startsWith("image/")) {
      this.fileError = this.t("image.invalidType");
      this.clearFile();
      return;
    }

    if (file.size > this.maxFileSize) {
      this.fileError = this.t("image.fileTooLarge");
      this.clearFile();
      return;
    }

    this.fileError = "";
    this.selectedFile = file;
    this.originalUploadFile = file;
    this.revokePreview();
    try {
      const analysis = await this.orientation.analyze(file);
      this.orientationAnalysis = analysis;
      const { file: normalized } = await this.orientation.normalize(file);
      this.selectedFile = normalized;
      this.previewObjectUrl = URL.createObjectURL(normalized);
      this.previewUrl = this.previewObjectUrl;
    } catch {
      this.orientationAnalysis = null;
      this.previewObjectUrl = URL.createObjectURL(file);
      this.previewUrl = this.previewObjectUrl;
    }
  }

  private optionalNumber(name: string): number | undefined {
    const raw = this.form.get(name)?.value;
    if (raw === null || raw === undefined || raw === "") {
      return undefined;
    }
    const value = Number(raw);
    return Number.isFinite(value) ? value : undefined;
  }

  private revokePreview(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}