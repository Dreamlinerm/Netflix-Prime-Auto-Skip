import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@/index.css";
import "@/i18n";
import App from "@/App";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Built pages contain the rendered page (scripts/prerender.ts); the dev
// server and 404.html have an empty root.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
