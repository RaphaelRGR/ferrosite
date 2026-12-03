import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PendingPage } from "@/components/editorial/PendingContent";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { publicPageMetadata } from "@/i18n/metadata";
import { institutionalToday } from "@/lib/calendar/rail";
import { shareImageUrl } from "@/lib/content/media";
import { listExperiences, loadRetrospective, retroYears } from "@/lib/content/retrospective";
import { listShorts } from "@/lib/content/videos";
import { RetroDeck } from "./RetroDeck";
import { buildRetroSlides } from "./RetroSlides";

const currentYear = () => Number(institutionalToday().slice(0, 4));

/** Anos com retrospectiva no idioma (mais recente primeiro). */
export async function availableRetroYears(locale: Locale): Promise<number[]> {
  return retroYears(await listExperiences(locale), currentYear());
}

/** Ano pedido na URL: só 4 dígitos dentro da janela; senão null (404). */
export function parseRetroYear(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const y = Number(value);
  return y >= 2000 && y <= currentYear() ? y : null;
}

export async function retroMetadata(locale: Locale, year: number | null, path: string): Promise<Metadata> {
  const dict = getDictionary(locale);
  if (year === null) return publicPageMetadata(locale, path, dict.pages.retrospective);
  const retro = await loadRetrospective(locale, year);
  const cover = retro?.chapters.find((c) => c.coverId);
  return publicPageMetadata(locale, path, {
    title: dict.retrospective.title.replace("{year}", String(year)),
    description: dict.pages.retrospective.description,
    image: cover?.coverId ? { url: shareImageUrl(cover.coverId), alt: cover.item.cover_alt } : null,
  });
}

/**
 * Página da retrospectiva de um ano (RETRO-001). Sem experiência publicada no ano: no PT, 404;
 * no EN, a página de pendência (sem cair no PT por baixo dos panos).
 */
export async function RetroView({ locale, year, path }: { locale: Locale; year: number | null; path: string }) {
  const dict = getDictionary(locale);
  const [years, shorts] = await Promise.all([availableRetroYears(locale), listShorts()]);
  const target = year ?? years[0] ?? null;
  const retro = target !== null && years.includes(target) ? await loadRetrospective(locale, target) : null;
  if (!retro) {
    if (locale !== "pt") return <PendingPage dict={dict} path={path} />;
    notFound();
  }
  const t = dict.retrospective;
  const { slides, titles } = buildRetroSlides({ retro, locale, dict, shorts, years });
  return (
    <RetroDeck
      slides={slides}
      titles={titles}
      labels={{
        deckLabel: t.deckLabel.replace("{year}", String(retro.year)),
        prev: t.prev,
        next: t.next,
        present: t.present,
        exitPresent: t.exitPresent,
        autoplay: t.autoplay,
        pause: t.pause,
        slideOf: t.slideOf,
        hint: t.hint,
        railLabel: t.railLabel,
      }}
    />
  );
}
