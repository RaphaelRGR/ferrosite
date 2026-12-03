import type { Metadata } from "next";
import { RetroView, availableRetroYears, retroMetadata } from "@/components/public/retrospective/RetroView";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";

// experiência publicada no Portal entra na retrospectiva em até 5 min
export const revalidate = 300;
const PATH = "/retrospectiva";

export async function generateMetadata({ params }: PageProps<"/[locale]/retrospectiva">): Promise<Metadata> {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const [latest] = await availableRetroYears(l);
  return retroMetadata(l, latest ?? null, PATH);
}

/** Retrospectiva do ano mais recente; os anteriores ficam em /retrospectiva/<ano>. */
export default async function RetrospectivaPage({ params }: PageProps<"/[locale]/retrospectiva">) {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  return <RetroView locale={l} year={null} path={PATH} />;
}
