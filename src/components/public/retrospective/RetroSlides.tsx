import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { FallbackCover } from "@/components/public/experiences/ExperienceCard";
import { Locomotive } from "@/components/public/motion/Locomotive";
import { categoryKey } from "@/components/public/projects/ProjectCover";
import { ProjectIcon } from "@/components/public/projects/ProjectIcon";
import { projectText } from "@/components/public/projects/ProjectCards";
import { ShortsStrip } from "@/components/public/ShortsStrip";
import { LOGO_RATIO } from "@/components/ui/BrandLogo";
import { INSTAGRAM } from "@/content/social";
import { RETRO_VIDEOS } from "@/content/videos";
import { LOCALE_TAGS, localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/i18n/format";
import { mediaImage, mediaSrcSet, mediaUrl } from "@/lib/content/media";
import { retroOrgs, roundTripKm } from "@/lib/content/places";
import { monthActivity, shortTitle, type RetroStats, type Retrospective } from "@/lib/content/retrospective";
import type { ShortVideo } from "@/lib/content/videos";
import { CountUp } from "./CountUp";
import { KindIcon } from "./KindIcon";
import { RetroMap } from "./RetroMap";
import { RetroInstagram, socialLabels } from "./RetroInstagram";
import { RetroFerroCards } from "./RetroFerroCards";
import { FERROCARDS_YEAR } from "@/content/ferrocards";
import { RetroRhythm } from "./RetroRhythm";
import { RetroVideo } from "./RetroVideo";
import { retroPaths } from "./paths";
import "./retro-show.css";

/** Atraso de entrada em cascata (`--d` em retro.css). */
const d = (n: number) => ({ "--d": n }) as CSSProperties;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

// RETRO-003: números que uma banca entende de cara; os quatro primeiros abrem o slide em destaque
const STAT_ORDER: Array<keyof RetroStats> = ["visits", "talks", "visitParticipants", "companies", "events", "cities", "highlights", "projects"];

// Ken Burns: cada capítulo anda para um lado
const KB = [
  { "--kb-x": "-3%", "--kb-y": "-2%" },
  { "--kb-x": "3%", "--kb-y": "-3%" },
  { "--kb-x": "-2%", "--kb-y": "3%" },
  { "--kb-x": "2%", "--kb-y": "2%" },
] as unknown as CSSProperties[];

/**
 * Slides da retrospectiva, montados no servidor só com o que foi publicado: capa,
 * números, a linha do ano, um capítulo por experiência, projetos, vídeo e
 * encerramento. Devolve também os títulos (trilho de progresso e leitores de tela).
 */
export function buildRetroSlides({ retro, locale, dict, shorts, years }: {
  retro: Retrospective;
  locale: Locale;
  dict: Dictionary;
  shorts: ShortVideo[];
  years: number[];
}): { slides: ReactNode[]; titles: string[] } {
  const t = dict.retrospective;
  const { year, chapters, stats, highlights, places } = retro;
  const slides: ReactNode[] = [];
  const titles: string[] = [];
  const add = (title: string, node: ReactNode) => {
    titles.push(title);
    slides.push(node);
  };
  const tag = LOCALE_TAGS[locale];
  const title = fill(t.title, { year });
  const dateLabel = (iso: string) => formatDate(locale, new Date(iso), { day: "numeric", month: "long" });
  const plural = new Intl.PluralRules(tag);
  const statLabel = (k: keyof RetroStats) => (plural.select(stats[k]) === "one" ? t.statsOne[k] : t.stats[k]);
  const orgs = retroOrgs(places);
  const km = roundTripKm(places);
  // todas as fotos do ano (capas primeiro), para a capa e o mural
  const allPhotos = [
    ...retro.mosaic,
    ...chapters.flatMap((c) => c.photos.map((p) => ({ fileId: p.fileId, alt: p.alt }))),
  ].filter((p, i, list) => list.findIndex((q) => q.fileId === p.fileId) === i);

  // 1. Capa: três colunas de fotos correndo (sobe, desce, sobe) e o ano grande
  const columns = [0, 1, 2].map((col) => allPhotos.filter((_, i) => i % 3 === col).slice(0, 6));
  add(
    title,
    <div className="retro-cover">
      {allPhotos.length > 0 && (
        <div aria-hidden="true" className="retro-cover-cols">
          {columns.map((col, c) => (
            <div key={c} className="retro-cover-col" data-dir={c % 2 === 0 ? "up" : "down"}>
              {[0, 1].map((copy) => (
                <div key={copy} className="retro-cover-run">
                  {col.map((m, i) => (
                    // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                    <img key={`${m.fileId}-${i}`} src={mediaUrl(m.fileId, 480)} srcSet={mediaSrcSet(m.fileId, [320, 480, 640])} sizes="20vw" alt="" loading={copy === 0 && i < 3 ? "eager" : "lazy"} />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="retro-cover-veil" aria-hidden="true" />
      <div className="relative flex w-full max-w-3xl flex-col items-start gap-5">
        <div className="flex items-center gap-4" data-enter>
          <Image src="/brand/efm-logo-lockup-white.png" alt={t.course} width={96} height={Math.round(96 * LOGO_RATIO)} priority className="h-auto w-16 sm:w-20" />
          <span className="retro-kicker">{t.eyebrow}</span>
        </div>
        <h1 className="retro-cover-year f-display font-black">
          <span className="sr-only">{title}</span>
          {String(year)
            .split("")
            .map((digit, i) => (
              <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
                {digit}
              </span>
            ))}
        </h1>
        <p className="max-w-2xl text-lg retro-muted sm:text-2xl" data-enter style={d(4)}>
          {t.lead}
        </p>
        <p className="text-sm font-bold sm:text-base" data-enter style={d(5)}>
          {t.course} · {dict.site.campus}
        </p>
        <a href="#s-2" className="retro-cta" data-enter style={d(6)}>
          {t.start} <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>,
  );

  // 1b. Vídeo da retrospectiva logo depois da capa: o primeiro impacto; a apresentação segue depois dele
  const retroVideo = RETRO_VIDEOS[year];
  if (retroVideo) {
    add(
      fill(t.retroVideoTitle, { year }),
      <div className="retro-video mx-auto flex w-full max-w-5xl flex-col gap-5">
        <h2 className="t-section font-black" data-enter>
          {fill(t.retroVideoTitle, { year })}
        </h2>
        <div data-enter style={d(1)}>
          <RetroVideo id={retroVideo} title={fill(t.retroVideoTitle, { year })} labels={{ play: dict.videos.play, watch: dict.videos.watch, privacy: dict.videos.privacy }} />
        </div>
      </div>,
    );
  }

  // 2. O ano em números: quatro em destaque (com foto atrás) e o resto em linha
  const statItems = STAT_ORDER.filter((k) => stats[k] > 0);
  const big = statItems.slice(0, 4);
  const small = statItems.slice(4);
  add(
    t.numbersTitle,
    <div className="mx-auto w-full max-w-7xl">
      <h2 className="t-title font-black" data-enter>
        {t.numbersTitle}
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
        {big.map((k, i) => {
          const photo = allPhotos[(i * 5 + 2) % Math.max(1, allPhotos.length)];
          return (
            <li key={k} className="retro-bigstat" data-enter style={d(i + 1)}>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                <img src={mediaUrl(photo.fileId, 480)} alt="" loading="lazy" className="retro-bigstat-img" />
              )}
              <p className="f-display retro-bigstat-value font-black">
                <CountUp value={stats[k]} format={tag} />
              </p>
              <p className="retro-bigstat-label">{statLabel(k)}</p>
            </li>
          );
        })}
      </ul>
      {small.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          {small.map((k, i) => (
            <li key={k} className="flex items-baseline gap-3" data-enter style={d(i + 5)}>
              <span className="f-display text-5xl font-black retro-accent">
                <CountUp value={stats[k]} format={tag} />
              </span>
              <span className="text-lg font-bold">{statLabel(k)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-8 max-w-3xl text-sm retro-muted" data-enter style={d(9)}>
        {fill(t.statsNote, { year })}
      </p>
    </div>,
  );

  // 3. O ritmo do ano: atividades e marcos por mês
  const months = monthActivity(chapters, highlights);
  if (months.some((m) => m.experiences + m.highlights > 0)) {
    add(
      t.rhythmTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {t.rhythmTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {fill(t.rhythmLead, { year })}
        </p>
        <div className="mt-10">
          <RetroRhythm months={months} year={year} locale={locale} labels={{ experiences: t.rhythmExperiences, highlights: t.rhythmHighlights, experience: t.rhythmExperience, highlight: t.rhythmHighlight, peak: t.rhythmPeak, peaks: t.rhythmPeaks }} />
        </div>
      </div>,
    );
  }

  // 4. O mapa: de Joinville até cada cidade do ano
  if (places.filter((p) => !p.home).length > 0) {
    const mapTitle = fill(t.placesTitle, { year });
    add(
      mapTitle,
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <div className="order-2 lg:order-1" data-enter style={d(2)}>
          <RetroMap places={places} labels={{ home: t.mapHome, ocean: t.mapOcean, trip: t.mapTrip }} />
        </div>
        <div className="order-1 flex flex-col gap-5 lg:order-2">
          <h2 className="t-title font-black" data-enter>
            {mapTitle}
          </h2>
          <p className="text-lg retro-muted" data-enter style={d(1)}>
            {t.mapLead}
          </p>
          <dl className="grid grid-cols-2 gap-4" data-enter style={d(3)}>
            <div className="retro-mapstat">
              <dt className="sr-only">{statLabel("cities")}</dt>
              <dd className="f-display text-5xl font-black retro-accent">{stats.cities}</dd>
              <dd className="font-bold">{statLabel("cities")}</dd>
            </div>
            {stats.companies > 0 && (
              <div className="retro-mapstat">
                <dt className="sr-only">{statLabel("companies")}</dt>
                <dd className="f-display text-5xl font-black retro-accent">{stats.companies}</dd>
                <dd className="font-bold">{statLabel("companies")}</dd>
              </div>
            )}
            {km > 0 && (
              <div className="retro-mapstat col-span-2">
                <dt className="sr-only">{t.mapKm}</dt>
                <dd className="f-display text-5xl font-black retro-accent">≈ {new Intl.NumberFormat(tag).format(km)}</dd>
                <dd className="font-bold">{t.mapKm}</dd>
                <dd className="mt-1 text-sm retro-muted">{t.mapKmNote}</dd>
              </div>
            )}
          </dl>
          {orgs.length > 0 && (
            <ul className="flex flex-wrap gap-2" data-enter style={d(4)}>
              {orgs.map((o) => (
                <li key={o.key} className="retro-org">
                  {o.full}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>,
    );
  }

  // 5. Marcos do ano, quatro por slide, em cartões grandes (sem texto cortado)
  // 5a. O curso pelo setor: as viagens e eventos em que a coordenação representou o curso, num slide próprio
  const trips = highlights.filter((h) => h.kind === "viagem");
  const rest = highlights.filter((h) => h.kind !== "viagem");
  const hlDate = (date: string | null) =>
    date ? formatDate(locale, new Date(`${date}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" }) : t.wholeYear;
  if (trips.length > 0) {
    add(
      t.representTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {t.representTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {t.representLead}
        </p>
        <ul className={`mt-6 grid gap-4 ${trips.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {trips.map((h, i) => (
            <li key={h.id} className="retro-hl retro-hl-compact" data-kind={h.kind} data-enter style={d(i + 2)}>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <KindIcon kind={h.kind} className="retro-hl-kind size-5" />
                  <span className="retro-hl-kind">{t.representKind}</span>
                  <span className="text-sm font-bold retro-muted">{hlDate(h.date)}</span>
                </p>
                <p className="mt-2 text-xl font-black leading-snug sm:text-2xl">{h.title}</p>
                {h.summary && <p className="mt-2 retro-muted">{h.summary}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>,
    );
  }

  const hlTitle = fill(t.highlightsTitle, { year });
  const pages = Array.from({ length: Math.ceil(rest.length / 4) }, (_, i) => rest.slice(i * 4, i * 4 + 4));
  pages.forEach((page, pi) => {
    const pageTitle = pages.length > 1 ? `${hlTitle} (${fill(t.highlightsPage, { n: pi + 1, total: pages.length })})` : hlTitle;
    add(
      pageTitle,
      <div className="mx-auto w-full max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="t-title font-black" data-enter>
            {hlTitle}
          </h2>
          {pages.length > 1 && (
            <span className="text-lg font-bold retro-muted tabular-nums" data-enter style={d(1)}>
              {fill(t.highlightsPage, { n: pi + 1, total: pages.length })}
            </span>
          )}
        </div>
        <ul className="mt-8 grid gap-5 lg:grid-cols-2">
          {page.map((h, i) => (
            <li key={h.id} className="retro-hl" data-kind={h.kind} data-enter style={d(i + 2)}>
              <div className="retro-hl-media" aria-hidden="true">
                {h.coverId ? (
                  // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                  <img src={mediaUrl(h.coverId, 480)} srcSet={mediaSrcSet(h.coverId, [320, 480, 640])} sizes="12rem" alt="" loading="lazy" />
                ) : (
                  <KindIcon kind={h.kind} className="size-10" />
                )}
              </div>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="retro-hl-kind">{t.highlightKinds[h.kind]}</span>
                  <span className="text-sm font-bold retro-muted">{hlDate(h.date)}</span>
                </p>
                <p className="mt-2 text-xl font-black leading-snug sm:text-2xl">{h.title}</p>
                {h.summary && <p className="mt-2 retro-muted">{h.summary}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>,
    );
  });

  // 6. A linha do ano (índice dos capítulos, que vêm logo depois)
  const lineTitle = fill(t.lineTitle, { year });
  if (chapters.length > 0) {
    const firstChapter = titles.length + 2; // a linha é o próximo slide; os capítulos vêm em seguida (1-based)
    add(
      lineTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {lineTitle}
        </h2>
        <p className="mt-3 text-lg retro-muted" data-enter style={d(1)}>
          {t.lineLead}
        </p>
        <ol className="retro-line mt-10 flex flex-col gap-6 lg:gap-4">
          {chapters.map((c, i) => (
            <li key={c.item.id} className="retro-line-stop" data-enter style={d(i + 2)}>
              <a href={`#s-${firstChapter + i}`} className="group block rounded">
                <span className="meta block retro-accent">{dateLabel(c.date)}</span>
                <span className="mt-1 block font-bold leading-snug group-hover:underline">{shortTitle(c.item.title)}</span>
                <span className="mt-1 block text-sm retro-muted">{dict.experiences.kinds[c.kind]}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>,
    );
  }

  // 7. Um capítulo por atividade: foto de ponta a ponta, texto embaixo
  chapters.forEach((c, i) => {
    const strip = c.photos.slice(0, 4);
    const more = c.photos.length - strip.length;
    const day = new Intl.DateTimeFormat(tag, { day: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(c.date));
    const month = new Intl.DateTimeFormat(tag, { month: "short", timeZone: "America/Sao_Paulo" }).format(new Date(c.date)).replace(".", "");
    add(
      shortTitle(c.item.title),
      <div className="retro-chapter">
        <div className="retro-chapter-bg retro-kb" style={KB[i % KB.length]} aria-hidden="true">
          {c.coverId ? (
            // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
            <img {...mediaImage(c.coverId, "hero")} alt="" loading="lazy" />
          ) : (
            <FallbackCover label={dict.experiences.kinds[c.kind]} />
          )}
        </div>
        <div className="retro-chapter-veil" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-7xl items-end gap-6 lg:grid-cols-[1fr_auto]">
          <div className="flex max-w-3xl flex-col gap-3">
            <div className="flex items-end gap-4" data-enter>
              <p className="retro-chapter-date f-display font-black" aria-hidden="true">
                <span>{day}</span>
                <span>{month}</span>
              </p>
              <p className="pb-2 text-lg font-bold">
                {dict.experiences.kinds[c.kind]}
                <span className="retro-muted tabular-nums"> · {fill(t.highlightsPage, { n: i + 1, total: chapters.length })}</span>
              </p>
            </div>
            <p className="sr-only">{dateLabel(c.date)}</p>
            <h2 className={`${c.item.title.length > 48 ? "t-section" : "t-title"} font-black`} data-enter style={d(1)}>
              {c.item.title}
            </h2>
            {c.item.event_place && (
              <p className="font-bold retro-accent" data-enter style={d(2)}>
                {c.item.event_place}
              </p>
            )}
            {c.item.summary && (
              <p className="line-clamp-3 text-lg text-white/85" data-enter style={d(3)}>
                {c.item.summary}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2" data-enter style={d(4)}>
              {c.participants !== null && (
                <p className="text-lg font-bold">
                  <span className="f-display text-4xl font-black retro-accent">{c.participants}</span> {fill(t.participants, { n: "" }).trim()}
                </p>
              )}
              <Link href={localizePath(locale, `/experiencias/${c.item.slug}`)} className="retro-link">
                {t.readMore} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          {strip.length > 0 && (
            <ul className="retro-strip grid w-full max-w-sm grid-cols-4 gap-2 lg:w-80" data-enter style={d(5)}>
              {strip.map((p, k) => (
                <li key={p.fileId} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                  <img src={mediaUrl(p.fileId, 240)} srcSet={mediaSrcSet(p.fileId, [240, 320])} sizes="80px" alt={p.alt} loading="lazy" />
                  {k === strip.length - 1 && more > 0 && (
                    <span className="absolute inset-0 grid place-items-center rounded-[10px] bg-black/60 text-xs font-black">{fill(t.morePhotos, { n: more })}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>,
    );
  });

  // 8. Mural de fotos do ano
  const wall = allPhotos.slice(0, 32);
  // o mural só fecha a grade 8 x 4 com 32 fotos; com menos, repete as primeiras
  while (wall.length > 0 && wall.length < 32 && allPhotos.length >= 8) wall.push(allPhotos[wall.length % allPhotos.length]);
  if (wall.length >= 8) {
    const wallTitle = fill(t.wallTitle, { n: new Intl.NumberFormat(tag).format(stats.photos + chapters.filter((c) => c.coverId).length) });
    add(
      wallTitle,
      <div className="retro-wall">
        <ul aria-hidden="true" className="retro-wall-grid">
          {wall.map((m, i) => (
            <li key={`${m.fileId}-${i}`} style={d(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
              <img src={mediaUrl(m.fileId, 320)} srcSet={mediaSrcSet(m.fileId, [240, 320, 480])} sizes="14vw" alt="" />
            </li>
          ))}
        </ul>
        <div className="retro-wall-card" data-enter style={d(6)}>
          <h2 className="t-title font-black">{wallTitle}</h2>
          <p className="mt-2 text-lg retro-muted">{fill(t.wallLead, { year })}</p>
        </div>
      </div>,
    );
  }

  // 9. Projetos
  const projects = retro.projects
    .map((p) => ({ p, text: projectText(p, locale) }))
    .filter((x): x is { p: typeof x.p; text: { name: string; summary: string } } => x.text !== null)
    .slice(0, 8);
  if (projects.length > 0) {
    const label = (category: string) => dict.portal.projectCategory[category as keyof Dictionary["portal"]["projectCategory"]] ?? dict.portal.projectCategory.other;
    add(
      t.projectsTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {t.projectsTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {t.projectsLead}
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {projects.map(({ p, text }, i) => {
            const cover = retro.projectCovers[p.id];
            return (
              <li key={p.id} className="retro-proj" data-category={categoryKey(p.category)} data-enter style={d(i + 2)}>
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                  <img {...mediaImage(cover, "card")} alt="" loading="lazy" className="retro-proj-photo" />
                ) : (
                  <span className="retro-proj-icon">
                    <ProjectIcon slug={p.slug} category={p.category} className="size-8" />
                  </span>
                )}
                <p className="retro-proj-cat">{label(p.category)}</p>
                <ProjectName href={localizePath(locale, `/projetos/${p.slug}`)} name={text.name} />
                {text.summary && <p className="retro-proj-summary">{text.summary}</p>}
              </li>
            );
          })}
        </ul>
      </div>,
    );
  }

  // 9a. FerroCards: as cartas do primeiro lote, como projeto de integração entre alunos e empresas
  if (year === FERROCARDS_YEAR) {
    add(
      t.ferroTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {t.ferroTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {t.ferroLead}
        </p>
        <div className="mt-6" data-enter style={d(2)}>
          <RetroFerroCards locale={locale} points={[t.ferroPoint1, t.ferroPoint2, t.ferroPoint3]} />
        </div>
      </div>,
    );
  }

  // 9b. Instagram do curso (Comunica Ferro): números dos resumos mensais, sem estimar mês faltante
  const social = INSTAGRAM[year];
  if (social) {
    add(
      t.socialTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {t.socialTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {fill(t.socialLead, { year })}
        </p>
        <div className="mt-6" data-enter style={d(2)}>
          <RetroInstagram data={social} year={year} locale={locale} compact labels={socialLabels(t)} />
        </div>
      </div>,
    );
  }

  // 10. Vídeo (um por vez, YouTube só depois do clique)
  if (shorts.length > 0) {
    add(t.videoTitle, <ShortsStrip videos={shorts} labels={{ ...dict.videos, eyebrow: t.videoTitle }} tone="canvas" />);
  }

  // 11. Encerramento: o ano resumido numa linha e o trem saindo
  const others = years.filter((y) => y !== year);
  const recap = (["visits", "talks", "companies", "cities"] as const).filter((k) => stats[k] > 0);
  add(
    t.closingTitle,
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 text-center">
      <Image src="/brand/efm-logo-lockup-white.png" alt={t.course} width={120} height={Math.round(120 * LOGO_RATIO)} className="h-auto w-20 sm:w-28" data-enter />
      <h2 className="t-title font-black" data-enter style={d(1)}>
        {t.closingTitle}
      </h2>
      {recap.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3" data-enter style={d(2)}>
          {recap.map((k) => (
            <li key={k} className="flex items-baseline gap-2">
              <span className="f-display text-4xl font-black retro-accent">{stats[k]}</span>
              <span className="font-bold">{statLabel(k)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="max-w-2xl text-lg retro-muted" data-enter style={d(3)}>
        {fill(t.closingLead, { year, next: year + 1 })}
      </p>
      <div className="relative my-2 h-28 w-full overflow-hidden sm:h-32" aria-hidden="true" data-enter style={d(4)}>
        <span className="absolute inset-x-0 bottom-1 h-1.5 border-y border-[#4a5058]" />
        <span className="retro-closing-train absolute bottom-1 w-72 sm:w-[26rem]">
          <Locomotive running cars={3} className="w-full" />
        </span>
      </div>
      <nav aria-label={t.closingLinks} className="flex flex-wrap justify-center gap-3" data-enter style={d(5)}>
        {[
          { href: retroPaths.year(year), label: t.backToPage },
          { href: "/experiencias", label: dict.nav.experiences },
          { href: "/curso", label: dict.nav.course },
        ].map((l) => (
          <Link key={l.href} href={localizePath(locale, l.href)} className="retro-btn px-5">
            {l.label}
          </Link>
        ))}
      </nav>
      {others.length > 0 && (
        <nav aria-label={t.otherYears} className="flex flex-wrap items-center justify-center gap-2 text-sm" data-enter style={d(6)}>
          <span className="retro-muted">{t.otherYears}:</span>
          {others.map((y) => (
            <Link key={y} href={localizePath(locale, retroPaths.deck(y))} className="retro-link">
              {y}
            </Link>
          ))}
        </nav>
      )}
    </div>,
  );

  return { slides, titles };
}

function ProjectName({ href, name }: { href: string; name: string }) {
  return (
    <Link href={href} className="text-lg font-black leading-snug underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline">
      {name}
    </Link>
  );
}
