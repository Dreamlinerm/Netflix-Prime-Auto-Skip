import {
  InfoCard,
  PageHeading,
  StoreLinks,
} from "@/pages_streaming/StreamingShared";
import {
  androidTvStore,
  newestTagVersions,
} from "@/pages_streaming/StreamingData";
import { useLocale } from "@/i18n/locale";
import { useEffect, useState } from "react";

type GitHubRelease = {
  tag_name: string;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
};

function isRelease(item: unknown): item is GitHubRelease {
  return (
    typeof item === "object" &&
    item !== null &&
    "tag_name" in item &&
    typeof item.tag_name === "string" &&
    "html_url" in item &&
    typeof item.html_url === "string" &&
    "draft" in item &&
    item.draft === false &&
    "prerelease" in item &&
    item.prerelease === false
  );
}

/** Tags to try when the newest ones have no release (yet). */
const maxTags = 3;

/**
 * Page of the newest Android TV release, or the releases page until it loads.
 * A tag can come before its release, while the release workflow runs or when
 * it failed: then the next tag counts.
 */
async function loadAndroidReleaseUrl(signal: AbortSignal): Promise<string> {
  const { apiUrl, tagPrefix } = androidTvStore;
  const headers = { Accept: "application/vnd.github+json" };
  const refs = await fetch(`${apiUrl}/git/matching-refs/tags/${tagPrefix}`, {
    signal,
    headers,
  });
  if (!refs.ok) throw new Error(`Tag request failed: ${refs.status}`);
  const versions = newestTagVersions(await refs.json(), tagPrefix);
  for (const version of versions.slice(0, maxTags)) {
    const response = await fetch(
      `${apiUrl}/releases/tags/${tagPrefix}${version}`,
      { signal, headers },
    );
    if (response.status === 404) continue;
    if (!response.ok)
      throw new Error(`Release request failed: ${response.status}`);
    const release: unknown = await response.json();
    if (isRelease(release)) return release.html_url;
  }
  throw new Error("No Android TV release found");
}

function useAndroidReleaseUrl() {
  const [href, setHref] = useState(androidTvStore.href);

  useEffect(() => {
    const controller = new AbortController();
    loadAndroidReleaseUrl(controller.signal)
      .then(setHref)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load the Android TV release", error);
      });
    return () => controller.abort();
  }, []);

  return href;
}

function InstallPage() {
  const { t } = useLocale();
  const androidHref = useAndroidReleaseUrl();
  return (
    <>
      <PageHeading
        title={t("install.title")}
        subtitle={t("install.subtitle")}
      />
      <StoreLinks />
      <InfoCard title={t("install.androidTitle")}>
        <p>{t("install.androidSubtitle")}</p>
        <div className="streaming-actions">
          <a
            className="streaming-button"
            href={androidHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              className="size-5 shrink-0 object-contain"
              src={androidTvStore.logo}
              alt=""
            />
            {androidTvStore.name}
            <span className="badge badge-warning badge-sm">Beta</span>
          </a>
        </div>
      </InfoCard>
    </>
  );
}

export default InstallPage;
