import discordIcon from "@/assets/social/discord_dark.svg";
import githubIcon from "@/assets/social/github_dark.svg";
import { discordUrl, issueUrl } from "@/pages_streaming/StreamingData";
import { PageHeading } from "@/pages_streaming/StreamingShared";
import { useLocale } from "@/i18n/locale";

function HelpPage() {
  const { t } = useLocale();
  const versionStatus = t("help.newestVersion", {
    version: __EXTENSION_VERSION__,
  });

  return (
    <>
      <PageHeading title={t("help.title")} subtitle={t("help.subtitle")} />
      <ol className="mx-auto my-10 max-w-[780px] pl-7 text-[var(--color-accent)] list-decimal">
        <li className="pb-7 pl-[0.6rem]">
          <p className="mb-0 mt-[0.65rem] text-[0.95rem] leading-[1.65] text-[var(--color-neutral-content)]">
            {t("help.latestVersion")} <span>({versionStatus})</span>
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
