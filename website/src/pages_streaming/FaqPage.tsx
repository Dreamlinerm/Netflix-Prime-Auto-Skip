import { Link } from "react-router-dom";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { PageHeading } from "@/pages_streaming/StreamingShared";
import { useLocale } from "@/i18n/locale";

const questions = ["what", "data", "permissions"] as const;

function FaqPage() {
  const { t, localePath } = useLocale();
  return (
    <>
      <PageHeading title={t("faq.title")} subtitle={t("faq.subtitle")} />
      <div className="overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-base-200)]">
        {questions.map((question) => (
          <details
            key={question}
            className="group first:border-t-0 border-t border-[var(--color-border-subtle)]"
          >
            <summary className="relative cursor-pointer list-none py-4 pr-12 pl-5 font-medium text-[var(--color-base-content)]">
              {t(`faq.${question}Question`)}
              <KeyboardArrowDownRoundedIcon
                className="absolute top-1/2 right-5 -translate-y-1/2 text-[var(--color-text-subtle)] transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <p className="m-0 border-t border-[var(--color-border)] px-5 py-4 leading-[1.6] text-[var(--color-text-secondary)]">
              {t(`faq.${question}Answer`)}
            </p>
          </details>
        ))}
      </div>
      <p className="mt-7 text-center text-[var(--color-neutral-content)]">
        {t("faq.stillQuestions")}{" "}
        <Link
          className="inline-block text-[var(--color-accent)] font-semibold underline underline-offset-[3px]"
          to={localePath("/help")}
        >
          {t("faq.visitHelp")}
        </Link>
        .
      </p>
    </>
  );
}

export default FaqPage;
