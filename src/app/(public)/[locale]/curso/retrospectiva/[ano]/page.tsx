import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RetroYearView, parseRetroYear, retroMetadata } from "@/components/public/retrospective/RetroView";
import { retroPaths } from "@/components/public/retrospective/paths";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";

export const revalidate = 300;
export const dynamicParams = true;

// nenhum ano no build: cada um é gerado na primeira visita e revalidado como o resto (ISR)
export function generateStaticParams(): Array<{ locale: string; ano: string }> {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/curso/retrospectiva/[ano]">): Promise<Metadata> {
  const { locale, ano } = await params;
  const year = parseRetroYear(ano);
  return year === null ? {} : retroMetadata(hasLocale(locale) ? locale : DEFAULT_LOCALE, year, retroPaths.year(year));
}

/** A retrospectiva de um ano como página (RETRO-002). */
export default async function RetrospectivaAnoPage({ params }: PageProps<"/[locale]/curso/retrospectiva/[ano]">) {
  const { locale, ano } = await params;
  const year = parseRetroYear(ano);
  if (year === null) notFound();
  return <RetroYearView locale={hasLocale(locale) ? locale : DEFAULT_LOCALE} year={year} path={retroPaths.year(year)} />;
}
