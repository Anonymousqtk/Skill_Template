import { Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../../core/services/auth.service";
import { LocaleService } from "../../../core/services/locale.service";
import { AuthResponse } from "../../../core/models/user.model";

@Component({
  selector: "app-register",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-shell">
        <section class="auth-panel" aria-labelledby="register-panel-title">
          <a class="auth-brand" routerLink="/">
            <span class="auth-brand-mark" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M4 16V8a2 2 0 0 1 2-2h2l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
                <path d="M8 12h8M12 8v8" />
              </svg>
            </span>
            <span>Image Compress</span>
          </a>

          <div class="auth-panel-content">
            <h1 id="register-panel-title">{{ t("auth.registerPanelTitle") }}</h1>
            <p>{{ t("auth.panelSubtitle") }}</p>
            <ul class="auth-features">
              <li>
                <span class="check" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m4 12 5 5L20 6" />
                  </svg>
                </span>
                {{ t("auth.featureCompress") }}
              </li>
              <li>
                <span class="check" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m4 12 5 5L20 6" />
                  </svg>
                </span>
                {{ t("auth.featureWatermark") }}
              </li>
              <li>
                <span class="check" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m4 12 5 5L20 6" />
                  </svg>
                </span>
                {{ t("auth.featureGps") }}
              </li>
            </ul>
          </div>

          <p class="auth-panel-footer">Bảo mật · Không cần cài đặt · Chạy trên cloud</p>
        </section>

        <div class="auth-main">
          <div class="auth-card">
            <div class="auth-mobile-brand">
              <span class="auth-brand-mark" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M4 16V8a2 2 0 0 1 2-2h2l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
                  <path d="M8 12h8M12 8v8" />
                </svg>
              </span>
              <span>Image Compress</span>
            </div>

            <h1>{{ t("auth.registerTitle") }}</h1>
            <p class="auth-subtitle">{{ t("auth.registerSubtitle") }}</p>

            <div class="alert alert-error form-error-banner" role="alert" *ngIf="error">
              {{ error }}
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="stack" novalidate>
              <div class="field">
                <label class="field-label" for="register-name">{{ t("auth.fullNameLabel") }}</label>
                <input
                  id="register-name"
                  class="input"
                  type="text"
                  formControlName="fullName"
                  autocomplete="name"
                  name="fullName"
                  required
                  [attr.aria-invalid]="fullNameError ? 'true' : null"
                  [attr.aria-describedby]="fullNameError ? 'register-name-error' : null"
                />
                <span class="field-error" id="register-name-error" *ngIf="fullNameError">
                  {{ fullNameError }}
                </span>
              </div>

              <div class="field">
                <label class="field-label" for="register-email">{{ t("auth.emailLabel") }}</label>
                <input
                  id="register-email"
                  class="input"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  name="email"
                  required
                  [attr.aria-invalid]="emailError ? 'true' : null"
                  [attr.aria-describedby]="emailError ? 'register-email-error' : null"
                />
                <span class="field-error" id="register-email-error" *ngIf="emailError">
                  {{ emailError }}
                </span>
              </div>

              <div class="field">
                <label class="field-label" for="register-password">{{ t("auth.passwordLabel") }}</label>
                <div class="password-field">
                  <input
                    id="register-password"
                    class="input"
                    [type]="showPassword ? 'text' : 'password'"
                    formControlName="password"
                    autocomplete="new-password"
                    name="password"
                    required
                    [attr.aria-invalid]="passwordError ? 'true' : null"
                    [attr.aria-describedby]="
                      passwordError ? 'register-password-error' : 'register-password-hint'
                    "
                  />
                  <button
                    type="button"
                    class="password-toggle"
                    (click)="showPassword = !showPassword"
                    [attr.aria-label]="
                      showPassword ? t('common.hidePassword') : t('common.showPassword')
                    "
                    [attr.aria-pressed]="showPassword"
                  >
                    <svg
                      *ngIf="!showPassword"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <svg
                      *ngIf="showPassword"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m3 3 18 18" />
                      <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 6 10 6a18.6 18.6 0 0 1-2.2 3.2" />
                      <path d="M6.6 6.6C3.8 7.8 2 12 2 12s3.5 6 10 6a10.9 10.9 0 0 0 4.4-.9" />
                      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                    </svg>
                  </button>
                </div>
                <span class="field-hint" id="register-password-hint">
                  {{ t("auth.passwordHint") }}
                </span>
                <span class="field-error" id="register-password-error" *ngIf="passwordError">
                  {{ passwordError }}
                </span>
              </div>

              <button
                type="submit"
                class="btn btn-primary btn-block"
                [disabled]="loading"
              >
                <span class="spinner" *ngIf="loading" aria-hidden="true"></span>
                {{ loading ? t("common.loading") : t("auth.btnRegister") }}
              </button>
            </form>

            <p class="auth-footer">
              {{ t("auth.hasAccount") }}
              <a routerLink="/login">{{ t("auth.btnLogin") }}</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(LocaleService);

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  form: FormGroup = this.fb.group({
    fullName: ["", [Validators.required, Validators.minLength(2)]],
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required, Validators.minLength(8)]],
  });

  loading = false;
  error = "";
  showPassword = false;

  get fullNameError(): string | null {
    return this.fieldError("fullName", this.t("auth.fullNameLabel"));
  }

  get emailError(): string | null {
    return this.fieldError("email", this.t("auth.emailLabel"));
  }

  get passwordError(): string | null {
    return this.fieldError("password", this.t("auth.passwordLabel"));
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.error = "";

    this.auth.register(this.form.value).subscribe({
      next: (res: AuthResponse) => {
        this.saveSession(res);
        this.loading = false;
        void this.router.navigateByUrl("/dashboard");
      },
      error: (err: { status?: number }) => {
        this.loading = false;
        this.error =
          err?.status === 409 ? this.t("auth.emailExists") : this.t("auth.registerError");
      },
    });
  }

  private saveSession(response: AuthResponse): void {
    this.auth.setToken(response.accessToken);
    this.auth.setRefreshToken(response.refreshToken);
    this.auth.setUser(response.user);
  }

  private fieldError(name: string, label: string): string | null {
    const control = this.form.get(name);
    if (!control || !control.invalid || !control.touched) {
      return null;
    }
    if (control.hasError("required")) {
      return this.t("components.form.required");
    }
    if (control.hasError("email")) {
      return this.t("components.form.emailInvalid");
    }
    if (control.hasError("minlength")) {
      const minLength = control.getError("minlength")?.requiredLength ?? 8;
      return this.t("components.form.minLength", { field: label, min: minLength });
    }
    return null;
  }
}