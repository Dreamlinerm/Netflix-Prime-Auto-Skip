import streamingEnhancedImage from "@/assets/Logo/NetflixAmazon Auto-Skip.svg";
import netflixRatingsScreenshot from "@/assets/screenshots/netflix-ratings.jpg";
import crunchyrollLogo from "@/assets/streaming-services/crunchyroll.svg";
import netflixLogo from "@/assets/streaming-services/netflix.svg";
import primeVideoLogo from "@/assets/streaming-services/prime-video.svg";
import {
  detectStore,
  firefoxRating,
  repositoryUrl,
  serviceLogos,
  userCount,
} from "@/pages_streaming/StreamingData";
import AccountCircleRoundedIcon from "@mui/icons-material/AccountCircleRounded";
import AndroidRoundedIcon from "@mui/icons-material/AndroidRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DownloadIcon from "@mui/icons-material/Download";
import FastForwardRoundedIcon from "@mui/icons-material/FastForwardRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/locale";
import { useClientValue } from "@/useClientValue";

const features = [
  { key: "ads", Icon: BlockRoundedIcon },
  { key: "introsCredits", Icon: FastForwardRoundedIcon },
  { key: "ratings", Icon: StarRoundedIcon },
  { key: "profile", Icon: AccountCircleRoundedIcon },
  { key: "speed", Icon: SpeedRoundedIcon },
] as const;

const serviceExtras = [
  {
    key: "netflix",
    name: "Netflix",
    logo: netflixLogo,
    items: [
      "home.services.netflix.stillWatching",
      "home.services.netflix.games",
    ],
  },
  {
    key: "prime",
    name: "Prime Video",
    logo: primeVideoLogo,
    items: [
      "home.services.prime.audio",
      "home.services.prime.paid",
      "home.services.prime.xray",
      "home.services.prime.blur",
    ],
  },
  {
    key: "crunchyroll",
    name: "Crunchyroll",
    logo: crunchyrollLogo,
    items: [
      "home.services.crunchyroll.calendar",
      "home.services.crunchyroll.fullWindow",
    ],
  },
] as const;

const sectionHeading =
  "m-0 text-center text-[clamp(1.6rem,3.5vw,2.1rem)] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--color-text-heading)]";
const card =
  "rounded-lg border border-[var(--color-border)] bg-[var(--color-base-200)]";

