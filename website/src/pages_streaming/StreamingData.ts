import androidLogo from "@/assets/browsers/android.svg";
import chromeLogo from "@/assets/browsers/chrome.svg";
import firefoxLogo from "@/assets/browsers/firefox.svg";
import edgeLogo from "@/assets/browsers/microsoft-edge.svg";
import crunchyrollLogo from "@/assets/streaming-services/crunchyroll.svg";
import disneyPlusLogo from "@/assets/streaming-services/disney.svg";
import maxLogo from "@/assets/streaming-services/max.svg";
import paramountPlusLogo from "@/assets/streaming-services/Paramount_Plus.svg";
import netflixLogo from "@/assets/streaming-services/netflix.svg";
import primeVideoLogo from "@/assets/streaming-services/prime-video.svg";

export const repositoryUrl =
  "https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip";
export const issueUrl = `${repositoryUrl}/issues`;
export const discordUrl = "https://discord.gg/5fBYathA7d";

export const stores = [
  {
    name: "Firefox",
    logo: firefoxLogo,
    href: "https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/",
  },
  {
    name: "Chrome",
    logo: chromeLogo,
    href: "https://chromewebstore.google.com/detail/streaming-enhanced-netfli/akaimhgappllmlkadblbdknhbfghdgle",
  },
  {
    name: "Microsoft Edge",
    logo: edgeLogo,
    href: "https://microsoftedge.microsoft.com/addons/detail/streaming-enhanced-netfli/dhfpagghjamocfaaignghcljfpppelff",
  },
];

/**
 * Android TV app, from the GitHub release of the newest tag that starts with
 * `tagPrefix`. The install page looks it up in the GitHub API at `apiUrl`
 * (see `newestTagVersions`); `href` is shown until then, or if that fails.
 */
export const androidTvStore = {
  name: "Android TV",
  logo: androidLogo,
  href: `${repositoryUrl}/releases/latest`,
  apiUrl: "https://api.github.com/repos/Dreamlinerm/Netflix-Prime-Auto-Skip",
  tagPrefix: "android-v",
};

/**
 * Versions of the tags `prefix<major>.<minor>.<patch>` in GitHub's list of
 * matching references (`git/matching-refs/tags/<prefix>`), newest first. That
 * list is about 1 KB, where the list of releases is about 300 KB, mostly
 * extension releases.
 */
export function newestTagVersions(refs: unknown, prefix: string): string[] {
  if (!Array.isArray(refs)) throw new Error("Unexpected tag list");
  const parts = (version: string) => version.split(".").map(Number);
  return refs
    .map((item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      "ref" in item &&
      typeof item.ref === "string"
        ? item.ref.replace(`refs/tags/${prefix}`, "")
        : "",
    )
    .filter((version) => /^\d+\.\d+\.\d+$/.test(version))
    .sort((a, b) => {
      const [x, y] = [parts(a), parts(b)];
      return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
    });
}

export const services = [
  "Netflix",
  "Prime Video",
  "Disney+",
  "Crunchyroll",
  "HBO Max",
  "Paramount+",
];

// Disney+ also covers Hotstar and STAR+, which the homepage mentions in text.
export const serviceLogos: { name: string; logo: string; scale?: string }[] = [
  { name: "Netflix", logo: netflixLogo },
  { name: "Prime Video", logo: primeVideoLogo },
  // The Disney+ file has wide empty margins around the mark.
  { name: "Disney+", logo: disneyPlusLogo, scale: "scale-[1.8]" },
  { name: "Crunchyroll", logo: crunchyrollLogo },
  { name: "HBO Max", logo: maxLogo },
  // The Paramount+ file also has empty margins.
  { name: "Paramount+", logo: paramountPlusLogo, scale: "scale-[1.6]" },
];

/**
 * Users across all stores, shown on the homepage. Set by hand: the statistics
 * data only has daily users, which is lower.
 */
export const userCount = 80_000;

/**
 * Firefox Add-ons rating. The homepage loads the current value from
 * `apiUrl`; `average` (read on 2026-12-05) is shown until then or if that fails.
 */
export const firefoxRating = {
  average: 4.6,
  apiUrl:
    "https://addons.mozilla.org/api/v5/addons/addon/netflix-prime-auto-skip/",
  href: "https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/reviews/",
};

/** Articles about the extension, marked on the statistics chart. */
export const pressMentions = [
  {
    date: "2024-01-02",
    label: "chip.de",
    url: "https://www.chip.de/download/browser-addons/streaming-enhanced-netflix-disney-prime-video-fuer-google-chrome_53e0a2c0-2289-48ce-bdc0-9da4adcd593e.html",
  },
  {
    date: "2025-04-01",
    label: "gigazine.net",
    url: "https://gigazine.net/gsc_news/en/20250401-streaming-enhanced-netflix-prime-auto-skip/#gsc.tab=0",
  },
  {
    date: "2026-09-23",
    label: "softonic.com",
    url: "https://jsx-preview.fr.softonic.com/chrome/extension",
  },
];

export type Store = (typeof stores)[number];

/**
 * Store for the visitor's browser, or undefined where extensions can't be
 * installed from these stores (Safari, iPhone and iPad).
 */
export function detectStore(
  userAgent = navigator.userAgent,
): Store | undefined {
  // Firefox for iOS sends "FxiOS", so it doesn't match here.
  if (/\bFirefox\//.test(userAgent)) return stores[0];
  // On Android only Firefox can install the extension, so point every
  // Android browser to it.
  if (/Android/.test(userAgent)) return stores[0];
  if (/Mobile|iPhone|iPad/.test(userAgent)) return undefined;
  // Edge also sends "Chrome/", so check it first.
  if (/\bEdg\//.test(userAgent)) return stores[2];
  // Chromium browsers such as Brave, Opera and Vivaldi use the Chrome Web Store.
  if (/\bChrome\//.test(userAgent)) return stores[1];
  return undefined;
}
