import Link from "next/link";
import type { CSSProperties } from "react";
import { FallbackCover } from "@/components/public/experiences/ExperienceCard";
import { Locomotive } from "@/components/public/motion/Locomotive";
import { ProjectShowcase } from "@/components/public/projects/ProjectShowcase";
import { SectionHeading } from "@/components/public/SectionHeading";
import { ShortsStrip } from "@/components/public/ShortsStrip";
import { LOCALE_TAGS, localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/i18n/format";
import { mediaImage, mediaSrcSet, mediaUrl } from "@/lib/content/media";
import { monthActivity, shortTitle, yearTimeline, type RetroHighlight, type RetroStats, type Retrospective } from "@/lib/content/retrospective";
import type { ShortVideo } from "@/lib/content/videos";
import { highlightDateLabel, type HighlightKind } from "@/lib/portal/highlights";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { INSTAGRAM } from "@/content/social";
import { CountUp } from "./CountUp";
import { KindIcon } from "./KindIcon";
import { RetroInstagram, socialLabels } from "./RetroInstagram";
import { RetroFerroCards } from "./RetroFerroCards";
import { FERROCARDS_YEAR } from "@/content/ferrocards";
import { RetroRhythm } from "./RetroRhythm";
import { RetroRoute } from "./RetroRoute";
import { retroPaths } from "./paths";
import "./retro-page.css";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
// RETRO-003: o que uma banca entende de cara (sem "experiências no site" nem fotos)
const STAT_ORDER: Array<keyof RetroStats> = ["visits", "talks", "events", "visitParticipants", "companies", "cities", "highlights", "projects"];


function KindChip({ kind, label }: { kind: HighlightKind; label: string }) {
  return (
    <span className="rp-chip" data-kind={kind}>
      <KindIcon kind={kind} className="size-4" />
      {label}
    </span>
  );
}

/** Trilhos em perspectiva (sem foto autorizada no ano). */
function RailArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" className="h-full w-full text-action" fill="none" stroke="currentColor">
      {Array.from({ length: 11 }, (_, i) => {
        const k = i / 10;
        const y = 300 - k * k * 200;
        const half = 190 - k * 165;
        return <line key={i} x1={200 - half} y1={y} x2={200 + half} y2={y} strokeWidth={10 - k * 8} strokeLinecap="round" opacity={0.25 + k * 0.5} />;
      })}
      <line x1="60" y1="300" x2="188" y2="100" strokeWidth="6" />
      <line x1="340" y1="300" x2="212" y2="100" strokeWidth="6" />
    </svg>
  );
}

/**
 * A Retrospectiva de um ano como página (RETRO-002): clara, no visual do site, revelada pela rolagem.
 * Capa com o ano grande e colagem de fotos → o ano em números → marcos do ano → a linha do ano mês a
 * mês (experiências e marcos juntos) → fotos → projetos → vídeo → encerramento com os outros anos.
 * O botão "Apresentar" abre a mesma retrospectiva em slides (`/apresentacao`).
 */
