import Link from "next/link";
import type { CSSProperties } from "react";
import { Locomotive } from "@/components/public/motion/Locomotive";
import { retroPaths } from "@/components/public/retrospective/paths";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LOCALE_TAGS, localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { mediaUrl, mediaSrcSet } from "@/lib/content/media";
import { retroOrgs } from "@/lib/content/places";
import type { Retrospective } from "@/lib/content/retrospective";
import "./home-retro.css";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/**
 * Primeira dobra da Home (RETRO-003): a Retrospectiva do ano em destaque, antes de tudo. Faixa escura com o
 * logo do curso, o ano grande, três fotos do ano em leque, números do ano, as paradas do ano e o trem do
 * curso passando. Só aparece se o ano tem retrospectiva publicada (experiência ou marco).
 */
export function HomeRetroBanner({ retro, locale, dict }: { retro: Retrospective; locale: Locale; dict: Dictionary }) {
  const t = dict.retrospective;
  const b = t.banner;
  const { year, stats } = retro;
  const plural = new Intl.PluralRules(LOCALE_TAGS[locale]);
  const label = (k: "experiences" | "highlights" | "visits") => (plural.select(stats[k]) === "one" ? t.statsOne[k] : t.stats[k]);
  const chips = (["experiences", "visits", "highlights"] as const).filter((k) => stats[k] > 0).map((k) => ({ k, n: stats[k], label: label(k) }));
  const orgs = retroOrgs(retro.places);
  const photos = retro.mosaic.slice(0, 3);
  const digits = String(year).split("");
  const stops = retro.places.map((p) => p.name.replace(/\s*\([A-Z]{2}\)$/, ""));

  return (
    <section aria-labelledby="retro-home" className="hr">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-6 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pb-8 lg:pt-14">
        <div className="relative z-10 flex flex-col items-start gap-5">
          <div className="hr-in flex items-center gap-4" style={{ "--i": 0 } as CSSProperties}>
            <BrandLogo onDark width={58} priority />
            <span className="hr-pill">
              <span aria-hidden="true">★</span> {b.eyebrow}
            </span>
          </div>
          <h2 id="retro-home" className="flex flex-col gap-2">
            <span className="sr-only">{fill(b.title, { year })}</span>
            <span aria-hidden="true" className="hr-year f-display font-black">
              {digits.map((d, i) => (
                <span key={i} style={{ "--i": i } as CSSProperties}>
                  {d}
                </span>
              ))}
            </span>
            <span aria-hidden="true" className="hr-in t-section font-black" style={{ "--i": 4 } as CSSProperties}>
              {fill(b.title, { year })}
            </span>
          </h2>
          <p className="hr-in hr-muted t-lead max-w-xl" style={{ "--i": 5 } as CSSProperties}>
            {fill(b.lead, { year })}
          </p>
          {chips.length > 0 && (
            <ul className="hr-in flex flex-wrap gap-2" style={{ "--i": 6 } as CSSProperties}>
              {chips.map((c) => (
                <li key={c.k} className="hr-chip">
                  <strong className="f-display">{c.n}</strong> {c.label}
                </li>
              ))}
              {orgs.length > 0 && (
                <li className="hr-chip">
                  <strong className="f-display">{orgs.length}</strong> {orgs.length === 1 ? b.org : b.orgs}
                </li>
              )}
            </ul>
          )}
          <div className="hr-in flex w-full flex-col gap-3 sm:w-auto sm:flex-row" style={{ "--i": 7 } as CSSProperties}>
            <Link href={localizePath(locale, retroPaths.year(year))} className="hr-btn hr-btn-primary">
              {b.open} <span aria-hidden="true">→</span>
            </Link>
            <Link href={localizePath(locale, retroPaths.deck(year))} className="hr-btn hr-btn-ghost">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              {b.present}
            </Link>
          </div>
        </div>

        {photos.length > 0 && (
          <Link href={localizePath(locale, retroPaths.year(year))} tabIndex={-1} aria-hidden="true" className="hr-fan" data-count={photos.length}>
            {photos.map((p, i) => (
              <span key={p.fileId} className="hr-photo" style={{ "--i": i } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element -- proxy próprio (/api/midia) */}
                <img src={mediaUrl(p.fileId, i === 0 ? 960 : 640)} srcSet={mediaSrcSet(p.fileId, i === 0 ? [640, 960] : [480, 640])} sizes="(min-width: 1024px) 28vw, 70vw" alt="" fetchPriority={i === 0 ? "high" : undefined} />
              </span>
            ))}
            <span className="hr-stamp f-display font-black">{year}</span>
          </Link>
        )}
      </div>

      {/* trilho com o trem do curso e as paradas do ano */}
      <div aria-hidden="true" className="hr-track">
        {stops.length > 1 && (
          <div className="hr-stops">
            {stops.map((s, i) => (
              <span key={s}>
                {i > 0 && <span className="hr-arrow">→</span>}
                {s}
              </span>
            ))}
          </div>
        )}
        <span className="hr-train">
          <Locomotive running cars={2} className="w-full" />
        </span>
      </div>
    </section>
  );
}
