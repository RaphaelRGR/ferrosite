import type { CSSProperties } from "react";
import { LOCALE_TAGS, type Locale } from "@/i18n/config";
import { socialTotals, type SocialYear } from "@/content/social";
import type { Dictionary } from "@/i18n/dictionaries";
import "./retro-instagram.css";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

export interface RetroInstagramLabels {
  followers: string;
  followersDelta: string;
  peak: string;
  reach: string;
  views: string;
  viewsNote: string;
  noData: string;
  talk: string;
}

export const socialLabels = (t: Dictionary["retrospective"]): RetroInstagramLabels => ({
  followers: t.socialFollowers,
  followersDelta: t.socialFollowersDelta,
  peak: t.socialPeak,
  reach: t.socialReach,
  views: t.socialViews,
  viewsNote: t.socialViewsNote,
  noData: t.socialNoData,
  talk: t.socialTalk,
});

/**
 * O curso no Instagram (Comunica Ferro): três números do ano, as visualizações mês a mês (com os seguidores
 * embaixo de cada mês) e o que não cabe em número: directs e comentários de quem quer entrar no curso.
 * Sobre fundo escuro (faixa da página ou slide). Mês sem resumo do Instagram aparece como "sem dado".
 */
export function RetroInstagram({ data, year, locale, labels, compact = false }: { data: SocialYear; year: number; locale: Locale; labels: RetroInstagramLabels; compact?: boolean }) {
  const tag = LOCALE_TAGS[locale];
  const n = new Intl.NumberFormat(tag);
  const short = new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 });
  const month = (m: number, style: "short" | "long") => new Intl.DateTimeFormat(tag, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(year, m - 1, 15))).replace(".", "");
  const { views, peak, reach, gained } = socialTotals(data);
  const max = Math.max(1, ...data.months.map((m) => m.views ?? 0));

  return (
    <div className={`ig ${compact ? "ig-compact" : ""}`}>
      <ul className="ig-stats">
        <li>
          <span className="ig-value">{n.format(data.followers)}</span>
          <span className="ig-label">{labels.followers}</span>
          <span className="ig-note">{fill(labels.followersDelta, { n: n.format(gained) })}</span>
        </li>
        {peak?.views != null && (
          <li>
            <span className="ig-value">{short.format(peak.views)}</span>
            <span className="ig-label">{fill(labels.peak, { month: month(peak.month, "long") })}</span>
          </li>
        )}
        {reach?.nonFollowers != null && (
          <li>
            <span className="ig-value">{reach.nonFollowers}%</span>
            <span className="ig-label">{fill(labels.reach, { month: month(reach.month, "long") })}</span>
          </li>
        )}
      </ul>

      <figure className="ig-chart">
        <figcaption className="ig-chart-title">{fill(labels.views, { n: short.format(views) })}</figcaption>
        <ol className="ig-bars" style={{ "--cols": data.months.length } as CSSProperties}>
          {data.months.map((m, i) => {
            const empty = m.views === null;
            const isPeak = peak?.month === m.month;
            return (
              <li key={m.month} className="ig-col" data-empty={empty || undefined} data-peak={isPeak || undefined} style={{ "--i": i, "--h": `${((m.views ?? 0) / max) * 100}%` } as CSSProperties}>
                <span className="ig-col-value">{empty ? labels.noData : short.format(m.views!)}</span>
                <span className="ig-bar" aria-hidden="true" />
                <span className="ig-col-month">{month(m.month, "short")}</span>
                <span className="ig-col-followers">{m.followers === null ? "" : n.format(m.followers)}</span>
              </li>
            );
          })}
        </ol>
        <p className="ig-chart-note">{labels.viewsNote}</p>
      </figure>

      <p className="ig-talk">
        {labels.talk}{" "}
        <a href={data.url} target="_blank" rel="noreferrer" className="ig-link">
          @{data.handle} ↗
        </a>
      </p>
    </div>
  );
}
