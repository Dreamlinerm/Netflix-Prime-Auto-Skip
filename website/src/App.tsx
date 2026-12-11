import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import DonatePage from "@/pages_streaming/DonatePage";
import FaqPage from "@/pages_streaming/FaqPage";
import HelpPage from "@/pages_streaming/HelpPage";
import StreamingHomePage from "@/pages_streaming/HomePage";
import InstallPage from "@/pages_streaming/InstallPage";
import NotFoundPage from "@/pages_streaming/NotFoundPage";
import StreamingLayout from "@/pages_streaming/StreamingLayout";
import { STREAMING_ROUTE_PATHS } from "@/siteRoutes";
import { LANGUAGES, languagePrefix } from "@/i18n/languages";
import { useLocale } from "@/i18n/locale";

const StatisticsPage = lazy(() => import("@/pages_streaming/StatisticsPage"));

function StatisticsLoading() {
  const { t } = useLocale();
  return <p role="status">{t("statistics.loading")}</p>;
}

/** The routes, shared by the browser and scripts/prerender.ts. */
export function AppRoutes() {
  return (
    <Routes>
      {LANGUAGES.map(({ code }) => (
        <Route
          key={code}
          path={languagePrefix(code) || "/"}
          element={<StreamingLayout language={code} />}
        >
          <Route index element={<StreamingHomePage />} />
          <Route
            path={STREAMING_ROUTE_PATHS.install}
            element={<InstallPage />}
          />
          <Route path={STREAMING_ROUTE_PATHS.help} element={<HelpPage />} />
          <Route path={STREAMING_ROUTE_PATHS.faq} element={<FaqPage />} />
          <Route
            path={STREAMING_ROUTE_PATHS.statistics}
            element={
              <Suspense fallback={<StatisticsLoading />}>
                <StatisticsPage />
              </Suspense>
            }
          />
          <Route path={STREAMING_ROUTE_PATHS.donate} element={<DonatePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      ))}
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
