import { Link } from "react-router-dom";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { PageHeading } from "@/pages_streaming/StreamingShared";
import { useLocale } from "@/i18n/locale";

function NotFoundPage() {
  const { t, localePath } = useLocale();
  return (
    <section className="text-center">
      <PageHeading
        title={t("notFound.title")}
        subtitle={t("notFound.subtitle")}
      />
      <Link
        className="mt-[0.85rem] inline-block font-semibold text-[var(--color-accent)] underline underline-offset-[3px]"
        to={localePath("/")}
      >
        {t("notFound.backHome")}{" "}
        <ArrowForwardRoundedIcon fontSize="small" aria-hidden="true" />
      </Link>
    </section>
  );
}

export default NotFoundPage;
