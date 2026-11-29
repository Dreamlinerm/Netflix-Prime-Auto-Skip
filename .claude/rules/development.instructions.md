---
description: Browser-extension development and live Firefox hot-reload testing
paths:
  - "src/**/*"
  - "manifest*.config.ts"
  - "vite*.config.ts"
  - "package.json"
---

This project is a browser extension. Assume `npm run dev:firefox`, `npm run firefox`, and `npm run firefox-mcp` are already running. Use them directly with the firefox-mcp tools to test the extension and verify hot reload changes; do not start or restart these commands unless they stop or the task explicitly requires setup.