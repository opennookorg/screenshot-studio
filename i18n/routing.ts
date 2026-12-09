import { defineRouting } from "next-intl/routing";

export const locales = ["en"] as const;

/** Previously exposed untranslated locale prefixes, now 301-redirected to English canonical URLs. */
export const retiredLocales = [
  "es",
  "fr",
  "de",
  "ja",
  "pt",
  "ko",
  "zh",
] as const;

export const allKnownLocales = [...locales, ...retiredLocales] as const;

export type Locale = (typeof locales)[number];

export const localeNames: Record<Locale, string> = {
  en: "English",
};

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeCookie: false,
});