export function RetroPage({ retro, locale, dict, shorts, years }: {
  retro: Retrospective;
  locale: Locale;
  dict: Dictionary;
  shorts: ShortVideo[];
  years: number[];
}) {
  const t = dict.retrospective;
  const { year, chapters, stats, highlights } = retro;
  const tag = LOCALE_TAGS[locale];
  const plural = new Intl.PluralRules(tag);
  const title = fill(t.title, { year });
  const statItems = STAT_ORDER.filter((k) => stats[k] > 0);
  const timeline = yearTimeline(chapters, highlights);
  const months = monthActivity(chapters, highlights);
  const monthName = (m: number) => new Intl.DateTimeFormat(tag, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(year, m - 1, 15)));
  const expDate = (iso: string) => formatDate(locale, new Date(iso), { day: "numeric", month: "long" });
  const collage = retro.mosaic.slice(0, 5);
  const gallery = chapters.flatMap((c) => [
    ...(c.coverId ? [{ fileId: c.coverId, alt: c.item.cover_alt, slug: c.item.slug, label: shortTitle(c.item.title) }] : []),
    ...c.photos.slice(0, 3).map((p) => ({ fileId: p.fileId, alt: p.alt, slug: c.item.slug, label: shortTitle(c.item.title) })),
  ]).slice(0, 16);
  const [featured, ...others] = highlights;
  const otherYears = years.filter((y) => y !== year);
  const yearDigits = String(year).split("");

  return (
    <div className="rp">
      {/* Abertura: uma cortina laranja com o trem do curso passa e revela a página (só com movimento). */}
      <div aria-hidden="true" className="rp-curtain">
        <span className="rp-curtain-panel">
          <span className="rp-curtain-year f-display font-black">{year}</span>
        </span>
        <span className="rp-curtain-train">
          <Locomotive running cars={2} className="w-full" />
        </span>
      </div>
      {/* ── Capa ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-12">
          <div className="relative z-10 flex flex-col items-start gap-6">
            <nav aria-label={t.yearsNav} className="flex flex-wrap items-center gap-2 text-sm font-bold">
              <Link href={localizePath(locale, "/curso")} className="rounded text-fg-muted underline-offset-4 hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                {t.backToCourse}
              </Link>
              <span aria-hidden="true" className="text-fg-muted">→</span>
              <Link href={localizePath(locale, retroPaths.hub)} className="rounded text-fg-muted underline-offset-4 hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                {t.eyebrow}
              </Link>
              {years.length > 1 &&
                years.map((y) => (
                  <Link key={y} href={localizePath(locale, retroPaths.year(y))} aria-current={y === year ? "page" : undefined} className={`rp-year-pill ${y === year ? "is-current" : ""}`}>
                    {y}
                  </Link>
                ))}
            </nav>
            <BrandLogo width={76} priority className="rp-rise rp-hero-logo" />
            <h1 className="flex flex-col">
              <span className="eyebrow">
                <span aria-hidden="true" className="h-0.5 w-6 rounded-full bg-action" />
                {t.eyebrow}
              </span>
              <span className="sr-only">{title}</span>
              <span aria-hidden="true" className="rp-year f-display font-black">
                {yearDigits.map((digit, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {digit}
                  </span>
                ))}
              </span>
            </h1>
            <p className="t-lead max-w-xl text-fg-muted rp-rise" style={{ "--i": 2 } as CSSProperties}>
              {t.lead}
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row rp-rise" style={{ "--i": 3 } as CSSProperties}>
              <Link href={localizePath(locale, retroPaths.deck(year))} className="rp-btn rp-btn-primary">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t.openPresentation}
              </Link>
              {timeline.length > 0 && (
                <a href="#linha" className="rp-btn rp-btn-secondary">
                  {t.jumpLine} <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
            <p className="text-sm text-fg-muted rp-rise" style={{ "--i": 4 } as CSSProperties}>
              {t.presentationHelp}
            </p>
          </div>

          {collage.length > 0 ? (
            <div aria-hidden="true" className="rp-collage" data-count={collage.length}>
              {collage.map((m, i) => (
                <div key={m.fileId} className="rp-collage-item" style={{ "--i": i } as CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                  <img src={mediaUrl(m.fileId, i === 0 ? 960 : 480)} srcSet={mediaSrcSet(m.fileId, i === 0 ? [640, 960, 1280] : [320, 480, 640])} sizes={i === 0 ? "(min-width: 1024px) 30vw, 60vw" : "(min-width: 1024px) 16vw, 32vw"} alt="" fetchPriority={i === 0 ? "high" : undefined} loading={i < 2 ? "eager" : "lazy"} />
                </div>
              ))}
            </div>
          ) : (
            <div className="hidden aspect-[4/3] lg:block">
              <RailArt />
            </div>
          )}
        </div>
        {/* trilho com a locomotiva atravessando uma vez */}
        <div aria-hidden="true" className="rp-track">
          <span className="rp-track-train">
            <Locomotive running cars={1} className="w-full" />
          </span>
        </div>
      </section>

      {/* ── O ano em números ───────────────────────────────── */}
      <section aria-labelledby="numeros" className="rp-board section-regular">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="numeros" data-reveal className="t-section font-black">
            {t.numbersTitle}
          </h2>
          <ul data-reveal-group className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {statItems.map((k) => (
              <li key={k} className="rp-stat">
                <p className="f-display rp-stat-value font-black">
                  <CountUp value={stats[k]} format={tag} />
                </p>
                <p className="mt-1 text-lg font-bold">{plural.select(stats[k]) === "one" ? t.statsOne[k] : t.stats[k]}</p>
              </li>
            ))}
          </ul>
          <p data-reveal className="rp-board-muted mt-10 max-w-3xl text-sm">
            {fill(t.statsNote, { year })}
          </p>
          {months.some((m) => m.experiences + m.highlights > 0) && (
            <div data-reveal className="mt-16">
              <h3 className="t-section font-black">{t.rhythmTitle}</h3>
              <p className="rp-board-muted mt-2 max-w-2xl">{fill(t.rhythmLead, { year })}</p>
              <div className="mt-8">
                <RetroRhythm months={months} year={year} locale={locale} labels={{ experiences: t.rhythmExperiences, highlights: t.rhythmHighlights, experience: t.rhythmExperience, highlight: t.rhythmHighlight, peak: t.rhythmPeak, peaks: t.rhythmPeaks }} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Marcos do ano ──────────────────────────────────── */}
      {featured && (
        <section aria-labelledby="marcos" className="bg-canvas section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div id="marcos">
              <SectionHeading title={fill(t.highlightsTitle, { year })} description={t.highlightsLead} />
            </div>
            <FeaturedHighlight h={featured} t={t} locale={locale} />
            {others.length > 0 && (
              <ul data-reveal-group className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {others.map((h) => (
                  <li key={h.id}>
                    <HighlightCard h={h} t={t} locale={locale} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ── Por onde passamos (cidades e empresas) ──────────── */}
      <RetroRoute places={retro.places} year={year} t={t} locale={locale} />

      {/* ── A linha do ano ─────────────────────────────────── */}
      {timeline.length > 0 && (
        <section id="linha" aria-labelledby="linha-titulo" className="bg-surface section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div id="linha-titulo">
              <SectionHeading title={fill(t.lineTitle, { year })} description={t.lineLeadPage} />
            </div>
            <div className="rp-line mt-12">
              <span aria-hidden="true" className="rp-line-fill" />
              <ol className="flex flex-col gap-12">
              {timeline.map((g) => (
                <li key={g.month} className="rp-month">
                  <h3 className="rp-month-name f-display font-black">{monthName(g.month)}</h3>
                  <ul className="flex flex-col gap-5">
                    {g.entries.map((e) => {
                      if (e.type === "highlight") {
                        const h = e.highlight;
                        return (
                          <li key={`h-${h.id}`} data-reveal className="rp-stop rp-stop-highlight">
                            <span aria-hidden="true" className="rp-dot" />
                            <div className="rp-stop-card">
                              <p className="flex flex-wrap items-center gap-2">
                                <KindChip kind={h.kind} label={t.highlightKinds[h.kind]} />
                                <time className="meta" dateTime={h.date ?? undefined}>{h.date ? highlightDateLabel(locale, h.date) : t.wholeYear}</time>
                              </p>
                              <p className="mt-2 text-lg font-black leading-snug">{h.title}</p>
                              {h.summary && <p className="mt-1 text-fg-muted">{h.summary}</p>}
                            </div>
                          </li>
                        );
                      }
                      const c = chapters[e.chapter];
                      return (
                        <li key={`e-${c.item.id}`} data-reveal className="rp-stop">
                          <span aria-hidden="true" className="rp-dot" />
                          <article className="rp-stop-card media-hover relative grid gap-4 sm:grid-cols-[minmax(0,13rem)_1fr]">
                            <div className="zoom-media aspect-[16/9] overflow-hidden rounded-xl sm:aspect-[4/3]">
                              {c.coverId ? (
                                // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                                <img {...mediaImage(c.coverId, "card")} sizes="(min-width: 640px) 13rem, 100vw" alt={c.item.cover_alt} loading="lazy" className="h-full w-full object-cover" />
                              ) : (
                                <FallbackCover label={dict.experiences.kinds[c.kind]} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="meta">
                                <time dateTime={c.date}>{expDate(c.date)}</time> · {dict.experiences.kinds[c.kind]}
                                {c.item.event_place ? ` · ${c.item.event_place}` : ""}
                              </p>
                              <h4 className="mt-1 text-lg font-black leading-snug">
                                <Link href={localizePath(locale, `/experiencias/${c.item.slug}`)} className="rounded underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                                  {c.item.title}
                                </Link>
                              </h4>
                              {c.item.summary && <p className="mt-1 line-clamp-3 text-fg-muted">{c.item.summary}</p>}
                              {c.participants !== null && (
                                <p className="mt-2 text-sm font-bold">
                                  <span className="f-display text-2xl font-black text-link">{c.participants}</span> {fill(t.participants, { n: "" }).trim()}
                                </p>
                              )}
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
              </ol>
            </div>
            {highlights.some((h) => !h.date) && (
              <p className="mt-8 text-sm text-fg-muted">
                {t.wholeYear}: {highlights.filter((h) => !h.date).map((h) => h.title).join(" · ")}
              </p>
            )}
          </div>
        </section>
      )}

      {/* ── O ano em fotos ─────────────────────────────────── */}
      {gallery.length >= 4 && (
        <section aria-labelledby="fotos" className="bg-canvas section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div id="fotos">
              <SectionHeading title={t.galleryTitle} description={t.galleryLead} />
            </div>
            <ul data-reveal-group className="rp-gallery mt-10">
              {gallery.map((g, i) => (
                <li key={`${g.fileId}-${i}`} className={`media-hover relative ${i % 7 === 0 ? "is-big" : ""}`}>
                  <Link href={localizePath(locale, `/experiencias/${g.slug}`)} className="zoom-media block h-full overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                    {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                    <img {...mediaImage(g.fileId, i % 7 === 0 ? "card" : "thumb")} alt={g.alt || g.label} loading="lazy" className="h-full w-full object-cover" />
                    <span className="rp-gallery-label">{g.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Projetos ───────────────────────────────────────── */}
      {retro.projects.length > 0 && (
        <section aria-labelledby="projetos" className="bg-surface section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div id="projetos">
              <SectionHeading title={t.projectsTitle} description={t.projectsLead} link={{ href: localizePath(locale, "/projetos"), label: dict.nav.projects }} />
            </div>
            <div className="mt-10">
              <ProjectShowcase projects={retro.projects} covers={new Map(Object.entries(retro.projectCovers))} locale={locale} dict={dict} detailLabel={t.learnMore} />
            </div>
          </div>
        </section>
      )}

      {/* ── FerroCards (projeto de integração) ─────────────── */}
      {year === FERROCARDS_YEAR && (
        <section aria-labelledby="ferrocards" className="rp-board section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="ferrocards" data-reveal className="t-section font-black">
              {t.ferroTitle}
            </h2>
            <p data-reveal className="rp-board-muted mt-2 max-w-3xl">
              {t.ferroLead}
            </p>
            <div data-reveal className="mt-10">
              <RetroFerroCards locale={locale} points={[t.ferroPoint1, t.ferroPoint2, t.ferroPoint3]} />
            </div>
          </div>
        </section>
      )}

      {/* ── Instagram (Comunica Ferro) ─────────────────────── */}
      {INSTAGRAM[year] && (
        <section aria-labelledby="instagram" className="rp-board section-regular">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="instagram" data-reveal className="t-section font-black">
              {t.socialTitle}
            </h2>
            <p data-reveal className="rp-board-muted mt-2 max-w-3xl">
              {fill(t.socialLead, { year })}
            </p>
            <div data-reveal className="mt-10">
              <RetroInstagram data={INSTAGRAM[year]} year={year} locale={locale} labels={socialLabels(t)} />
            </div>
          </div>
        </section>
      )}

      {/* ── Vídeo (um por vez) ─────────────────────────────── */}
      {shorts.length > 0 && <ShortsStrip videos={shorts} labels={{ ...dict.videos, eyebrow: t.videoTitle }} tone="canvas" />}

      {/* ── Encerramento ───────────────────────────────────── */}
      <section aria-labelledby="fim" className="rp-board section-generous">
        <div data-reveal className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 text-center sm:px-6">
          <BrandLogo onDark width={120} />
          <h2 id="fim" className="t-title font-black">
            {t.closingTitle}
          </h2>
          <p className="t-lead rp-board-muted max-w-2xl">{fill(t.closingLead, { year, next: year + 1 })}</p>
          <div aria-hidden="true" className="relative my-2 h-24 w-full max-w-2xl overflow-hidden sm:h-28">
            <span className="absolute inset-x-0 bottom-1 h-1.5 border-y border-[#4a5058]" />
            <span className="rp-closing-train absolute bottom-1 w-60 sm:w-80">
              <Locomotive running cars={2} className="w-full" />
            </span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={localizePath(locale, retroPaths.deck(year))} className="rp-btn rp-btn-primary">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              {t.openPresentation}
            </Link>
            <Link href={localizePath(locale, "/experiencias")} className="rp-btn rp-btn-ghost">
              {dict.nav.experiences}
            </Link>
            <Link href={localizePath(locale, "/curso")} className="rp-btn rp-btn-ghost">
              {dict.nav.course}
            </Link>
          </div>
          {otherYears.length > 0 && (
            <nav aria-label={t.otherYears} className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="rp-board-muted">{t.otherYears}:</span>
              {otherYears.map((y) => (
                <Link key={y} href={localizePath(locale, retroPaths.year(y))} className="rp-board-link">
                  {y}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}

type RetroDict = Dictionary["retrospective"];

function HighlightMeta({ h, t, locale }: { h: RetroHighlight; t: RetroDict; locale: Locale }) {
  return (
    <p className="flex flex-wrap items-center gap-2">
      <KindChip kind={h.kind} label={t.highlightKinds[h.kind]} />
      <time className="meta" dateTime={h.date ?? undefined}>
        {h.date ? highlightDateLabel(locale, h.date) : t.wholeYear}
      </time>
    </p>
  );
}

function MoreLink({ h, t }: { h: RetroHighlight; t: RetroDict }) {
  if (!h.url) return null;
  return (
    <a href={h.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 rounded pt-2 font-bold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
      {t.learnMore} <span aria-hidden="true">↗</span>
    </a>
  );
}

/** O marco principal do ano: grande, com foto (entra como trem passando) ou cartaz do tipo. */
function FeaturedHighlight({ h, t, locale }: { h: RetroHighlight; t: RetroDict; locale: Locale }) {
  return (
    <article data-reveal className="mt-10 grid items-stretch gap-6 overflow-hidden rounded-2xl bg-surface lg:grid-cols-[1.15fr_1fr]">
      {h.coverId ? (
        <div className="wipe-in min-h-64 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
          <img {...mediaImage(h.coverId, "feature")} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
      ) : (
        <div className="rp-poster" data-kind={h.kind} aria-hidden="true">
          <KindIcon kind={h.kind} className="size-28 sm:size-36" />
        </div>
      )}
      <div className="flex flex-col gap-3 p-6 sm:p-8 lg:py-10">
        <HighlightMeta h={h} t={t} locale={locale} />
        <h3 className="t-section f-display font-black">{h.title}</h3>
        {h.summary && <p className="t-lead text-fg-muted">{h.summary}</p>}
        <MoreLink h={h} t={t} />
      </div>
    </article>
  );
}

function HighlightCard({ h, t, locale }: { h: RetroHighlight; t: RetroDict; locale: Locale }) {
  return (
    <article className="flex h-full flex-col gap-3 overflow-hidden rounded-2xl bg-surface">
      {h.coverId && (
        <div className="aspect-[16/9] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
          <img {...mediaImage(h.coverId, "card")} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
      )}
      <div className={`flex flex-1 flex-col gap-3 ${h.coverId ? "px-6 pb-6" : "p-6"}`}>
        <HighlightMeta h={h} t={t} locale={locale} />
        <h3 className="t-subsection f-display font-black">{h.title}</h3>
        {h.summary && <p className="text-fg-muted">{h.summary}</p>}
        <MoreLink h={h} t={t} />
      </div>
    </article>
  );
}
