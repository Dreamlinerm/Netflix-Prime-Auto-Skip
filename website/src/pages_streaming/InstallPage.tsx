import { PageHeading, StoreLinks } from "@/pages_streaming/StreamingShared";
import { useLocale } from "@/i18n/locale";

function InstallPage() {
  const { t } = useLocale();
  return (
    <>
      <PageHeading
        title={t("install.title")}
        subtitle={t("install.subtitle")}
      />
      <StoreLinks />
    </>
  );
}

export default InstallPage;
