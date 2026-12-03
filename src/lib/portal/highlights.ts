/**
 * Marcos do ano da Retrospectiva (RETRO-002): espelho puro das regras da migration
 * `20261203000100_year_highlight.sql`, para o formulário validar cedo e o site ordenar.
 */
export const HIGHLIGHT_KINDS = ["conquista", "parceria", "projeto", "evento", "viagem", "ensino", "outro"] as const;
export type HighlightKind = (typeof HIGHLIGHT_KINDS)[number];

export const HIGHLIGHT_MIN_YEAR = 2020;
export const HIGHLIGHT_MAX_YEAR = 2100;

export interface HighlightLike {
  happened_on: string | null;
  position: number;
  title: string;
}

/** Ordem no ano: posição (menor primeiro), depois data (sem data por último), depois título. */
export function compareHighlights(a: HighlightLike, b: HighlightLike): number {
  if (a.position !== b.position) return a.position - b.position;
  if (a.happened_on !== b.happened_on) {
    if (!a.happened_on) return 1;
    if (!b.happened_on) return -1;
    return a.happened_on.localeCompare(b.happened_on);
  }
  return a.title.localeCompare(b.title, "pt-BR");
}

/** A data, quando existe, precisa cair no próprio ano do marco (o banco recusa o contrário). */
export function dateFitsYear(date: string, year: number): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number(date.slice(0, 4)) === year;
}

/** Data civil do marco ("2026-11-10") por extenso; meio-dia UTC para o fuso não mudar o dia. */
export function highlightDateLabel(locale: "pt" | "en", date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }): string {
  return new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-GB", { timeZone: "UTC", ...options }).format(new Date(`${date}T12:00:00Z`));
}

/** Texto ainda com lacuna marcada não deve ir ao site. */
export function hasPendingMarker(...texts: string[]): boolean {
  return texts.some((t) => t.includes("[CONTEÚDO PENDENTE]"));
}
