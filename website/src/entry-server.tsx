// Renders a page to HTML at build time, for scripts/prerender.ts. Built with
// `vite build --ssr` into dist-ssr; the browser hydrates the result (main.tsx).
import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import { AppRoutes } from "@/App";

/** HTML of the app at `url`, e.g. "/de/install", once lazy pages loaded. */
export async function render(url: string) {
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </StrictMode>,
  );
  return new Response(prelude).text();
}
