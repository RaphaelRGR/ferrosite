import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RetroView, parseRetroYear, retroMetadata } from "@/components/public/retrospective/RetroView";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";

export const revalidate = 300;
export const dynamicParams = true;

// nenhum ano no build: cada um é gerado na primeira visita e revalidado como o resto (ISR)
export function generateStaticParams(): Array<{ locale: string; ano: string }> {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/retrospectiva/[ano]">): Promise<Metadata> {
  const { locale, ano } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const year = parseRetroYear(ano);
  return year === null ? {} : retroMetadata(l, year, `/retrospectiva/${year}`);
}

/** Retrospectiva de um ano específico (link "Outras retrospectivas"). */
export default async function RetrospectivaAnoPage({ params }: PageProps<"/[locale]/retrospectiva/[ano]">) {
  const { locale, ano } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const year = parseRetroYear(ano);
  if (year === null) notFound();
  return <RetroView locale={l} year={year} path={`/retrospectiva/${year}`} />;
}
