import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PendingPage } from "@/components/editorial/PendingContent";
import { LOCALE_TAGS, localizePath, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { publicPageMetadata } from "@/i18n/metadata";
import { institutionalToday } from "@/lib/calendar/rail";
import { mediaImage, shareImageUrl } from "@/lib/content/media";
import { listRetroYears, loadRetrospective, retroSummaries, type RetroYearSummary } from "@/lib/content/retrospective";
import { listShorts } from "@/lib/content/videos";
import { retroPaths } from "./paths";
import { RetroDeck } from "./RetroDeck";
import { RetroPage } from "./RetroPage";
import { buildRetroSlides } from "./RetroSlides";
import "./retro-page.css";

const currentYear = () => Number(institutionalToday().slice(0, 4));
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/** Anos com retrospectiva no idioma (mais recente primeiro). */
export async function availableRetroYears(locale: Locale): Promise<number[]> {
  return listRetroYears(locale, currentYear());
}

/** Ano pedido na URL: só 4 dígitos dentro da janela; senão null (404). */
export function parseRetroYear(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const y = Number(value);
  return y >= 2000 && y <= currentYear() ? y : null;
}

export async function retroMetadata(locale: Locale, year: number | null, path: string): Promise<Metadata> {
  const dict = getDictionary(locale);
  if (year === null) return publicPageMetadata(locale, path, { title: dict.retrospective.hubTitle, description: dict.pages.retrospective.description });
  const retro = await loadRetrospective(locale, year);
  const cover = retro?.highlights.find((h) => h.coverId)?.coverId ?? retro?.chapters.find((c) => c.coverId)?.coverId ?? null;
  return publicPageMetadata(locale, path, {
    title: fill(dict.retrospective.title, { year }),
    description: dict.pages.retrospective.description,
    image: cover ? { url: shareImageUrl(cover), alt: fill(dict.retrospective.title, { year }) } : null,
  });
}

/** Sem conteúdo no ano: no PT, 404; no EN, a página de pendência (sem cair no PT por baixo dos panos). */
function missing(locale: Locale, dict: Dictionary, path: string) {
  if (locale !== "pt") return <PendingPage dict={dict} path={path} />;
  notFound();
}

/** A retrospectiva de um ano como página clara e animada (RETRO-002). */
export async function RetroYearView({ locale, year, path }: { locale: Locale; year: number; path: string }) {
  const dict = getDictionary(locale);
  const [years, shorts] = await Promise.all([availableRetroYears(locale), listShorts()]);
  const retro = years.includes(year) ? await loadRetrospective(locale, year) : null;
  if (!retro) return missing(locale, dict, path);
  return <RetroPage retro={retro} locale={locale} dict={dict} shorts={shorts} years={years} />;
}

/** A mesma retrospectiva em slides, para reunião ou telão (RETRO-001, agora em /apresentacao). */
export async function RetroDeckView({ locale, year, path }: { locale: Locale; year: number; path: string }) {
  const dict = getDictionary(locale);
  const [years, shorts] = await Promise.all([availableRetroYears(locale), listShorts()]);
  const retro = years.includes(year) ? await loadRetrospective(locale, year) : null;
  if (!retro) return missing(locale, dict, path);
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
        exit: t.exitPresentation,
      }}
      exitHref={localizePath(locale, retroPaths.year(retro.year))}
    />
  );
}

/** Cartões dos anos (índice das retrospectivas e seção no Curso). */
export function RetroYearCards({ summaries, locale, dict, headingLevel = "h2" }: { summaries: RetroYearSummary[]; locale: Locale; dict: Dictionary; headingLevel?: "h2" | "h3" }) {
  const t = dict.retrospective;
  const plural = new Intl.PluralRules(LOCALE_TAGS[locale]);
  const count = (k: "experiences" | "highlights", n: number) => `${new Intl.NumberFormat(LOCALE_TAGS[locale]).format(n)} ${plural.select(n) === "one" ? t.statsOne[k] : t.stats[k]}`;
  const Heading = headingLevel;
  return (
    <ul data-reveal-group className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {summaries.map((s, i) => (
        <li key={s.year} className={`rp-year-card media-hover relative ${i === 0 && summaries.length > 1 ? "sm:col-span-2" : ""}`}>
          {s.coverId ? (
            <div className="zoom-media absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
              <img {...mediaImage(s.coverId, i === 0 ? "feature" : "card")} alt="" loading="lazy" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div aria-hidden="true" className="absolute inset-0">
              <div className="rp-poster h-full" />
            </div>
          )}
          <div className="rp-year-card-veil relative flex h-full min-h-72 flex-col justify-end gap-3 p-6">
            <Heading className="f-display rp-year-card-number font-black">
              <Link href={localizePath(locale, retroPaths.year(s.year))} className="rounded after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <span className="sr-only">{fill(t.title, { year: s.year })}</span>
                <span aria-hidden="true">{s.year}</span>
              </Link>
            </Heading>
            <p className="text-sm font-bold">
              {[s.experiences > 0 ? count("experiences", s.experiences) : null, s.highlights > 0 ? count("highlights", s.highlights) : null].filter(Boolean).join(" · ")}
            </p>
            <span aria-hidden="true" className="inline-flex items-center gap-1 font-bold">
              {fill(t.hubYear, { year: s.year })} <span>→</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Índice: uma retrospectiva por ano (2026, 2027...). */
export async function RetroHub({ locale, path }: { locale: Locale; path: string }) {
  const dict = getDictionary(locale);
  const t = dict.retrospective;
  const summaries = await retroSummaries(locale, currentYear());
  if (summaries.length === 0) return missing(locale, dict, path);
  return (
    <div className="rp">
      <section className="bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-12 pt-10 sm:px-6 lg:pb-16 lg:pt-14">
          <nav aria-label={t.yearsNav} className="text-sm font-bold">
            <Link href={localizePath(locale, "/curso")} className="rounded text-fg-muted underline-offset-4 hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
              {t.backToCourse}
            </Link>
          </nav>
          <div className="hero-in max-w-3xl">
            <p className="eyebrow mb-3">
              <span aria-hidden="true" className="h-0.5 w-6 rounded-full bg-action" />
              {t.eyebrow}
            </p>
            <h1 className="t-display font-black">{t.hubTitle}</h1>
            <p className="t-lead mt-4 text-fg-muted">{t.hubLead}</p>
          </div>
        </div>
      </section>
      <section aria-label={t.yearsNav} className="bg-canvas section-regular">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RetroYearCards summaries={summaries} locale={locale} dict={dict} />
        </div>
      </section>
    </div>
  );
}
