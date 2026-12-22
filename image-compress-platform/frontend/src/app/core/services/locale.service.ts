import { Injectable } from "@angular/core";
import { Locale, t } from "../../constants/i18n";

@Injectable({ providedIn: "root" })
export class LocaleService {
  locale: Locale = this.readLocale();

  t(key: string, params?: Record<string, string | number>): string {
    return t(this.locale, key, params);
  }

  setLocale(locale: Locale): void {
    this.locale = locale;
    localStorage.setItem("locale", locale);
  }

  private readLocale(): Locale {
    const saved = localStorage.getItem("locale");
    return saved === "en" || saved === "vi" ? saved : "vi";
  }
}