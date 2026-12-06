// Head tags of the streaming pages: added by StreamingLayout in the browser
// and written into static HTML by scripts/prerender.ts, so link previews that
// don't run JavaScript see them too. Relative imports with extensions, so
// Node can load this file.
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  languagePrefix,
  type LanguageCode,
} from "../i18n/languages.ts";
import { STREAMING_ORIGIN } from "../siteRoutes.ts";

export const streamingPages = [
  { key: "home", path: "/", description: "home.metaDescription" },
  { key: "install", path: "/install", description: "install.subtitle" },
  { key: "help", path: "/help", description: "help.subtitle" },
  { key: "faq", path: "/faq", description: "faq.subtitle" },
  {
    key: "statistics",
    path: "/statistics",
    description: "statistics.description",
  },
  { key: "donate", path: "/donate", description: "donate.subtitle" },
] as const;

export type StreamingPage = (typeof streamingPages)[number];

/** Open Graph locales (language_TERRITORY). */
const ogLocales: Record<LanguageCode, string> = {
  en: "en_US",
  de: "de_DE",
  es: "es_ES",
  fr: "fr_FR",
  "pt-BR": "pt_BR",
  ja: "ja_JP",
  ko: "ko_KR",
  it: "it_IT",
  pl: "pl_PL",
  pt: "pt_PT",
  sv: "sv_SE",
  tr: "tr_TR",
  "zh-CN": "zh_CN",
  "zh-TW": "zh_TW",
};

export type HeadTag = {
  element: "meta" | "link";
  attributes: Record<string, string>;
};

/** Full URL of a page, e.g. https://streaming.krebber.dev/de/install. */
export function streamingUrl(language: LanguageCode, path: string) {
  return `${STREAMING_ORIGIN}${languagePrefix(language)}${path === "/" ? "/" : path}`;
}

/**
 * Title and head tags of a page. Without `page` (unknown paths) only the
 * not-found title and description, and no canonical URL.
 */
export function pageHead(
  language: LanguageCode,
  page: StreamingPage | undefined,
  translate: (key: string) => string,
) {
  const title =
    page?.key === "home"
      ? "Streaming enhanced"
      : `${translate(page ? `nav.${page.key}` : "notFound.title")} | Streaming enhanced`;
  const description = translate(page ? page.description : "notFound.subtitle");
  const meta = (attribute: string, key: string, content: string): HeadTag => ({
    element: "meta",
    attributes: { [attribute]: key, content },
  });

  const tags: HeadTag[] = [
    meta("name", "description", description),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", "Streaming enhanced"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    // Made from scripts/preview-card.html. Renamed on every change: link
    // previews (WhatsApp, Facebook) cache images by URL.
    meta("property", "og:image", `${STREAMING_ORIGIN}/streaming-card.jpg`),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:locale", ogLocales[language]),
    meta("name", "twitter:card", "summary_large_image"),
  ];

  if (page) {
    const url = streamingUrl(language, page.path);
    tags.push(
      meta("property", "og:url", url),
      { element: "link", attributes: { rel: "canonical", href: url } },
      // The other language versions of this page.
      ...[
        ...LANGUAGES.map(({ code }) => [code, code] as const),
        ["x-default", DEFAULT_LANGUAGE] as const,
      ].map(([hreflang, code]): HeadTag => ({
        element: "link",
        attributes: {
          rel: "alternate",
          hreflang,
          href: streamingUrl(code, page.path),
        },
      })),
    );
  }

  return { title, tags };
}
