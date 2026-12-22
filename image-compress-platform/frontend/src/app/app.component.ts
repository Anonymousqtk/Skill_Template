import { Component, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "./core/services/auth.service";
import { LocaleService } from "./core/services/locale.service";
import { Locale } from "./constants/i18n";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="skip-link" href="#main-content">{{ t("common.skip") }}</a>

    @if (showShell()) {
      <header class="topbar">
        <div class="container topbar-inner">
          <a class="brand" [routerLink]="isLoggedIn() ? '/dashboard' : '/login'">
            <span class="brand-mark" aria-hidden="true">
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

          <nav
            class="main-nav"
            id="main-nav"
            [class.open]="menuOpen"
            aria-label="Main navigation"
          >
            <a
              *ngIf="isLoggedIn()"
              routerLink="/upload"
              routerLinkActive="active"
              #uploadLink="routerLinkActive"
              [attr.aria-current]="uploadLink.isActive ? 'page' : null"
              (click)="menuOpen = false"
            >
              {{ t("nav.upload") }}
            </a>
            <a
              *ngIf="isLoggedIn()"
              routerLink="/dashboard"
              routerLinkActive="active"
              #dashboardLink="routerLinkActive"
              [attr.aria-current]="dashboardLink.isActive ? 'page' : null"
              (click)="menuOpen = false"
            >
              {{ t("nav.dashboard") }}
            </a>
            <a
              *ngIf="isLoggedIn() && isAdmin()"
              routerLink="/admin"
              routerLinkActive="active"
              #adminLink="routerLinkActive"
              [attr.aria-current]="adminLink.isActive ? 'page' : null"
              (click)="menuOpen = false"
            >
              {{ t("nav.admin") }}
            </a>
          </nav>

          <div class="topbar-actions">
            <div
              class="locale-switcher"
              role="group"
              [attr.aria-label]="t('common.language')"
            >
              <button
                type="button"
                class="locale-btn"
                [class.active]="locale === 'vi'"
                [attr.aria-pressed]="locale === 'vi'"
                (click)="setLocale('vi')"
              >
                VI
              </button>
              <button
                type="button"
                class="locale-btn"
                [class.active]="locale === 'en'"
                [attr.aria-pressed]="locale === 'en'"
                (click)="setLocale('en')"
              >
                EN
              </button>
            </div>

            <ng-container *ngIf="isLoggedIn(); else guestActions">
              <span class="user-chip">
                <span class="user-avatar" aria-hidden="true">{{ initials() }}</span>
                <span>{{ displayName() }}</span>
              </span>
              <button type="button" class="btn btn-ghost btn-sm" (click)="logout()">
                {{ t("common.logout") }}
              </button>
            </ng-container>

            <ng-template #guestActions>
              <a routerLink="/login" class="btn btn-primary btn-sm">
                {{ t("nav.login") }}
              </a>
            </ng-template>

            <button
              type="button"
              class="menu-toggle"
              (click)="menuOpen = !menuOpen"
              [attr.aria-expanded]="menuOpen"
              aria-controls="main-nav"
              [attr.aria-label]="t('common.menu')"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>
    }

    <main id="main-content" class="page">
      <router-outlet></router-outlet>
    </main>
  `,
})
export class AppComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(LocaleService);

  protected get locale(): Locale {
    return this.i18n.locale;
  }

  protected menuOpen = false;

  protected readonly t = (key: string, params?: Record<string, string | number>) =>
    this.i18n.t(key, params);

  showShell(): boolean {
    const path = this.router.url.split("?")[0];
    return path !== "/login" && path !== "/register";
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  displayName(): string {
    const user = this.auth.getUser();
    return user?.fullName || user?.email || "";
  }

  initials(): string {
    const user = this.auth.getUser();
    if (!user) {
      return "?";
    }
    const name = user.fullName?.trim();
    if (name) {
      return name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
    }
    return (user.email?.charAt(0) ?? "?").toUpperCase();
  }

  setLocale(locale: Locale): void {
    this.i18n.setLocale(locale);
  }

  logout(): void {
    this.auth.logout();
    this.menuOpen = false;
    void this.router.navigateByUrl("/login");
  }
}