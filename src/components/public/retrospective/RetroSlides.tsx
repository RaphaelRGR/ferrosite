import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { FallbackCover } from "@/components/public/experiences/ExperienceCard";
import { Locomotive } from "@/components/public/motion/Locomotive";
import { CategoryChip, ProjectPoster } from "@/components/public/projects/ProjectCover";
import { projectText } from "@/components/public/projects/ProjectCards";
import { ShortsStrip } from "@/components/public/ShortsStrip";
import { LOGO_RATIO } from "@/components/ui/BrandLogo";
import { LOCALE_TAGS, localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/i18n/format";
import { mediaImage, mediaSrcSet, mediaUrl } from "@/lib/content/media";
import { retroOrgs } from "@/lib/content/places";
import { shortTitle, type RetroStats, type Retrospective } from "@/lib/content/retrospective";
import type { ShortVideo } from "@/lib/content/videos";
import { CountUp } from "./CountUp";
import { retroPaths } from "./paths";

/** Atraso de entrada em cascata (`--d` em retro.css). */
const d = (n: number) => ({ "--d": n }) as CSSProperties;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

const STAT_ORDER: Array<keyof RetroStats> = ["experiences", "highlights", "visits", "talks", "events", "visitParticipants", "photos", "projects"];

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
  const { year, chapters, stats } = retro;
  const slides: ReactNode[] = [];
  const titles: string[] = [];
  const add = (title: string, node: ReactNode) => {
    titles.push(title);
    slides.push(node);
  };
  const title = fill(t.title, { year });
  const dateLabel = (iso: string) => formatDate(locale, new Date(iso), { day: "numeric", month: "long" });
  const { highlights } = retro;
  // capítulos começam depois de capa, números, marcos (se houver) e linha (se houver)
  const places = retro.places;
  const orgs = retroOrgs(places);
  const hasRoute = places.length >= 2;
  const chapterSlide = (i: number) => 2 + (highlights.length > 0 ? 1 : 0) + (hasRoute ? 1 : 0) + (chapters.length > 0 ? 1 : 0) + i + 1;

  // 1. Capa
  add(
    title,
    <div className="relative flex min-h-full flex-1 flex-col justify-center">
      {retro.mosaic.length === 0 && (
        // sem fotos autorizadas: trilhos em perspectiva no lugar do mosaico
        <svg aria-hidden="true" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute bottom-0 right-0 -z-10 hidden h-[85%] w-1/2 retro-accent opacity-25 lg:block" fill="none" stroke="currentColor">
          {Array.from({ length: 11 }, (_, i) => {
            const k = i / 10;
            const y = 300 - k * k * 200;
            const half = 190 - k * 165;
            return <line key={i} x1={200 - half} y1={y} x2={200 + half} y2={y} strokeWidth={10 - k * 8} strokeLinecap="round" />;
          })}
          <line x1="60" y1="300" x2="188" y2="100" strokeWidth="6" />
          <line x1="340" y1="300" x2="212" y2="100" strokeWidth="6" />
        </svg>
      )}
      {retro.mosaic.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute -inset-[clamp(1.5rem,4vw,4rem)] -z-10 overflow-hidden">
          <div className="retro-mosaic">
            {Array.from({ length: 18 }, (_, i) => retro.mosaic[i % retro.mosaic.length]).map((m, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
              <img key={i} src={mediaUrl(m.fileId, 320)} srcSet={mediaSrcSet(m.fileId, [240, 320, 480])} sizes="17vw" alt="" loading={i < 6 ? "eager" : "lazy"} />
            ))}
          </div>
          <div className="retro-veil" />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-6">
        <Image src="/brand/efm-logo-lockup-white.png" alt={t.course} width={96} height={Math.round(96 * LOGO_RATIO)} priority className="h-auto w-16 sm:w-24" data-enter style={d(0)} />
        <div>
          <p className="text-lg font-bold retro-accent" data-enter style={d(1)}>
            {t.eyebrow}
          </p>
          <h1 className="f-display retro-year font-black" data-enter style={d(2)}>
            <span className="sr-only">{title}</span>
            <span aria-hidden="true">{year}</span>
          </h1>
        </div>
        <p className="max-w-2xl text-lg retro-muted sm:text-xl" data-enter style={d(3)}>
          {t.lead}
        </p>
        <p className="text-sm font-bold" data-enter style={d(4)}>
          {t.course} · {dict.site.campus}
        </p>
        <a href="#s-2" className="retro-cta" data-enter style={d(5)}>
          {t.start} <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>,
  );

  // 2. O ano em números
  const plural = new Intl.PluralRules(LOCALE_TAGS[locale]);
  const statItems = STAT_ORDER.filter((k) => (k === "experiences" ? stats.experiences > 0 || stats.highlights === 0 : stats[k] > 0));
  add(
    t.numbersTitle,
    <div className="mx-auto w-full max-w-7xl">
      <h2 className="t-title font-black" data-enter>
        {t.numbersTitle}
      </h2>
      <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {statItems.map((k, i) => (
          <li key={k} className="retro-stat" data-enter style={d(i + 1)}>
            <p className="f-display retro-stat-value font-black retro-accent">
              <CountUp value={stats[k]} format={LOCALE_TAGS[locale]} />
            </p>
            <p className="mt-2 text-lg font-bold">{plural.select(stats[k]) === "one" ? t.statsOne[k] : t.stats[k]}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 max-w-3xl text-sm retro-muted" data-enter style={d(statItems.length + 1)}>
        {t.statsNote}
      </p>
    </div>,
  );

  // 3. Marcos do ano (cadastrados e publicados pela coordenação)
  if (highlights.length > 0) {
    const hlTitle = fill(t.highlightsTitle, { year });
    const shown = highlights.slice(0, 6);
    add(
      hlTitle,
      <div className="mx-auto w-full max-w-7xl">
        <h2 className="t-title font-black" data-enter>
          {hlTitle}
        </h2>
        <p className="mt-3 max-w-3xl text-lg retro-muted" data-enter style={d(1)}>
          {t.highlightsLead}
        </p>
        <ul className={`mt-8 grid gap-4 sm:grid-cols-2 ${shown.length >= 3 ? "lg:grid-cols-3" : ""}`}>
          {shown.map((h, i) => (
            <li key={h.id} className="retro-highlight" data-enter style={d(i + 2)}>
              {h.coverId && (
                // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
                <img {...mediaImage(h.coverId, "card")} alt="" loading="lazy" className="aspect-[16/9] w-full rounded-xl object-cover" />
              )}
              <p className="flex flex-wrap items-center gap-2">
                <span className="retro-badge">{t.highlightKinds[h.kind]}</span>
                <span className="meta">{h.date ? formatDate(locale, new Date(`${h.date}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" }) : t.wholeYear}</span>
              </p>
              <p className="text-xl font-black leading-snug">{h.title}</p>
              {h.summary && <p className="retro-muted line-clamp-4">{h.summary}</p>}
            </li>
          ))}
        </ul>
      </div>,
    );
  }

  // 3b. Por onde passamos (cidades como estações e as empresas do ano)
  if (hasRoute) {
    const routeTitle = fill(t.placesTitle, { year });
    add(
      routeTitle,
      <div className="mx-auto w-full max-w-7xl">
        <p className="retro-badge" data-enter>
          {fill(t.placesCount, { places: places.length, orgs: orgs.length })}
        </p>
        <h2 className="t-title mt-4 font-black" data-enter style={d(1)}>
          {routeTitle}
        </h2>
        <ol className="retro-route mt-10">
          {places.map((p, i) => (
            <li key={p.name} className="retro-route-stop" data-home={p.home || undefined} data-enter style={d(i + 2)}>
              <span aria-hidden="true" className="retro-route-dot">{p.home ? "★" : i}</span>
              <p className="text-xs font-bold uppercase tracking-wide retro-muted">{p.home ? t.placesHome : new Intl.DateTimeFormat(LOCALE_TAGS[locale], { month: "long", timeZone: "America/Sao_Paulo" }).format(new Date(p.firstDate))}</p>
              <p className="mt-1 text-2xl font-black leading-tight">{p.name}</p>
              {p.orgs.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {p.orgs.map((o) => (
                    <li key={o.key} className="retro-badge" title={o.full}>
                      {o.name}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>,
    );
  }

  // 4. A linha do ano
  const lineTitle = fill(t.lineTitle, { year });
  if (chapters.length > 0) add(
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
            <a href={`#s-${chapterSlide(i)}`} className="group block rounded">
              <span className="meta block retro-accent">{dateLabel(c.date)}</span>
              <span className="mt-1 block font-bold leading-snug group-hover:underline">{shortTitle(c.item.title)}</span>
              <span className="mt-1 block text-sm retro-muted">{dict.experiences.kinds[c.kind]}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>,
  );

  // 5. Um capítulo por experiência
  chapters.forEach((c, i) => {
    const flip = i % 2 === 1;
    const strip = c.photos.slice(0, 4);
    const more = c.photos.length - strip.length;
    add(
      shortTitle(c.item.title),
      <div className="mx-auto grid w-full max-w-7xl items-center gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <div className={`retro-photo retro-kb aspect-[4/3] lg:aspect-auto lg:h-[min(62vh,38rem)] ${flip ? "lg:order-2" : ""}`} style={KB[i % KB.length]} data-enter>
          {c.coverId ? (
            // eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia)
            <img {...mediaImage(c.coverId, "feature")} alt={c.item.cover_alt} loading="lazy" />
          ) : (
            <FallbackCover label={dict.experiences.kinds[c.kind]} />
          )}
        </div>
        <div className="flex flex-col gap-4">
          <p className="flex flex-wrap items-center gap-2" data-enter style={d(1)}>
            <span className="retro-badge">{fill(t.station, { n: i + 1 })}</span>
            <span className="retro-badge">{dict.experiences.kinds[c.kind]}</span>
          </p>
          <p className="meta" data-enter style={d(2)}>
            {dateLabel(c.date)}
            {c.item.event_place ? ` · ${c.item.event_place}` : ""}
          </p>
          <h2 className={`${c.item.title.length > 48 ? "t-section" : "t-title"} font-black`} data-enter style={d(3)}>
            {c.item.title}
          </h2>
          {c.item.summary && (
            <p className="text-lg retro-muted" data-enter style={d(4)}>
              {c.item.summary}
            </p>
          )}
          {c.participants !== null && (
            <p className="text-lg font-bold" data-enter style={d(5)}>
              <span className="f-display text-3xl font-black retro-accent">{c.participants}</span> {fill(t.participants, { n: "" }).trim()}
            </p>
          )}
          {strip.length > 0 && (
            <ul className="retro-strip grid max-w-md grid-cols-4 gap-2" data-enter style={d(6)}>
              {strip.map((p, k) => (
                <li key={p.fileId} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                  <img src={mediaUrl(p.fileId, 240)} srcSet={mediaSrcSet(p.fileId, [240, 320])} sizes="110px" alt={p.alt} loading="lazy" />
                  {k === strip.length - 1 && more > 0 && (
                    <span className="absolute inset-0 grid place-items-center rounded-[10px] bg-black/60 text-sm font-black">{fill(t.morePhotos, { n: more })}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p data-enter style={d(7)}>
            <Link href={localizePath(locale, `/experiencias/${c.item.slug}`)} className="retro-link">
              {t.readMore} <span aria-hidden="true">→</span>
            </Link>
          </p>
        </div>
      </div>,
    );
  });

  // 6. Projetos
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
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map(({ p, text }, i) => {
            const cover = retro.projectCovers[p.id];
            return (
              <li key={p.id} className="relative overflow-hidden rounded-2xl border border-line bg-surface" data-enter style={d(i + 2)}>
                {cover ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                    <img {...mediaImage(cover, "card")} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
                    <div className="flex flex-col gap-2 p-4">
                      <CategoryChip category={p.category} label={label(p.category)} />
                      <ProjectName href={localizePath(locale, `/projetos/${p.slug}`)} name={text.name} />
                    </div>
                  </>
                ) : (
                  <ProjectPoster category={p.category} className="flex min-h-44 flex-col p-4">
                    <CategoryChip category={p.category} label={label(p.category)} />
                    <ProjectName href={localizePath(locale, `/projetos/${p.slug}`)} name={text.name} />
                  </ProjectPoster>
                )}
              </li>
            );
          })}
        </ul>
      </div>,
    );
  }

  // 7. Vídeo (um por vez, YouTube só depois do clique)
  if (shorts.length > 0) {
    add(t.videoTitle, <ShortsStrip videos={shorts} labels={{ ...dict.videos, eyebrow: t.videoTitle }} tone="canvas" />);
  }

  // 8. Encerramento
  const others = years.filter((y) => y !== year);
  add(
    t.closingTitle,
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 text-center">
      <Image src="/brand/efm-logo-lockup-white.png" alt={t.course} width={80} height={Math.round(80 * LOGO_RATIO)} className="h-auto w-14 sm:w-20" data-enter />
      <h2 className="t-title font-black" data-enter style={d(1)}>
        {t.closingTitle}
      </h2>
      <p className="max-w-2xl text-lg retro-muted" data-enter style={d(2)}>
        {fill(t.closingLead, { year, next: year + 1 })}
      </p>
      <div className="relative my-4 h-14 w-full max-w-xl overflow-hidden" aria-hidden="true" data-enter style={d(3)}>
        <span className="absolute inset-x-0 bottom-1 h-1.5 border-y border-[#4a5058]" />
        <span className="retro-closing-train absolute bottom-1 w-40">
          <Locomotive running cars={2} className="w-full" />
        </span>
      </div>
      <nav aria-label={t.closingLinks} className="flex flex-wrap justify-center gap-3" data-enter style={d(4)}>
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
        <nav aria-label={t.otherYears} className="flex flex-wrap items-center justify-center gap-2 text-sm" data-enter style={d(5)}>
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
