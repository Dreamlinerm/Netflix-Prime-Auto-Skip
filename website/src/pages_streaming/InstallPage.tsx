import {
  InfoCard,
  PageHeading,
  StoreLinks,
} from "@/pages_streaming/StreamingShared";
import { androidTvStore } from "@/pages_streaming/StreamingData";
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

/** Page of the newest Android TV release, or the releases page until it loads. */
function useAndroidReleaseUrl() {
  const [href, setHref] = useState(androidTvStore.href);

  useEffect(() => {
    const controller = new AbortController();
    fetch(androidTvStore.releasesApiUrl, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((response) => {
        if (!response.ok)
          throw new Error(`Release request failed: ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Unexpected release list");
        // GitHub lists the newest releases first.
        const release = data.find(
          (item): item is GitHubRelease =>
            isRelease(item) &&
            item.tag_name.startsWith(androidTvStore.tagPrefix),
        );
        if (!release) throw new Error("No Android TV release found");
        setHref(release.html_url);
      })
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
