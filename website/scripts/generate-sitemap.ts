import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { STREAMING_ORIGIN, STREAMING_ROUTE_PATHS } from "../src/siteRoutes.ts";
import { LANGUAGES, languagePrefix } from "../src/i18n/languages.ts";

const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

type SitemapEntry = { url: string; alternates?: [string, string][] };

function createSitemap(entries: SitemapEntry[]) {
  const urls = entries
    .map(({ url, alternates = [] }) =>
      [
        "  <url>",
        `    <loc>${escapeXml(url)}</loc>`,
        ...alternates.map(
          ([language, href]) =>
            `    <xhtml:link rel="alternate" hreflang="${language}" href="${escapeXml(href)}"/>`,
        ),
        "  </url>",
      ].join("\n"),
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

// Every page in every language, each listing all its language versions.
const streamingPages = ["", ...Object.values(STREAMING_ROUTE_PATHS)];
const streamingUrls: SitemapEntry[] = streamingPages.flatMap((page) => {
  const urlFor = (code: (typeof LANGUAGES)[number]["code"]) =>
    `${STREAMING_ORIGIN}${languagePrefix(code)}/${page}`;
  const alternates: [string, string][] = [
    ...LANGUAGES.map(({ code }): [string, string] => [code, urlFor(code)]),
    ["x-default", urlFor("en")],
  ];
  return LANGUAGES.map(({ code }) => ({ url: urlFor(code), alternates }));
});

await writeFile(
  resolve(publicDirectory, "sitemap.xml"),
  createSitemap(streamingUrls),
);