function InstallButton() {
  const { t, localePath } = useLocale();
  // The pre-rendered page links to the install page for every browser.
  const store = useClientValue(detectStore);
  const className =
    "streaming-button min-h-12 bg-[var(--color-accent)] px-6 py-3 text-[1.05rem] tracking-[0.08em] hover:bg-[var(--color-accent-hover)]";

  if (!store) {
    return (
      <Link className={className} to={localePath("/install")}>
        <DownloadIcon fontSize="small" aria-hidden="true" /> {t("home.install")}
      </Link>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <a
        className={className}
        href={store.href}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          className="size-6 shrink-0 object-contain"
          src={store.logo}
          alt=""
        />
        {t("home.installFor", { browser: store.name })}
      </a>
      <Link
        className="mt-3 text-[0.9rem] text-[var(--color-neutral-content)] underline underline-offset-[3px] hover:text-[var(--color-accent)]"
        to={localePath("/install")}
      >
        {t("home.otherBrowsers")}
      </Link>
    </div>
  );
}

/** Current Firefox Add-ons rating, or the stored value until it loads. */
function useFirefoxRating() {
  const [average, setAverage] = useState(firefoxRating.average);

  useEffect(() => {
    const controller = new AbortController();
    fetch(firefoxRating.apiUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok)
          throw new Error(`Rating request failed: ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        const value =
          typeof data === "object" &&
          data !== null &&
          "ratings" in data &&
          typeof data.ratings === "object" &&
          data.ratings !== null &&
          "average" in data.ratings
            ? data.ratings.average
            : undefined;
        if (typeof value !== "number" || !(value > 0 && value <= 5))
          throw new Error("Rating is missing or invalid");
        setAverage(value);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load the Firefox rating", error);
      });
    return () => controller.abort();
  }, []);

  return average;
}

function Highlights() {
  const { t, language } = useLocale();
  const rating = useFirefoxRating();
  const numbers = useMemo(
    () => ({
      users: new Intl.NumberFormat(language, { notation: "compact" }),
      rating: new Intl.NumberFormat(language, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    }),
    [language],
  );
  const item =
    "flex flex-col items-center gap-1 px-4 text-center no-underline max-[560px]:px-0";
  const value =
    "text-[1.6rem] font-bold leading-tight text-[var(--color-text-heading)]";
  const label = "text-[0.9rem] text-[var(--color-neutral-content)]";

  return (
    <ul className="mx-auto mt-14 grid w-full max-w-[46rem] list-none grid-cols-3 divide-x divide-[var(--color-border)] p-0 max-[560px]:grid-cols-1 max-[560px]:gap-6 max-[560px]:divide-x-0">
      <li className={item}>
        <span className={value}>{`${numbers.users.format(userCount)}+`}</span>
        <span className={label}>{t("home.stats.users")}</span>
      </li>
      <li>
        <a
          className={`${item} group`}
          href={firefoxRating.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className={`${value} flex items-center gap-1`}>
            {numbers.rating.format(rating)}
            <StarRoundedIcon
              className="text-[#f5b301]"
              fontSize="inherit"
              aria-hidden="true"
            />
          </span>
          <span className={`${label} group-hover:text-[var(--color-accent)]`}>
            {t("home.stats.rating")}
          </span>
        </a>
      </li>
      <li>
        <a
          className={`${item} group`}
          href={repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className={value}>{t("home.stats.free")}</span>
          <span className={`${label} group-hover:text-[var(--color-accent)]`}>
            {t("home.stats.openSource")}
          </span>
        </a>
      </li>
    </ul>
  );
}

function Hero() {
  const { t } = useLocale();
  return (
    <section className="flex flex-col items-center justify-center text-center">
      <img
        className="mb-8 size-[7.5rem] object-contain"
        src={streamingEnhancedImage}
        alt="Streaming Enhanced"
      />
      <h1 className="m-0 text-[clamp(2.25rem,5vw,3.25rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--color-text-heading)]">
        Streaming enhanced
      </h1>
      <p className="mb-[1.8rem] mt-3 text-[clamp(1.15rem,2.4vw,1.35rem)] font-medium leading-[1.4] text-[var(--color-text-secondary)]">
        {t("home.tagline")}
      </p>
      <InstallButton />
      <Highlights />
    </section>
  );
}

function Features() {
  const { t } = useLocale();
  return (
    <section
      className="mt-24 max-[700px]:mt-16"
      aria-labelledby="features-title"
    >
      <h2 id="features-title" className={sectionHeading}>
        {t("home.features.title")}
      </h2>
      <ul className="mt-9 flex list-none flex-wrap justify-center gap-4 p-0">
        {features.map(({ key, Icon }) => (
          <li
            key={key}
            className={`${card} basis-[calc((100%-2rem)/3)] p-6 max-[900px]:basis-[calc((100%-1rem)/2)] max-[560px]:basis-full`}
          >
            <span className="flex size-11 items-center justify-center rounded-md bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
              <Icon aria-hidden="true" />
            </span>
            <h3 className="mb-0 mt-4 text-[1.05rem] font-bold text-[var(--color-base-content)]">
              {t(`home.features.${key}.title`)}
            </h3>
            <p className="mb-0 mt-2 text-[0.95rem] leading-[1.6] text-[var(--color-neutral-content)]">
              {t(`home.features.${key}.text`)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Screenshot() {
  const { t } = useLocale();
  return (
    <figure className="mx-0 mb-0 mt-16 max-[700px]:mt-10">
      <img
        className="block w-full rounded-xl border border-[var(--color-border)] shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)]"
        src={netflixRatingsScreenshot}
        width={1600}
        height={767}
        alt={t("home.screenshot.alt")}
      />
      <figcaption className="mt-3 text-center text-[0.9rem] text-[var(--color-neutral-content)]">
        {t("home.screenshot.caption")}
      </figcaption>
    </figure>
  );
}

function SupportedServices() {
  const { t } = useLocale();
  return (
    <section
      className="mt-28 max-[700px]:mt-16"
      aria-labelledby="services-title"
    >
      <h2 id="services-title" className={sectionHeading}>
        {t("home.servicesTitle")}
      </h2>
      <ul className="mt-9 grid list-none grid-cols-6 gap-3 p-0 max-[900px]:grid-cols-3 max-[560px]:grid-cols-2">
        {serviceLogos.map((service) => (
          <li
            key={service.name}
            className={`${card} flex h-24 items-center justify-center px-5`}
          >
            <img
              className={`max-h-10 max-w-full object-contain ${service.scale ?? ""}`}
              src={service.logo}
              alt={service.name}
            />
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-5 text-center text-[0.95rem] text-[var(--color-neutral-content)]">
        {t("home.disneyNote")}
      </p>
    </section>
  );
}

function ExtraFeatures() {
  const { t } = useLocale();
  return (
    <section className="mt-24 max-[700px]:mt-16" aria-labelledby="extras-title">
      <h2 id="extras-title" className={sectionHeading}>
        {t("home.services.title")}
      </h2>
      <div className="mt-9 grid grid-cols-3 gap-4 max-[900px]:grid-cols-1">
        {serviceExtras.map(({ key, name, logo, items }) => (
          <section key={key} className={`${card} p-6`} aria-label={name}>
            <img
              className="h-8 max-w-[10rem] object-contain object-left"
              src={logo}
              alt=""
            />
            <ul className="mb-0 mt-4 list-none space-y-2.5 p-0">
              {items.map((item) => (
                <li
                  key={item}
                  className="flex gap-2.5 text-[0.95rem] leading-[1.55] text-[var(--color-neutral-content)]"
                >
                  <CheckRoundedIcon
                    className="mt-0.5 shrink-0 text-[var(--color-accent)]"
                    fontSize="small"
                    aria-hidden="true"
                  />
                  {t(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mx-auto mb-0 mt-6 flex max-w-[40rem] items-start justify-center gap-2 text-center text-[0.95rem] leading-[1.6] text-[var(--color-neutral-content)]">
        <AndroidRoundedIcon
          className="mt-0.5 shrink-0"
          fontSize="small"
          aria-hidden="true"
        />
        {t("home.services.android")}
      </p>
    </section>
  );
}

function ClosingInstall() {
  const { t } = useLocale();
  return (
    <section
      className={`${card} mt-24 flex flex-col items-center px-6 py-12 text-center max-[700px]:mt-16`}
      aria-labelledby="closing-title"
    >
      <h2 id="closing-title" className={`${sectionHeading} mb-7`}>
        {t("home.closing")}
      </h2>
      <InstallButton />
    </section>
  );
}

function HomePage() {
  return (
    <div className="pb-16">
      <Hero />
      <SupportedServices />
      <Features />
      <ExtraFeatures />
      <Screenshot />
      <ClosingInstall />
    </div>
  );
}

export default HomePage;
