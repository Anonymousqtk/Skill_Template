import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from "@angular/core";

@Component({
  selector: "app-confirm-dialog",
  standalone: true,
  template: `
    <dialog
      #dialog
      class="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      (close)="onNativeClose()"
      (click)="onBackdropClick($event)"
    >
      <div class="confirm-dialog__body">
        <h2 id="confirm-dialog-title">{{ title }}</h2>
        <p id="confirm-dialog-message" class="confirm-dialog__message">{{ message }}</p>
        <div class="confirm-dialog__actions">
          <button type="button" class="btn btn-secondary" (click)="close('cancel')">
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="btn"
            [class.btn-danger]="destructive"
            [class.btn-primary]="!destructive"
            (click)="close('confirm')"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class ConfirmDialogComponent implements AfterViewInit {
  @ViewChild("dialog")
  private dialogRef!: ElementRef<HTMLDialogElement>;

  @Input() title = "Xác nhận";
  @Input() message = "";
  @Input() confirmText = "Xác nhận";
  @Input() cancelText = "Hủy";
  @Input() destructive = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private closed = false;

  ngAfterViewInit(): void {
    const dialog = this.dialogRef.nativeElement;
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  close(result: "confirm" | "cancel"): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    if (result === "confirm") {
      this.confirmed.emit();
    } else {
      this.cancelled.emit();
    }
    const dialog = this.dialogRef.nativeElement;
    if (dialog.open) {
      dialog.close();
    }
  }

  onNativeClose(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    if (this.dialogRef.nativeElement.returnValue === "confirm") {
      this.confirmed.emit();
    } else {
      this.cancelled.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialogRef.nativeElement) {
      this.close("cancel");
    }
  }
}