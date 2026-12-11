import { useEffect } from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import i18n from "@/i18n";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  isLanguageCode,
  languagePrefix,
  matchLanguage,
  type LanguageCode,
} from "@/i18n/languages";
import { LocaleContext, useLocale } from "@/i18n/locale";
import { pageHead, streamingPages } from "@/pages_streaming/pageMeta";
import { useClientValue } from "@/useClientValue";
import "@/pages_streaming/HomePage.css";

const LANGUAGE_STORAGE_KEY = "streaming-language";

/** Marks the head tags of the current page, including pre-rendered ones. */
const HEAD_TAG_ATTRIBUTE = "data-page-head";

function storedLanguage() {
  try {
    const value = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return value && isLanguageCode(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function storeLanguage(language: LanguageCode) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Without storage the choice only lasts for this page.
  }
}

/** Language the visitor chose before, or else their browser's language. */
function preferredLanguage() {
  return storedLanguage() ?? matchLanguage(navigator.languages ?? []);
}

/** Path of the page without the language prefix, e.g. "/install". */
function pagePath(pathname: string, language: LanguageCode) {
  const path = pathname.slice(languagePrefix(language).length);
  return path.replace(/\/+$/, "") || "/";
}

function StreamingLayout({ language }: { language: LanguageCode }) {
  const { pathname, search, hash } = useLocation();
  const currentPath = pagePath(pathname, language);
  // Not known when pages are pre-rendered: the redirect below happens right
  // after the page hydrates.
  const preferred = useClientValue(preferredLanguage);

  if (language === DEFAULT_LANGUAGE) {
    // "/en/install" asks for English: remember it, then drop the prefix,
    // since English pages have none.
    const explicit = currentPath.match(/^\/en(?=\/|$)(.*)$/);
    if (explicit) {
      storeLanguage(DEFAULT_LANGUAGE);
      return <Navigate to={`${explicit[1] || "/"}${search}${hash}`} replace />;
    }

    // English pages have no prefix: send first-time visitors to their language.
    if (preferred && preferred !== DEFAULT_LANGUAGE) {
      const target = currentPath === "/" ? "" : currentPath;
      return (
        <Navigate
          to={`${languagePrefix(preferred)}${target}${search}${hash}`}
          replace
        />
      );
    }
  }

  return (
    <LocaleContext.Provider value={language}>
      <StreamingFrame currentPath={currentPath} />
    </LocaleContext.Provider>
  );
}

function StreamingFrame({ currentPath }: { currentPath: string }) {
  const { language, t, localePath } = useLocale();
  const navigate = useNavigate();
  const currentPage = streamingPages.find(({ path }) => path === currentPath);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPath]);

  // Title, description, canonical URL, language versions and link previews.
  // Pre-rendered pages already have these tags: they are replaced.
  useEffect(() => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
    const { title, tags } = pageHead(language, currentPage, (key) =>
      i18n.t(key as "nav.home", { lng: language }),
    );
    document.title = title;
    document
      .querySelectorAll(`[${HEAD_TAG_ATTRIBUTE}]`)
      .forEach((element) => element.remove());
    const elements = tags.map(({ element, attributes }) => {
      const tag = document.createElement(element);
      for (const [name, value] of Object.entries(attributes))
        tag.setAttribute(name, value);
      tag.setAttribute(HEAD_TAG_ATTRIBUTE, "");
      return tag;
    });
    document.head.append(...elements);
    return () => elements.forEach((element) => element.remove());
  }, [currentPage, language]);

  const changeLanguage = (code: LanguageCode) => {
    storeLanguage(code);
    const target = currentPath === "/" ? "" : currentPath;
    navigate(`${languagePrefix(code)}${target}` || "/");
  };

  return (
    <div className="bg-base-100 text-base-content">
      <div className="mx-auto flex min-h-screen w-[calc(100%_-_2rem)] max-w-[1200px] flex-col py-6 max-[700px]:w-[calc(100%_-_1.25rem)] max-[700px]:py-3">
        <nav
          className="mx-auto grid min-h-[62px] w-full max-w-[1080px] grid-cols-6 overflow-hidden rounded-2xl bg-base-300 max-[960px]:grid-cols-3"
          aria-label={t("nav.label")}
        >
          {streamingPages.map(({ key, path }) => (
            <Link
              key={path}
              className={`relative flex min-h-[62px] items-center justify-center px-2 py-3 text-center text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-[var(--color-text-secondary)] no-underline transition-colors duration-200 after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:scale-x-[0.7] after:bg-[var(--color-accent)] after:opacity-0 after:content-[''] after:transition-[opacity,transform] after:duration-200 hover:text-[var(--color-accent)] hover:after:scale-x-100 hover:after:opacity-100 motion-reduce:transition-none motion-reduce:after:transition-none max-[960px]:min-h-[50px] max-[960px]:px-0.5 max-[960px]:text-[clamp(0.55rem,2.8vw,0.72rem)] max-[960px]:tracking-normal ${currentPath === path ? "text-[var(--color-accent)] after:scale-x-100 after:opacity-100" : ""}`}
              to={localePath(path)}
              aria-current={currentPath === path ? "page" : undefined}
            >
              {t(`nav.${key}`)}
            </Link>
          ))}
        </nav>
        <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center pt-16 max-[700px]:pt-10">
          <div className="w-full">
            <Outlet />
          </div>
        </main>
      </div>
      <label
        className="fixed right-4 bottom-4 z-50 flex size-12 cursor-pointer items-center justify-center rounded-full bg-base-300 text-[var(--color-text-secondary)] shadow-lg ring-1 ring-base-content/10 transition-colors duration-200 hover:text-[var(--color-accent)] has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-[var(--color-accent)] motion-reduce:transition-none max-[700px]:right-3 max-[700px]:bottom-3"
        title={t("language.label")}
      >
        <TranslateRoundedIcon fontSize="small" aria-hidden="true" />
        {/* Invisible native select on top: icon on the button,
            full language names in the list. */}
        <select
          className="select absolute inset-0 h-full w-full cursor-pointer bg-base-200 text-base-content opacity-0"
          aria-label={t("language.label")}
          value={language}
          onChange={(event) =>
            changeLanguage(event.target.value as LanguageCode)
          }
        >
          {LANGUAGES.map(({ code, label }) => (
            <option key={code} value={code} lang={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default StreamingLayout;
