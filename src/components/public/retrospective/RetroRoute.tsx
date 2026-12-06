import type { CSSProperties } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LOCALE_TAGS, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { retroOrgs, type RetroPlace } from "@/lib/content/places";
import { RetroMap } from "./RetroMap";
import "./retro-route.css";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/**
 * "Por onde passamos" (RETRO-003): as cidades do ano como estações de uma linha de metrô, com o trem do
 * curso andando pela linha conforme a rolagem; embaixo, a parede das empresas que estiveram com o curso
 * (nomes em letreiro, rolando devagar). Tudo vem das experiências publicadas (lib/content/places.ts).
 */
export function RetroRoute({ places, year, t, locale }: { places: RetroPlace[]; year: number; t: Dictionary["retrospective"]; locale: Locale }) {
  if (places.length < 2) return null;
  const orgs = retroOrgs(places);
  // a faixa precisa passar da largura da tela: repete a lista até ter uns 8 nomes
  const marquee = orgs.length > 0 ? Array.from({ length: Math.ceil(8 / orgs.length) }, () => orgs).flat() : [];
  const month = (iso: string) => new Intl.DateTimeFormat(LOCALE_TAGS[locale], { month: "long", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

  return (
    <section aria-labelledby="rota" className="rp-route section-regular">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="rp-route-eyebrow">{fill(t.placesCount, { places: places.length, orgs: orgs.length })}</p>
            <h2 id="rota" className="t-title mt-3 font-black">
              {fill(t.placesTitle, { year })}
            </h2>
            <p className="t-lead rp-board-muted mt-3">{t.placesLead}</p>
          </div>
          <BrandLogo onDark width={88} className="rp-route-logo" />
        </div>

        <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1.35fr_1fr]">
        <div data-reveal>
          <RetroMap places={places} labels={{ home: t.mapHome, ocean: t.mapOcean, trip: t.mapTrip }} />
        </div>
        <div className="rp-map rp-map-vertical">
          <span aria-hidden="true" className="rp-map-rail" />
          <ol data-reveal-group className="rp-map-stops" style={{ "--n": places.length } as CSSProperties}>
            {places.map((p, i) => (
              <li key={p.name} className="rp-map-stop" data-home={p.home || undefined}>
                <span aria-hidden="true" className="rp-map-dot">
                  {p.home ? "★" : i}
                </span>
                <div className="rp-map-label">
                  <p className="text-xs font-bold uppercase tracking-wide rp-board-muted">{p.home ? t.placesHome : p.slugs.length === 0 ? t.mapTrip : month(p.firstDate)}</p>
                  <h3 className="mt-1 text-xl font-black leading-tight sm:text-2xl">{p.name}</h3>
                  {p.home && p.orgs.length > 0 && <p className="mt-1 text-sm rp-board-muted">{t.placesHomeNote}</p>}
                  {p.orgs.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {p.orgs.map((o) => (
                        <li key={o.key} className="rp-org-badge" title={o.full}>
                          {o.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        </div>
      </div>

      {marquee.length > 0 && (
        <div className="rp-orgs mt-16">
          <h3 className="sr-only">{t.orgsTitle}</h3>
          <ul className="sr-only">
            {orgs.map((o) => (
              <li key={o.key}>{o.full}</li>
            ))}
          </ul>
          <p aria-hidden="true" className="mx-auto mb-5 max-w-7xl px-4 text-sm font-bold rp-board-muted sm:px-6">
            {t.orgsTitle}
          </p>
          <ul aria-hidden="true" className="rp-orgs-static mx-auto max-w-7xl px-4 sm:px-6">
            {orgs.map((o) => (
              <li key={o.key} className="rp-wordmark">
                {o.full}
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="rp-marquee">
            <div className="rp-marquee-track">
              {[0, 1].map((copy) => (
                <div key={copy} className="rp-marquee-group">
                  {marquee.map((o, i) => (
                    <span key={`${o.key}-${i}`} className="rp-marquee-item">
                      <span className="rp-wordmark">{o.full}</span>
                      <span className="rp-marquee-sep">●</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
