// Writes one HTML file per page and language into dist, with the rendered
// page in the body and the title, description, canonical URL and link preview
// tags in the head. Search engines and link previews (Discord, WhatsApp,
// X, ...) then see the page without running JavaScript; the browser hydrates
// it (src/main.tsx). The page is rendered by dist-ssr/entry-server.js, the
// server build of src/entry-server.tsx (`npm run build` makes both).
//
// Files (the Cloudflare Worker assets serve /install from install.html and
// /de/ from de/index.html):
//   /            → index.html
//   /install     → install.html
//   /de/         → de/index.html
//   /de/install  → de/install.html
//
// It also writes 404.html, which the assets serve with status 404 for every
// path without a file (wrangler.jsonc). It is the plain index.html: the app
// renders the not found page.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  languagePrefix,
  type LanguageCode,
} from "../src/i18n/languages.ts";
import { pageHead, streamingPages } from "../src/pages_streaming/pageMeta.ts";

const { render } = (await import(
  new URL("../dist-ssr/entry-server.js", import.meta.url).href
)) as { render: (url: string) => Promise<string> };

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(root, "dist");
const template = await readFile(resolve(dist, "index.html"), "utf8");

type Messages = { [key: string]: string | Messages };

async function loadMessages(language: LanguageCode) {
  const file = resolve(root, `src/i18n/locales/${language}.json`);
  return JSON.parse(await readFile(file, "utf8")) as Messages;
}

function lookup(messages: Messages, key: string) {
  let value: string | Messages | undefined = messages;
  for (const part of key.split(".")) {
    value = typeof value === "object" ? value[part] : undefined;
  }
  return typeof value === "string" ? value : undefined;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function replaceOnce(html: string, search: RegExp, replacement: string) {
  if (!search.test(html)) throw new Error(`index.html has no ${search}`);
  // A function, so "$" in the replacement isn't read as a pattern.
  return html.replace(search, () => replacement);
}

function outputFile(language: LanguageCode, path: string) {
  const prefix = language === DEFAULT_LANGUAGE ? "" : `${language}/`;
  if (path === "/") return `${prefix}index.html`;
  return `${prefix}${path.slice(1)}.html`;
}

const english = await loadMessages(DEFAULT_LANGUAGE);
let count = 0;

for (const { code } of LANGUAGES) {
  const messages = await loadMessages(code);
  const translate = (key: string) => {
    const value = lookup(messages, key) ?? lookup(english, key);
    if (value === undefined) throw new Error(`Missing text ${key}`);
    return value;
  };

  for (const page of streamingPages) {
    const { title, tags } = pageHead(code, page, translate);
    const head = tags
      .map(({ element, attributes }) => {
        const list = Object.entries(attributes)
          .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
          .join(" ");
        return `  <${element} ${list} data-page-head />`;
      })
      .join("\n");

    let html = replaceOnce(
      template,
      /<html lang="[^"]*">/,
      `<html lang="${code}">`,
    );
    html = replaceOnce(
      html,
      /<title>[^<]*<\/title>/,
      `<title>${escapeHtml(title)}</title>\n${head}`,
    );
    const url = `${languagePrefix(code)}${page.path === "/" ? "/" : page.path}`;
    html = replaceOnce(
      html,
      /<div id="root"><\/div>/,
      `<div id="root">${await render(url)}</div>`,
    );

    const file = resolve(dist, outputFile(code, page.path));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
    count++;
  }
}

await writeFile(resolve(dist, "404.html"), template);

console.log(`Pre-rendered ${count} pages.`);
