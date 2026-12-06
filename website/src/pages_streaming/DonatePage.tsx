import { PageHeading } from "@/pages_streaming/StreamingShared";
import streamingEnhancedImage from "@/assets/Logo/NetflixAmazon Auto-Skip.svg";
import githubIcon from "@/assets/social/github_dark.svg";
import paypalIcon from "@/assets/social/paypal.svg";
import { useLocale } from "@/i18n/locale";

function DonatePage() {
  const { t } = useLocale();
  return (
    <>
      <img
        className="mx-auto mb-8 block size-[7.5rem] object-contain"
        src={streamingEnhancedImage}
        alt="Streaming Enhanced"
      />
      <PageHeading title={t("donate.title")} subtitle={t("donate.subtitle")} />
      <div className="streaming-actions">
        <a
          className="streaming-button"
          href="https://www.paypal.com/paypalme/MarvinKrebber"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img className="streaming-social-icon" src={paypalIcon} alt="" />
          {t("donate.paypalOnce")}
        </a>
        <a
          className="streaming-button"
          href="https://www.paypal.com/donate/?hosted_button_id=N7CEVV9CCJWM6"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img className="streaming-social-icon" src={paypalIcon} alt="" />
          {t("donate.paypalRecurring")}
        </a>
        <a
          className="streaming-button"
          href="https://github.com/sponsors/Dreamlinerm"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img className="streaming-social-icon" src={githubIcon} alt="" />
          GitHub Sponsors
        </a>
      </div>
    </>
  );
}

export default DonatePage;
