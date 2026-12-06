import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE, LANGUAGES } from "@/i18n/languages";
import en from "@/i18n/locales/en.json";

const localeFiles = import.meta.glob<typeof en>("./locales/*.json", {
  eager: true,
  import: "default",
});

export const resources = Object.fromEntries(
  LANGUAGES.map(({ code }) => {
    const translation = localeFiles[`./locales/${code}.json`];
    if (!translation) throw new Error(`Missing translation file for ${code}`);
    return [code, { translation }];
  }),
);

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map(({ code }) => code),
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
