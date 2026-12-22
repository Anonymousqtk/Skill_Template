import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { LocaleService } from "../core/services/locale.service";

type CompareMode = "side" | "slider" | "diff";

interface DiffRaw {
  w: number;
  h: number;
  diff: Uint8Array;
  base: Uint8ClampedArray;
}

@Component({
  selector: "app-image-compare",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="cmp">
      <div class="cmp-toolbar">
        <div class="cmp-modes" role="tablist" [attr.aria-label]="t('compare.modes')">
          <button
            type="button"
            class="cmp-chip"
            [class.active]="mode === 'side'"
            (click)="setMode('side')"
          >
            {{ t("compare.sideBySide") }}
          </button>
          <button
            type="button"
            class="cmp-chip"
            [class.active]="mode === 'slider'"
            (click)="setMode('slider')"
          >
            {{ t("compare.slider") }}
          </button>
          <button
            type="button"
            class="cmp-chip"
            [class.active]="mode === 'diff'"
            (click)="setMode('diff')"
          >
            {{ t("compare.difference") }}
          </button>
        </div>
        <div class="cmp-zoom">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            (click)="zoomBy(1 / 1.25)"
            [disabled]="zoom <= 1"
            [attr.aria-label]="t('compare.zoomOut')"
          >
            −
          </button>
          <span class="cmp-zoom__value">{{ zoomPercent }}%</span>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            (click)="zoomBy(1.25)"
            [disabled]="zoom >= maxZoom"
            [attr.aria-label]="t('compare.zoomIn')"
          >
            +
          </button>
          <button type="button" class="btn btn-ghost btn-sm" (click)="resetView()">
            {{ t("compare.reset") }}
          </button>
        </div>
      </div>

      <div class="cmp-stage" #stage>
        <canvas
          #canvas
          class="cmp-canvas"
          (wheel)="onWheel($event)"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
        ></canvas>
        <div class="cmp-loading" *ngIf="loading">{{ t("common.loading") }}</div>
        <div class="cmp-error" *ngIf="error">{{ error }}</div>
      </div>

      <div class="cmp-footer">
        <ng-container *ngIf="mode === 'diff'">
          <label class="cmp-threshold">
            <span>{{ t("compare.threshold") }}</span>
            <input
              type="range"
              min="0"
              max="128"
              step="1"
              [(ngModel)]="threshold"
              (ngModelChange)="onThresholdChange()"
            />
            <span class="cmp-threshold__value">{{ threshold }}</span>
          </label>
          <div class="cmp-stats">
            <span>
              {{ t("compare.changedPixels") }}:
              <strong>{{ changedPercent }}%</strong>
            </span>
            <span>
              {{ t("compare.avgDifference") }}:
              <strong>{{ avgDiffPercent }}%</strong>
            </span>
          </div>
        </ng-container>
        <span class="cmp-hint" *ngIf="mode !== 'diff'">{{ t("compare.zoomHint") }}</span>
      </div>
    </div>
  `,
})
export class ImageCompareComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() originalSrc: string | null = null;
  @Input() processedSrc: string | null = null;
  @Input() originalLabel = "";
  @Input() processedLabel = "";

  @ViewChild("canvas") private canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild("stage") private stageRef!: ElementRef<HTMLDivElement>;

  private readonly i18n = inject(LocaleService);

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  mode: CompareMode = "side";
  zoom = 1;
  readonly maxZoom = 8;
  panX = 0;
  panY = 0;
  split = 50;
  threshold = 24;
  changedPercent = 0;
  avgDiffPercent = 0;
  loading = false;
  error = "";

  private originalImg: HTMLImageElement | null = null;
  private processedImg: HTMLImageElement | null = null;
  private diffRaw: DiffRaw | null = null;
  private diffCanvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private dragging: "pan" | "divider" | null = null;
  private lastX = 0;
  private lastY = 0;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private destroyed = false;

  get zoomPercent(): number {
    return Math.round(this.zoom * 100);
  }

  ngAfterViewInit(): void {
    const stage = this.stageRef.nativeElement;
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(stage);
    }
    this.resize();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["originalSrc"] || changes["processedSrc"]) {
      this.loadImages();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  setMode(mode: CompareMode): void {
    this.mode = mode;
    this.render();
  }

  zoomBy(factor: number): void {
    this.zoomAt(this.cssW / 2, this.cssH / 2, factor);
  }

  resetView(): void {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.split = 50;
    this.render();
  }

  onThresholdChange(): void {
    this.buildDiffCanvas();
    this.render();
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;
    this.zoomAt(cx, cy, event.deltaY < 0 ? 1.15 : 1 / 1.15);
  }

  onPointerDown(event: PointerEvent): void {
    const canvas = this.canvasRef.nativeElement;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (this.mode === "slider") {
      const splitX = (this.split / 100) * this.cssW;
      if (Math.abs(x - splitX) <= 18) {
        this.dragging = "divider";
        this.lastX = x;
        this.lastY = y;
        return;
      }
    }
    this.dragging = "pan";
    this.lastX = x;
    this.lastY = y;
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging) {
      return;
    }
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (this.dragging === "divider") {
      this.split = Math.min(100, Math.max(0, (x / this.cssW) * 100));
    } else {
      this.panX += x - this.lastX;
      this.panY += y - this.lastY;
    }
    this.lastX = x;
    this.lastY = y;
    this.render();
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.dragging) {
      return;
    }
    this.dragging = null;
    try {
      this.canvasRef.nativeElement.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  }

  private loadImages(): void {
    this.loading = true;
    this.error = "";
    this.diffRaw = null;
    this.diffCanvas = null;

    const load = (src: string | null): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!src) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    Promise.all([load(this.originalSrc), load(this.processedSrc)]).then(([orig, proc]) => {
      if (this.destroyed) {
        return;
      }
      this.originalImg = orig;
      this.processedImg = proc;
      this.loading = false;
      if (!orig && !proc) {
        this.error = this.t("compare.loadFailed");
        return;
      }
      this.resetView();
      this.computeDiff();
      this.resize();
    });
  }

  private resize(): void {
    const stage = this.stageRef?.nativeElement;
    const canvas = this.canvasRef?.nativeElement;
    if (!stage || !canvas) {
      return;
    }
    const rect = stage.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.cssW = Math.max(1, Math.round(rect.width));
    this.cssH = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(this.cssW * this.dpr);
    canvas.height = Math.round(this.cssH * this.dpr);
    canvas.style.width = `${this.cssW}px`;
    canvas.style.height = `${this.cssH}px`;
    this.render();
  }

  private zoomAt(cx: number, cy: number, factor: number): void {
    const oldZoom = this.zoom;
    const newZoom = Math.min(this.maxZoom, Math.max(1, oldZoom * factor));
    if (newZoom === oldZoom) {
      return;
    }
    const centerX = this.mode === "side" ? (cx < this.cssW / 2 ? this.cssW / 4 : (this.cssW * 3) / 4) : this.cssW / 2;
    const centerY = this.cssH / 2;
    const ratio = newZoom / oldZoom;
    this.panX = cx - centerX - ((cx - centerX) - this.panX) * ratio;
    this.panY = cy - centerY - ((cy - centerY) - this.panY) * ratio;
    this.zoom = newZoom;
    this.render();
  }

  private computeDiff(): void {
    const orig = this.originalImg;
    const proc = this.processedImg;
    if (!orig || !proc) {
      this.diffRaw = null;
      this.diffCanvas = null;
      this.changedPercent = 0;
      this.avgDiffPercent = 0;
      return;
    }
    const pw = proc.naturalWidth;
    const ph = proc.naturalHeight;
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(pw, ph));
    const w = Math.max(1, Math.round(pw * scale));
    const h = Math.max(1, Math.round(ph * scale));

    const c1 = document.createElement("canvas");
    c1.width = w;
    c1.height = h;
    const ctx1 = c1.getContext("2d", { willReadFrequently: true })!;
    ctx1.drawImage(orig, 0, 0, w, h);

    const c2 = document.createElement("canvas");
    c2.width = w;
    c2.height = h;
    const ctx2 = c2.getContext("2d", { willReadFrequently: true })!;
    ctx2.drawImage(proc, 0, 0, w, h);

    const d1 = ctx1.getImageData(0, 0, w, h).data;
    const d2 = ctx2.getImageData(0, 0, w, h).data;
    const diff = new Uint8Array(w * h);
    let sum = 0;
    for (let i = 0, p = 0; i < diff.length; i++, p += 4) {
      const dr = Math.abs(d1[p] - d2[p]);
      const dg = Math.abs(d1[p + 1] - d2[p + 1]);
      const db = Math.abs(d1[p + 2] - d2[p + 2]);
      const d = Math.round((dr + dg + db) / 3);
      diff[i] = d;
      sum += d;
    }
    this.diffRaw = { w, h, diff, base: new Uint8ClampedArray(d2) };
    this.avgDiffPercent = Math.round((sum / diff.length / 255) * 1000) / 10;
    this.buildDiffCanvas();
  }

  private buildDiffCanvas(): void {
    const raw = this.diffRaw;
    if (!raw) {
      this.diffCanvas = null;
      return;
    }
    const { w, h, diff, base } = raw;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const out = ctx.createImageData(w, h);
    const data = out.data;
    const th = this.threshold;
    let changed = 0;
    for (let i = 0, p = 0; i < diff.length; i++, p += 4) {
      const d = diff[i];
      if (d > th) {
        changed++;
        const intensity = Math.min(1, d / 128);
        data[p] = 255;
        data[p + 1] = Math.round(255 * (1 - intensity));
        data[p + 2] = 0;
        data[p + 3] = 255;
      } else {
        const lum = Math.round((base[p] * 0.299 + base[p + 1] * 0.587 + base[p + 2] * 0.114) * 0.35);
        data[p] = lum;
        data[p + 1] = lum;
        data[p + 2] = lum;
        data[p + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    this.diffCanvas = canvas;
    this.changedPercent = Math.round((changed / diff.length) * 1000) / 10;
  }

  private render(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    const orig = this.originalImg;
    const proc = this.processedImg;
    if (!orig && !proc) {
      return;
    }
    const maxW = Math.max(orig?.naturalWidth ?? 0, proc?.naturalWidth ?? 0);
    const maxH = Math.max(orig?.naturalHeight ?? 0, proc?.naturalHeight ?? 0);
    if (maxW <= 0 || maxH <= 0) {
      return;
    }

    if (this.mode === "side") {
      const halfW = this.cssW / 2;
      const baseScale = Math.min(halfW / maxW, this.cssH / maxH);
      const scale = baseScale * this.zoom;
      this.drawImageInRect(ctx, orig, 0, 0, halfW, this.cssH, scale);
      this.drawImageInRect(ctx, proc, halfW, 0, halfW, this.cssH, scale);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(halfW, 0);
      ctx.lineTo(halfW, this.cssH);
      ctx.stroke();
      this.drawLabel(ctx, this.originalLabel || this.t("compare.original"), 12, 12, "left");
      this.drawLabel(ctx, this.processedLabel || this.t("compare.processed"), halfW + 12, 12, "left");
      return;
    }

    const baseScale = Math.min(this.cssW / maxW, this.cssH / maxH);
    const scale = baseScale * this.zoom;

    if (this.mode === "slider") {
      this.drawImageInRect(ctx, orig, 0, 0, this.cssW, this.cssH, scale);
      const splitX = (this.split / 100) * this.cssW;
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, this.cssW - splitX, this.cssH);
      ctx.clip();
      this.drawImageInRect(ctx, proc, 0, 0, this.cssW, this.cssH, scale);
      ctx.restore();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      ctx.lineTo(splitX, this.cssH);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(splitX, this.cssH / 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("‹ ›", splitX, this.cssH / 2);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      this.drawLabel(ctx, this.originalLabel || this.t("compare.original"), 12, 12, "left");
      this.drawLabel(ctx, this.processedLabel || this.t("compare.processed"), this.cssW - 12, 12, "right");
      return;
    }

    if (this.diffCanvas) {
      this.drawCanvasInRect(ctx, this.diffCanvas, 0, 0, this.cssW, this.cssH, scale);
    } else {
      this.drawImageInRect(ctx, proc ?? orig, 0, 0, this.cssW, this.cssH, scale);
    }
    this.drawLabel(ctx, this.t("compare.difference"), 12, 12, "left");
  }

  private drawImageInRect(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement | null,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    scale: number
  ): void {
    if (!img) {
      return;
    }
    this.drawSourceInRect(ctx, img, img.naturalWidth, img.naturalHeight, rx, ry, rw, rh, scale);
  }

  private drawCanvasInRect(
    ctx: CanvasRenderingContext2D,
    source: HTMLCanvasElement,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    scale: number
  ): void {
    this.drawSourceInRect(ctx, source, source.width, source.height, rx, ry, rw, rh, scale);
  }

  private drawSourceInRect(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    scale: number
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    const cx = rx + rw / 2 + this.panX;
    const cy = ry + rh / 2 + this.panY;
    const w = srcW * scale;
    const h = srcH * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
  }

  private drawLabel(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    align: "left" | "right"
  ): void {
    ctx.save();
    ctx.font = "600 12px sans-serif";
    ctx.textBaseline = "top";
    const metrics = ctx.measureText(text);
    const padX = 8;
    const w = metrics.width + padX * 2;
    const h = 22;
    const bx = align === "right" ? x - w : x;
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(bx, y, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.fillText(text, bx + padX, y + 5);
    ctx.restore();
  }
}
