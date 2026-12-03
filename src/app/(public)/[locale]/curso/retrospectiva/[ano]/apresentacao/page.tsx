import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RetroDeckView, parseRetroYear, retroMetadata } from "@/components/public/retrospective/RetroView";
import { retroPaths } from "@/components/public/retrospective/paths";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";

export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams(): Array<{ locale: string; ano: string }> {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/curso/retrospectiva/[ano]/apresentacao">): Promise<Metadata> {
  const { locale, ano } = await params;
  const year = parseRetroYear(ano);
  // a apresentação repete a página do ano: o canônico é a página
  return year === null ? {} : { ...(await retroMetadata(hasLocale(locale) ? locale : DEFAULT_LOCALE, year, retroPaths.year(year))), robots: { index: false, follow: true } };
}

/** A retrospectiva do ano em slides (botão "Apresentar"), para reunião ou telão. */
export default async function RetrospectivaApresentacaoPage({ params }: PageProps<"/[locale]/curso/retrospectiva/[ano]/apresentacao">) {
  const { locale, ano } = await params;
  const year = parseRetroYear(ano);
  if (year === null) notFound();
  return <RetroDeckView locale={hasLocale(locale) ? locale : DEFAULT_LOCALE} year={year} path={retroPaths.deck(year)} />;
}
