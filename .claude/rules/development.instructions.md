---
description: Browser-extension development and live Firefox hot-reload testing
paths:
  - "src/**/*"
  - "manifest*.config.ts"
  - "vite*.config.ts"
  - "package.json"
  - "docs/storeDescriptions/**"
  - "docs/ChromeStoreDescriptions/**"
  - "scripts/**"
---

This project is a browser extension. Assume `npm run dev:firefox`, `npm run firefox`, and `npm run firefox-mcp` are already running. Use them directly with the firefox-mcp tools to test the extension and verify hot reload changes; do not start or restart these commands unless they stop or the task explicitly requires setup.

## Build and hot reload

- The `dev:firefox` watcher writes to `dist/firefox`. If the UI does not show a change, compare the timestamp of `dist/firefox/manifest.json` with the edited file: a template error (e.g. an unbalanced tag) leaves the old build in place.
- Quick successive edits can leave new JS next to stale CSS. Touch the edited file to trigger a clean rebuild.
- The watcher only scans `src/components` at startup. A new component renders empty until the watcher restarts, so import it explicitly (`import X from "@/components/X.vue"`).
- `src/types/components.d.ts` is generated. Commit it together with added or removed components and icons.
- Chrome is not part of the watcher. Run `npm run build:chrome` to update `dist/chrome`.

## Testing with firefox-mcp

- Send the first call alone: parallel first calls can race while connecting and fail.
- Check `location.href` before trusting results, since another tab may be selected.
- `select_page` does not work on `moz-extension://` tabs. Open the extension page with `navigate_page` or `new_page` instead. Get the current extension origin from `list_pages`.
- After a rebuild, reload the page. If the tab was discarded, open a new one.
- The popup redirects on load (to Shared Settings or the page of the active streaming service). Wait for that, then set `location.hash`, e.g. `#/action-popup/Netflix`.
- Use iframes of the extension pages to check several pages and window sizes in one screenshot. Set `data-theme` on their `body` to check the light theme.
- Do not change saved settings or the language while testing, or restore them afterwards.

## UI conventions

- `app.vue` of the options page sets the content width once (`advanced-page-container`). Pages must not set their own width.
- Use `SettingItem` for setting rows inside a `setting-group` card, `SettingLabel` for labels and `HelpTip` for tooltips. `SettingItem` with `compact` is the popup variant. The components in `shared-pages` are used by both popup and options page.
- Put element styles (`h1`, `p`, ...) in a CSS layer. Unlayered rules override Tailwind utilities.
- Use theme colors (`base-content/10`, `base-200`) instead of `white/10` or fixed colors, so the light theme works.
- Keep every popup page below 600px, the browser limit. The longest is Shared Settings (594px).
- The popup needs `min-height: 0` on `html, body, #app`. Otherwise Chrome never shrinks it again after a tall page.
- Labels vary a lot between languages. Check the longest ones: German, Polish, French and Brazilian Portuguese.

## Store descriptions

- Edit only `docs/storeDescriptions/<lang>.md` (Firefox, Markdown lists). Then run `npm run copyDocsFtoC` (`scripts/copyDocsFtoC.ts`): it writes `docs/ChromeStoreDescriptions` with `•` bullets and copies `en.md` into the README between `<!-- description -->` and `<!-- descriptionEnd -->`. Do not edit those by hand.
- `npm run amoDescriptions` compares them with the Firefox listing (needs `AMO_API_KEY`/`AMO_API_SECRET` in `.env`); add `-- --send` to upload. Chrome and Edge have no API for listing texts: paste `docs/ChromeStoreDescriptions` there.
- For a new language, also add it to the language table in the README, and its AMO locale to `scripts/amoDescriptions.ts`.
- The Chrome Web Store rejects listings for keyword spam ("Yellow Argon"). Do not list streaming services in running text such as the intro or the disclaimer. A plain list of the supported services was rejected too. Per-service feature sections are fine: every service has one under the platform-specific features, with "None" if it has no own features.
- The extension name already contains Netflix, Disney+ and Prime Video. Do not repeat them in `extensionDescription` (`src/locales`), which must stay under 132 characters, Chrome's limit.

## Checks

- Run `npx prettier --check` and `npx eslint` on changed files.
## Android TV app (`android-app/`)

- The app runs the content scripts from `src/content-script` in a WebView. `npm run build:android` bundles them into `android-app/app/src/main/assets/extension` (generated, not committed), with the shims in `src/android/` in place of `webextension-polyfill` and `webext-bridge`. Content scripts must not use other extension APIs without adding them to the shims.
- Gradle runs that script before each build. Build with `./gradlew assembleDebug` in `android-app/` (JDK 17+), and test on the `Television_1080p` emulator with `adb`. See `android-app/README.md`.
- The emulator holds the streaming accounts the user signed in to. Never start it with `-no-snapshot-save` (or `-wipe-data`): its state, including those sign-ins, must be saved when it closes. Start it with `emulator -avd Television_1080p -no-boot-anim`.

## Website (`website/`)

- `website/` is the separate React website streaming.krebber.dev, with its own `package.json`, ESLint and Prettier config. Run its commands inside `website/`; the root tooling ignores it.
- Cloudflare Workers Builds deploys it (Worker `streaming-krebber-dev`, root directory `website`).
