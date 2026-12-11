# Website

The website of the extension, [streaming.krebber.dev](https://streaming.krebber.dev).
React, Vite, Tailwind and daisyUI, served as static files by a Cloudflare Worker
(`wrangler.jsonc`). It has its own `package.json`: run every command in this folder.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/, with one pre-rendered HTML file per page and language
npm test
```

## Deployment

Cloudflare Workers Builds deploys the `streaming-krebber-dev` Worker on every push
to `main` that changes this folder:

- Root directory: `website`
- Build command: `npm run build`, deploy command: `npx wrangler deploy`
- Build watch paths: include `website/*`

## Pages and languages

`scripts/prerender.ts` writes every page into static HTML files: the rendered
page (`src/entry-server.tsx`) and its title, description, canonical URL and link
preview tags (`src/pages_streaming/pageMeta.ts`), because search engines and link
previews may not run JavaScript. The browser hydrates the page (`src/main.tsx`).
Values only the browser knows, such as the user agent, come from `useClientValue`,
so the first render matches the HTML. The languages are the same as the
extension's (`src/i18n/languages.ts`); their texts are in `src/i18n/locales`.

## Sitemap

`public/sitemap.xml` is generated from the routes in `src/siteRoutes.ts` by
`npm run dev` and `npm run build`.

## Statistics data

The statistics page imports JSON files from `src/assets/data`. To regenerate the
Chrome and Edge JSON files from their CSV exports, run `npm run convert:statistics`
with Node.js 22.6 or newer. This overwrites those five JSON files; Firefox JSON
is downloaded directly in this format.
