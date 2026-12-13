# vite-vue3-browser-extension-v3

## Directory Structure

```bash
.
├── .translations           # auto-generated translation files
│   ├── deepl.EN.json       # English input for translation script
├── dist                    # Built extension files
│   ├── chrome              # Chrome-specific build
│   └── firefox             # Firefox-specific build
├── docs                    # documentation
│   ├── ChromeStoreDescriptions # Chrome store descriptions
│   ├── storeDescriptions   # Firefox store descriptions
│   ├── HtmlButtons         # Some downloaded html buttons
│   ├── icon                # copy of used icons and logos
│   ├── Logos               # Images used in Readme
│   ├── Screenshots         # Screenshots of the extension
├── graph                   # chrome and firefox user statistics
├── scripts                 # Build/dev scripts
├── src                     # Source code
│   ├── assets              # Global assets (images, styles)
│   ├── background          # Extension background script
│   ├── components          # Shared Vue components
│   ├── composables         # Vue composables/hooks
│   ├── content-script      # Content scripts injected into pages
│   ├── locales             # i18n translation files
│   ├── stores              # Pinia stores
│   ├── types               # TypeScript type definitions
│   ├── ui                  # UI pages
│   │   ├── action-popup    # Browser toolbar popup
│   │   ├── options-page    # Extension options
│   └── utils               # Shared utilities
├── manifest.config.ts      # Base manifest configuration
├── vite.config.ts          # Base Vite configuration
├── tailwind.config.cjs     # Tailwind CSS configuration
└── package.json            # Project dependencies and scripts
```

### Environment variables

Create .env file in the root of the project with the following content:

```
DEEPL_API_KEY=...
TMDB_TOKEN=...
```

### Author Commands

- `npm run transDeepL` translate .translation/deepl.EN.json and output them into the locales files directly
- `npm run hours` calculate the hours spent on the project
- `npm run copyDocsFtoC` copy the docs from the firefox folder to the chrome folder
- `web-ext sign --channel listed --api-key $env:AMO_JWT_ISSUER --api-secret $env:AMO_JWT_SECRET` sign the extension for release.
- `web-ext sign --channel unlisted --api-key %AMO_JWT_ISSUER% --api-secret %AMO_JWT_SECRET%` sign the extension for unlisted release.

### Releasing

1. Raise `version` in `package.json` and add a `# <version>` section to `CHANGELOG.md`, then commit.
2. Tag the commit and push the tag: `git tag v1.1.114 && git push origin v1.1.114`.
3. The "Extension release" workflow (`.github/workflows/extension-release.yml`) runs the tests, builds `chrome-<version>.zip` and `firefox-<version>.zip` and creates the release with the changelog section as notes. It needs the repository secrets `TMDB_TOKEN` and `MAL_CLIENT_ID`.

### Firefox review:

Firefox reviewers install instructions:

- `npm install` install all required packages
- `npm run build:firefox` build firefox zip file for release.

## Development tools

### Vite Plugins

- [`unplugin-vue-router`](https://github.com/posva/unplugin-vue-router) - File system based route generator for Vite
- [`unplugin-auto-import`](https://github.com/antfu/unplugin-auto-import) - Directly use `browser` and Vue Composition API without importing
- [`unplugin-vue-components`](https://github.com/antfu/vite-plugin-components) - components auto import
- [`unplugin-icons`](https://github.com/antfu/unplugin-icons) - icons as components
- [`@intlify/unplugin-vue-i18n`](https://github.com/intlify/bundle-tools/tree/main/packages/unplugin-vue-i18n) - unplugin for Vue I18n

### Vue Plugins

- [Pinia](https://pinia.vuejs.org/) - Intuitive, type safe, light and flexible Store for Vue
- [VueUse](https://github.com/antfu/vueuse) - collection of useful composition APIs
- [Vue-i18n](https://kazupon.github.io/vue-i18n/) - Internationalization plugin for Vue.js

### Plugins

- [Marked](https://github.com/markedjs/marked) - A markdown parser and compiler. Used for CHANGELOG.md to show in Update page

### UI Frameworks

- [tailwindcss](https://tailwindcss.com) - A utility-first CSS framework
- [daisyUI](https://daisyui.com/) - The most popular component library for Tailwind CSS

### WebExtension Libraries

- [`webext-bridge`](https://github.com/zikaari/webext-bridge) - effortlessly communication between contexts
- [`webextension-polyfill`](https://github.com/mozilla/webextension-polyfill) - A lightweight polyfill library for Promise-based WebExtension APIs in Chrome

### Coding Style

- [TypeScript](https://www.typescriptlang.org/) - Typed JavaScript at Any Scale
- [ESLint](https://eslint.org/) - Linting utility for JavaScript and JSX
- [Prettier](https://prettier.io/) - Code formatter
- Use Composition API with [`<script setup>` SFC syntax](https://github.com/vuejs/rfcs/pull/227)
- Use Composition API with [`setup` SFC syntax](https://pinia.vuejs.org/cookbook/composables.html#Setup-Stores) in Pinia stores

### Browser Related Configurations

- `manifest.config.ts` - Base extension manifest with common configuration
- `manifest.chrome.config.ts` - Chrome/ chromium based browsers specific manifest
- `manifest.firefox.config.ts` - Firefox spefic manifest
- `vite.config.ts` - Base vite configuration
- `vite.chrome.config.ts` - Chrome/ chromium based browsers specific vite configuration
- `vite.firefox.config.ts` - Firefox specific vite configuration


### Amazon new UI Language Support:

Deutsch
English
Français
Español
Español Latinoamérica
Português (Brasil)
Português (Portugal)
日本語
한국어
Italiano
Polski
Nederlands

### not supported yet:

简体中文
繁體中文
हिन्दी
العربية
Bahasa Indonesia
Русский
Bahasa Melayu
తెలుగు
Türkçe
தமிழ்
Wikang Filipino
ไทย
Română
Svenska
Magyar
Čeština
Ελληνικά
עברית
Dansk
Norsk
Suomi