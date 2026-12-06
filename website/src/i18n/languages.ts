// Kept free of imports so scripts/generate-sitemap.ts can load it with Node.
// The same languages as the extension (PrimeSkip/src/locales).

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "it", label: "Italiano" },
  { code: "pl", label: "Polski" },
  { code: "pt", label: "Português (Portugal)" },
  { code: "sv", label: "Svenska" },
  { code: "tr", label: "Türkçe" },
  { code: "zh-CN", label: "简体中文" },
  { code: "zh-TW", label: "繁體中文" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

/** URL prefix of a language: "" for English, "/de" for German. */
export function languagePrefix(language: LanguageCode) {
  return language === DEFAULT_LANGUAGE ? "" : `/${language}`;
}

export function isLanguageCode(value: string): value is LanguageCode {
  return LANGUAGES.some(({ code }) => code === value);
}

/** Best supported language for a list of browser languages, if any. */
export function matchLanguage(
  preferred: readonly string[],
): LanguageCode | undefined {
  for (const tag of preferred) {
    const lower = tag.toLowerCase();
    const exact = LANGUAGES.find(({ code }) => code.toLowerCase() === lower);
    if (exact) return exact.code;

    const [base, ...subtags] = lower.split("-");
    // Traditional Chinese for Taiwan, Hong Kong and Macau, Simplified otherwise.
    if (base === "zh") {
      const traditional = subtags.some((subtag) =>
        ["hant", "tw", "hk", "mo"].includes(subtag),
      );
      return traditional ? "zh-TW" : "zh-CN";
    }
    // "pt" and other Portuguese variants get the European version.
    if (isLanguageCode(base)) return base;
  }
  return undefined;
}
