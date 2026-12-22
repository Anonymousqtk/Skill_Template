import { Component, OnInit, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { HttpClient, HttpParams } from "@angular/common/http";
import { LocaleService } from "../../../core/services/locale.service";
import { environment } from "../../../../environments/environment";
import { User } from "../../../core/models/user.model";
import { ConfirmDialogComponent } from "../../../shared/confirm-dialog.component";

type Role = "USER" | "ADMIN";

@Component({
  selector: "app-admin-dashboard",
  standalone: true,
  imports: [CommonModule, ConfirmDialogComponent],
  template: `
    <div class="container">
      <div class="page-header">
        <div>
          <h1>{{ t("admin.title") }}</h1>
          <p>{{ t("admin.subtitle") }}</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="search">
          <span class="search__icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <input
            class="input input-sm"
            type="search"
            [value]="search"
            (input)="search = $any($event.target).value"
            [attr.aria-label]="t('admin.searchPlaceholder')"
            [placeholder]="t('admin.searchPlaceholder')"
          />
        </div>
        <span class="text-muted small">{{ filteredUsers.length }} / {{ users.length }}</span>
      </div>

      <div class="alert alert-error" role="alert" *ngIf="error">
        <span>{{ error }}</span>
        <button type="button" class="btn btn-ghost btn-sm" (click)="load()">
          {{ t("common.retry") }}
        </button>
      </div>

      <div class="alert alert-success" role="status" *ngIf="success">
        {{ success }}
      </div>

      <ng-container *ngIf="loading; else content">
        <div class="card table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>{{ t("admin.fullName") }}</th>
                <th>{{ t("admin.role") }}</th>
                <th>{{ t("admin.createdAt") }}</th>
                <th>{{ t("admin.changeRole") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let _ of [1, 2, 3, 4, 5]">
                <td><div class="skeleton skeleton-line" style="width: 60%"></div></td>
                <td><div class="skeleton skeleton-line" style="width: 80px"></div></td>
                <td><div class="skeleton skeleton-line" style="width: 120px"></div></td>
                <td><div class="skeleton skeleton-line" style="width: 100px"></div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>

      <ng-template #content>
        <ng-container *ngIf="filteredUsers.length > 0; else empty">
          <div class="card table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>{{ t("admin.fullName") }}</th>
                  <th>{{ t("admin.role") }}</th>
                  <th>{{ t("admin.createdAt") }}</th>
                  <th>{{ t("admin.changeRole") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let user of filteredUsers">
                  <td data-label="{{ t('admin.fullName') }}">
                    <div class="user-cell">
                      <span class="user-avatar" aria-hidden="true">
                        {{ initials(user.fullName || user.email) }}
                      </span>
                      <span>
                        <span class="table-cell-strong">{{ user.fullName || "—" }}</span>
                        <span class="table-cell-meta">{{ user.email }}</span>
                      </span>
                    </div>
                  </td>
                  <td data-label="{{ t('admin.role') }}">
                    <span
                      class="badge"
                      [class.badge-info]="user.role === 'ADMIN'"
                      [class.badge-neutral]="user.role !== 'ADMIN'"
                    >
                      {{ user.role === "ADMIN" ? t("admin.roleAdmin") : t("admin.roleUser") }}
                    </span>
                  </td>
                  <td data-label="{{ t('admin.createdAt') }}">
                    {{ formatDate(user.createdAt) }}
                  </td>
                  <td data-label="{{ t('admin.changeRole') }}">
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      (click)="askRoleChange(user)"
                    >
                      {{
                        user.role === "ADMIN"
                          ? t("admin.roleUser")
                          : t("admin.roleAdmin")
                      }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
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
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
                <path d="M16 5.5a3 3 0 0 1 0 5.8" />
                <path d="M18 20c0-2.5-1.3-4.7-3.5-5.7" />
              </svg>
            </div>
            <h3>{{ search ? t("admin.noUsersSearch") : t("admin.noUsers") }}</h3>
            <p>{{ t("admin.noUsersSubtitle") }}</p>
            <button
              *ngIf="search"
              type="button"
              class="btn btn-secondary"
              (click)="search = ''"
            >
              {{ t("common.clearSearch") }}
            </button>
          </div>
        </ng-template>
      </ng-template>
    </div>

    <app-confirm-dialog
      *ngIf="pendingUser as target"
      [title]="t('admin.changeRole')"
      [message]="roleChangeMessage(target, pendingRole)"
      [confirmText]="t('common.confirm')"
      [cancelText]="t('common.cancel')"
      (confirmed)="onRoleConfirmed()"
      (cancelled)="pendingUser = null"
    ></app-confirm-dialog>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(LocaleService);

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  users: User[] = [];
  loading = false;
  error = "";
  success = "";
  search = "";
  pendingUser: User | null = null;
  pendingRole: Role | null = null;

  ngOnInit(): void {
    this.load();
  }

  get filteredUsers(): User[] {
    const term = this.search.trim().toLowerCase();
    if (!term) {
      return this.users;
    }
    return this.users.filter(
      (user) =>
        user.email.toLowerCase().includes(term) ||
        (user.fullName ?? "").toLowerCase().includes(term)
    );
  }

  load(): void {
    this.loading = true;
    this.error = "";

    this.http
      .get<User[]>(`${environment.apiBaseUrl}/admin/users`)
      .subscribe({
        next: (users) => {
          this.users = users;
          this.loading = false;
        },
        error: () => {
          this.error = this.t("admin.loadFailed");
          this.loading = false;
        },
      });
  }

  askRoleChange(user: User): void {
    this.pendingUser = user;
    this.pendingRole = user.role === "ADMIN" ? "USER" : "ADMIN";
  }

  onRoleConfirmed(): void {
    const target = this.pendingUser;
    const role = this.pendingRole;
    this.pendingUser = null;
    this.pendingRole = null;
    if (!target || !role) {
      return;
    }

    this.http
      .put<User>(`${environment.apiBaseUrl}/admin/users/${target.id}/role`, null, {
        params: new HttpParams().set("role", role),
      })
      .subscribe({
        next: (updated) => {
          target.role = updated.role;
          this.success = this.t("messages.success.roleUpdated");
        },
        error: () => {
          this.error = this.t("admin.roleUpdateFailed");
        },
      });
  }

  roleChangeMessage(user: User, role: Role | null): string {
    if (!role) {
      return "";
    }
    const current = user.role === "ADMIN" ? this.t("admin.roleAdmin") : this.t("admin.roleUser");
    const next = role === "ADMIN" ? this.t("admin.roleAdmin") : this.t("admin.roleUser");
    return `${user.fullName || user.email} · ${current} → ${next}`;
  }

  initials(value: string): string {
    const name = value?.trim();
    if (!name) {
      return "?";
    }
    if (name.includes("@")) {
      return name.charAt(0).toUpperCase();
    }
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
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