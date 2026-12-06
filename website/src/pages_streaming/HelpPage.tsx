import discordIcon from "@/assets/social/discord_dark.svg";
import githubIcon from "@/assets/social/github_dark.svg";
import { discordUrl, issueUrl } from "@/pages_streaming/StreamingData";
import { PageHeading } from "@/pages_streaming/StreamingShared";
import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/locale";

function HelpPage() {
  const { t } = useLocale();
  const [version, setVersion] = useState<string | null | undefined>();
  const versionStatus =
    version === undefined
      ? t("help.checkingVersion")
      : version === null
        ? t("help.versionUnavailable")
        : t("help.newestVersion", { version });

  useEffect(() => {
    const controller = new AbortController();

    async function loadVersion() {
      try {
        const response = await fetch(
          "https://raw.githubusercontent.com/Dreamlinerm/Netflix-Prime-Auto-Skip/refs/heads/main/package.json",
          { signal: controller.signal },
        );
        if (!response.ok)
          throw new Error(`Version request failed: ${response.status}`);

        const data: unknown = await response.json();
        if (
          typeof data !== "object" ||
          data === null ||
          !("version" in data) ||
          typeof data.version !== "string" ||
          !data.version.trim()
        ) {
          throw new Error("Package version is missing or invalid");
        }

        setVersion(data.version.trim());
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Unable to load the project version", error);
        setVersion(null);
      }
    }

    void loadVersion();
    return () => controller.abort();
  }, []);

  return (
    <>
      <PageHeading title={t("help.title")} subtitle={t("help.subtitle")} />
      <ol className="mx-auto my-10 max-w-[780px] pl-7 text-[var(--color-accent)] list-decimal">
        <li className="pb-7 pl-[0.6rem]">
          <p className="mb-0 mt-[0.65rem] text-[0.95rem] leading-[1.65] text-[var(--color-neutral-content)]">
            {t("help.latestVersion")}{" "}
            <span aria-live="polite">({versionStatus})</span>
          </p>
        </li>
        <li className="pb-7 pl-[0.6rem]">
          <p className="mb-0 mt-[0.65rem] text-[0.95rem] leading-[1.65] text-[var(--color-neutral-content)]">
            {t("help.reinstall")}
          </p>
        </li>
        <li className="pb-7 pl-[0.6rem]">
          <div className="flex flex-wrap items-center gap-[0.65rem]">
            <p className="m-0 text-[0.95rem] leading-[1.65] text-[var(--color-neutral-content)]">
              {t("help.report")}
            </p>
            <div className="streaming-actions justify-start">
              <a
                className="streaming-button"
                href={issueUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  className="streaming-social-icon"
                  src={githubIcon}
                  alt=""
                />
                GitHub
              </a>
              <a
                className="streaming-button"
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  className="streaming-social-icon"
                  src={discordIcon}
                  alt=""
                />
                Discord
              </a>
            </div>
          </div>
        </li>
      </ol>
    </>
  );
}

export default HelpPage;
