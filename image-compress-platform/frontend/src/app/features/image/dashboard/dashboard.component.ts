import { Component, OnDestroy, OnInit, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { ImageService } from "../../../core/services/image.service";
import { LocaleService } from "../../../core/services/locale.service";
import { Image } from "../../../core/models/image.model";
import { ConfirmDialogComponent } from "../../../shared/confirm-dialog.component";
import { ImageCompareComponent } from "../../../shared/image-compare.component";

@Component({
  selector: "app-dashboard",
  standalone: true,
  imports: [CommonModule, RouterLink, ConfirmDialogComponent, ImageCompareComponent],
  template: `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>{{ t("image.uploadTitle") }}</h1>
          <p>{{ t("image.dashboardSubtitle") }}</p>
        </div>
        <a routerLink="/upload" class="btn btn-primary">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 16V4M8 8l4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
          {{ t("image.uploadNew") }}
        </a>
      </div>

      <div class="alert alert-error" role="alert" *ngIf="error">
        <span>{{ error }}</span>
        <button type="button" class="btn btn-ghost btn-sm" (click)="load()">
          {{ t("common.retry") }}
        </button>
      </div>

      <ng-container *ngIf="loading; else content">
        <div class="stats-grid">
          <div class="stat-card" *ngFor="let _ of [1, 2, 3, 4]">
            <div class="skeleton skeleton-line" style="width: 60%"></div>
            <div class="skeleton skeleton-line" style="width: 80%; margin-top: 12px"></div>
          </div>
        </div>
        <div class="image-grid">
          <div class="skeleton-card" *ngFor="let _ of [1, 2, 3, 4, 5, 6]">
            <div class="skeleton skeleton-media"></div>
            <div class="skeleton skeleton-line" style="width: 80%"></div>
            <div class="skeleton skeleton-line" style="width: 55%"></div>
            <div class="skeleton skeleton-line" style="width: 40%"></div>
          </div>
        </div>
      </ng-container>

      <ng-template #content>
        <ng-container *ngIf="images.length > 0; else empty">
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-label">{{ t("image.totalImages") }}</div>
              <div class="stat-value">{{ images.length }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t("image.totalSaved") }}</div>
              <div class="stat-value">{{ formatSize(savedBytes) }}</div>
              <div class="stat-note">{{ savedPercent }}%</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t("image.totalOriginal") }}</div>
              <div class="stat-value">{{ formatSize(totalOriginal) }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t("image.totalCompressed") }}</div>
              <div class="stat-value">{{ formatSize(totalCompressed) }}</div>
            </div>
          </div>

          <div class="section-header">
            <h2>{{ t("image.yourImages") }}</h2>
            <span class="text-muted small">{{ images.length }}</span>
          </div>

          <div class="image-grid">
            <article class="card image-card" *ngFor="let img of images">
              <div class="image-card__media">
                <img [src]="img.url" [alt]="img.originalName" loading="lazy" />
              </div>
              <div class="image-card__body">
                <h3 class="image-card__title" [title]="img.originalName">
                  {{ img.originalName }}
                </h3>
                <div class="image-card__sizes">
                  <span>{{ formatSize(img.originalSize) }}</span>
                  <span aria-hidden="true">→</span>
                  <span class="text-success font-semibold">{{
                    formatSize(img.compressedSize)
                  }}</span>
                  <span
                    class="badge badge-success save-badge"
                    *ngIf="savingsPercent(img.originalSize, img.compressedSize) > 0"
                  >
                    {{ savingsPercent(img.originalSize, img.compressedSize) }}%
                  </span>
                </div>
                <div class="image-card__meta">
                  {{ img.format }} • {{ img.width }}×{{ img.height }} •
                  {{ formatDate(img.createdAt) }}
                </div>
                <div class="image-card__actions">
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    (click)="openCompare(img)"
                    [disabled]="!img.originalUrl"
                  >
                    {{ t("compare.open") }}
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="confirmDelete(img)">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5" />
                    </svg>
                    {{ t("common.delete") }}
                  </button>
                </div>
              </div>
            </article>
          </div>
        </ng-container>

        <ng-template #empty>
          <div class="card empty-state">
            <div class="empty-state__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="8.5" cy="10" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
            </div>
            <h3>{{ t("image.noImages") }}</h3>
            <p>{{ t("image.noImagesSubtitle") }}</p>
            <a routerLink="/upload" class="btn btn-primary">{{ t("image.uploadNew") }}</a>
          </div>
        </ng-template>
      </ng-template>
    </div>

    <app-confirm-dialog
      *ngIf="deleteTarget as target"
      [title]="t('image.deleteTitle')"
      [message]="t('image.deleteMessage', { name: target.originalName })"
      [confirmText]="t('common.delete')"
      [cancelText]="t('common.cancel')"
      [destructive]="true"
      (confirmed)="onDeleteConfirmed()"
      (cancelled)="deleteTarget = null"
    ></app-confirm-dialog>

    <div class="cmp-modal" *ngIf="compareTarget as target" role="dialog" aria-modal="true">
      <div class="cmp-modal__panel">
        <div class="cmp-modal__header">
          <h2>{{ t("compare.title") }}</h2>
          <button type="button" class="btn btn-ghost btn-sm" (click)="closeCompare()">
            {{ t("compare.close") }}
          </button>
        </div>
        <p class="cmp-modal__name">{{ target.originalName }}</p>
        <app-image-compare
          [originalSrc]="compareOriginalUrl"
          [processedSrc]="target.url"
          [originalLabel]="t('compare.original')"
          [processedLabel]="t('compare.processed')"
        ></app-image-compare>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly imageService = inject(ImageService);
  private readonly i18n = inject(LocaleService);

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  images: Image[] = [];
  loading = false;
  error = "";
  deleteTarget: Image | null = null;
  compareTarget: Image | null = null;
  compareOriginalUrl: string | null = null;
  private blobUrls: string[] = [];
  private compareOriginalObjectUrl: string | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = "";

    this.imageService.list().subscribe({
      next: (images) => {
        this.images = images;
        this.loading = false;
        this.loadThumbnails(images);
      },
      error: () => {
        this.error = this.t("image.loadFailed");
        this.loading = false;
      },
    });
  }

  private loadThumbnails(images: Image[]): void {
    for (const image of images) {
      this.imageService.content(image.id).subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          this.blobUrls.push(url);
          image.url = url;
        },
        error: () => {
          // giữ nguyên url gốc nếu không tải được nội dung
        },
      });
    }
  }

  openCompare(image: Image): void {
    this.closeCompare();
    this.compareTarget = image;
    this.imageService.originalContent(image.id).subscribe({
      next: (blob) => {
        this.compareOriginalObjectUrl = URL.createObjectURL(blob);
        this.compareOriginalUrl = this.compareOriginalObjectUrl;
      },
      error: () => {
        this.compareOriginalUrl = null;
      },
    });
  }

  closeCompare(): void {
    this.compareTarget = null;
    this.compareOriginalUrl = null;
    if (this.compareOriginalObjectUrl) {
      URL.revokeObjectURL(this.compareOriginalObjectUrl);
      this.compareOriginalObjectUrl = null;
    }
  }

  ngOnDestroy(): void {
    for (const url of this.blobUrls) {
      URL.revokeObjectURL(url);
    }
    this.blobUrls = [];
    this.closeCompare();
  }

  confirmDelete(image: Image): void {
    this.deleteTarget = image;
  }

  onDeleteConfirmed(): void {
    const target = this.deleteTarget;
    this.deleteTarget = null;
    if (!target) {
      return;
    }

    this.imageService.remove(target.id).subscribe({
      next: () => {
        this.images = this.images.filter((image) => image.id !== target.id);
      },
      error: () => {
        this.error = this.t("image.deleteFailed");
      },
    });
  }

  get totalOriginal(): number {
    return this.images.reduce((total, image) => total + image.originalSize, 0);
  }

  get totalCompressed(): number {
    return this.images.reduce((total, image) => total + image.compressedSize, 0);
  }

  get savedBytes(): number {
    return Math.max(0, this.totalOriginal - this.totalCompressed);
  }

  get savedPercent(): number {
    if (this.totalOriginal <= 0) {
      return 0;
    }
    return Math.round((1 - this.totalCompressed / this.totalOriginal) * 100);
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

  formatDate(value: string | null | undefined): string {
    if (!value) {
      return "";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    const locale = this.i18n.locale === "en" ? "en-GB" : "vi-VN";
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  }
}