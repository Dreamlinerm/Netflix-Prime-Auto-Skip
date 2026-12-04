# Store screenshots

Each `*.html` file here is one 1280x800 store image. `Platforms.html` uses the logos in `docs/Logos`.
`npm run screenshots` renders all of them to `docs/Screenshots/<name>.png` with Microsoft Edge (or Chrome).
Render only some with `npm run screenshots -- "Platforms" "Upcoming Air Times"`.

- **Title:** the `<h1>` text.
- **Picture:** the `<img>` in `.shot`, taken from `raw/`. Replace a raw PNG and render again to update an image.
- **Crop:** `--crop-x`, `--crop-y`, `--crop-w`, `--crop-h` on `.shot`, in pixels of the raw image. The crop is scaled to fit below the title; set `--scale` to override.
- **Shared style:** `store.css` (background, title font and position, corner radius, border).

Open a template in a browser to preview it while editing.

Raw captures of the extension pages are taken at 2x, so they stay sharp when scaled. Netflix and Crunchyroll captures are full 1920px window screenshots, cropped in their templates.
