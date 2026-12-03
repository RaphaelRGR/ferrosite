import type { Metadata } from "next";
import { RetroHub, retroMetadata } from "@/components/public/retrospective/RetroView";
import { retroPaths } from "@/components/public/retrospective/paths";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[locale]/curso/retrospectiva">): Promise<Metadata> {
  const { locale } = await params;
  return retroMetadata(hasLocale(locale) ? locale : DEFAULT_LOCALE, null, retroPaths.hub);
}

/** Retrospectivas do curso, uma por ano (RETRO-002). */
export default async function RetrospectivasPage({ params }: PageProps<"/[locale]/curso/retrospectiva">) {
  const { locale } = await params;
  return <RetroHub locale={hasLocale(locale) ? locale : DEFAULT_LOCALE} path={retroPaths.hub} />;
}
