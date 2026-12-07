import type { CSSProperties } from "react";
import { LOCALE_TAGS, type Locale } from "@/i18n/config";
import "./retro-rhythm.css";

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/**
 * "O ritmo do ano" (RETRO-003): uma barra por mês com as atividades (laranja) e os marcos com data (amarelo),
 * e o mês mais movimentado em destaque. As barras crescem quando o gráfico entra em cena.
 * Sobre fundo escuro (faixa da página ou slide).
 */
export function RetroRhythm({ months, year, locale, labels }: {
  months: Array<{ month: number; experiences: number; highlights: number }>;
  year: number;
  locale: Locale;
  labels: { experiences: string; highlights: string; experience: string; highlight: string; peak: string; peaks: string };
}) {
  const tag = LOCALE_TAGS[locale];
  const total = (m: (typeof months)[number]) => m.experiences + m.highlights;
  const max = Math.max(1, ...months.map(total));
  const top = Math.max(...months.map(total));
  const peaks = top > 0 ? months.filter((m) => total(m) === top) : [];
  const name = (m: number, style: "short" | "long") => new Intl.DateTimeFormat(tag, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(year, m - 1, 15))).replace(".", "");
  const hasHighlights = months.some((m) => m.highlights > 0);

  return (
    <figure className="rr">
      <ol className="rr-bars" aria-label={labels.experiences}>
        {months.map((m, i) => {
          const n = total(m);
          const isPeak = peaks.includes(m);
          return (
            <li key={m.month} className="rr-col" data-peak={isPeak || undefined} data-empty={n === 0 || undefined} style={{ "--i": i } as CSSProperties}>
              <span className="rr-value" aria-hidden={n === 0 || undefined}>
                {n > 0 ? n : ""}
              </span>
              <span className="rr-bar" style={{ "--h": `${(n / max) * 100}%` } as CSSProperties}>
                {m.highlights > 0 && <span className="rr-bar-hl" style={{ "--p": `${(m.highlights / n) * 100}%` } as CSSProperties} />}
              </span>
              <span className="rr-month">
                <span aria-hidden="true">{name(m.month, "short")}</span>
                <span className="sr-only">
                  {name(m.month, "long")}: {m.experiences} {m.experiences === 1 ? labels.experience : labels.experiences}
                  {m.highlights > 0 ? `, ${m.highlights} ${m.highlights === 1 ? labels.highlight : labels.highlights}` : ""}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <figcaption className="rr-caption">
        <span className="rr-key">
          <i className="rr-key-exp" /> {labels.experiences}
        </span>
        {hasHighlights && (
          <span className="rr-key">
            <i className="rr-key-hl" /> {labels.highlights}
          </span>
        )}
        {peaks.length === 1 && <strong className="rr-peak">{fill(labels.peak, { month: name(peaks[0].month, "long"), n: top })}</strong>}
        {peaks.length > 1 && (
          <strong className="rr-peak">{fill(labels.peaks, { months: new Intl.ListFormat(tag, { type: "conjunction" }).format(peaks.map((m) => name(m.month, "long"))), n: top })}</strong>
        )}
      </figcaption>
    </figure>
  );
}
