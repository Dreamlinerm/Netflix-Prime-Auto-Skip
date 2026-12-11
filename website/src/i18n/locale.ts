import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";
import "@/i18n";
import {
  DEFAULT_LANGUAGE,
  languagePrefix,
  type LanguageCode,
} from "@/i18n/languages";

/** Language of the current page, taken from the URL by StreamingLayout. */
export const LocaleContext = createContext<LanguageCode>(DEFAULT_LANGUAGE);

export function useLocale() {
  const language = useContext(LocaleContext);
  const { t } = useTranslation(undefined, { lng: language });
  const prefix = languagePrefix(language);

  return {
    language,
    t,
    /**
     * Prefixes a site path such as "/install" with the page language. Home
     * pages keep the slash ("/de/"), their URL: "/de" redirects there.
     */
    localePath: (path: string) => `${prefix}${path}`,
  };
}
