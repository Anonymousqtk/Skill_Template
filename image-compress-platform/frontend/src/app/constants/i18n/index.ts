import vi from "./vi";
import en from "./en";

export type Locale = "vi" | "en";

export const messages: Record<Locale, object> = {
  vi,
  en,
};

export type Messages = typeof vi;

export function t<K extends string>(
  locale: Locale,
  key: K,
  params?: Record<string, string | number>
): string {
  const segments = key.split(".");
  let value: any = messages[locale];
  for (const segment of segments) {
    value = value?.[segment];
    if (value == null) return key;
  }
  if (typeof value !== "string") return key;
  if (params) {
    return value.replace(/\{(\w+)\}/g, (_, match) =>
      String(params?.[match] ?? `{${match}}`)
    );
  }
  return value;
}

export function useT(locale: Locale = "vi") {
  return (key: string, params?: Record<string, string | number>) =>
    t(locale, key, params);
}
