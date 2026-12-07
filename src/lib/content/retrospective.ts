import { experienceDate, experienceKind, type ExperienceKind } from "@/components/public/experiences/ExperienceCard";
import { projectText } from "@/components/public/projects/ProjectCards";
import type { Locale } from "@/i18n/config";
import { institutionalDate } from "@/i18n/format";
import { compareHighlights, HIGHLIGHT_KINDS, type HighlightKind } from "@/lib/portal/highlights";
import { listPublicProjects, listPublicYearHighlights, listPublished, publicCoverId, publicCoverIds, publicGallery, type PublicGalleryItem, type PublicProject, type PublicYearHighlightRow, type PublishedItem } from "./public";
import { retroOrgs, retroPlaces, withTrips, type RetroPlace } from "./places";

/**
 * Retrospectiva do ano (RETRO-001, RETRO-002): tudo o que o curso fez no ano, para
 * alunos, direção e coordenação. Monta-se só com o que foi publicado pelo Portal:
 * experiências (com fotos autorizadas), projetos e os marcos do ano (conquistas,
 * parcerias, viagens, editais), cadastrados e publicados pela coordenação. Os
 * números saem desses registros, nunca de estimativa.
 */

/** Título sem o tipo na frente ("Visita técnica: Rumo" → "Rumo"), para rótulos curtos. */
/** Tipos de marco cuja capa é foto do acontecimento (entram no mosaico da capa e no mural). */
const PHOTO_KINDS: ReadonlySet<HighlightKind> = new Set<HighlightKind>(["conquista", "parceria", "evento", "viagem"]);

export function shortTitle(title: string): string {
  const rest = title.replace(/^(visita t[ée]cnica|palestra|technical visit|talk)(\s*[:·]\s*|\s+)/i, "").trim();
  return rest.length > 0 ? rest : title;
}

/**
 * Primeiro ano com retrospectiva. 2025 tem poucas experiências no Portal e ficou de fora por decisão da
 * coordenação (RETRO-004): o ano não aparece em links e a página dá 404.
 */
export const FIRST_RETRO_YEAR = 2026;

/** Ano do acontecimento no fuso do curso (a data guardada é UTC). */
export function experienceYear(item: Pick<PublishedItem, "event_at" | "published_at">): number {
  return Number(institutionalDate(new Date(experienceDate(item))).slice(0, 4));
}

/**
 * Participantes declarados no texto publicado ("com 31 participantes", "30 participantes
 * (27 alunos e 3 professores)"). Sem número no texto, null: nada é estimado.
 */
export function declaredParticipants(text: string): number | null {
  const m = /(\d{1,4})\s+(?:participantes|participants)\b/i.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  return n > 0 && n < 10_000 ? n : null;
}

/**
 * Anos que têm retrospectiva, do mais recente: os com experiência publicada (do primeiro ano do Portal
 * em diante) e os com marco publicado. Nunca um ano futuro.
 */
export function retroYears(items: Array<Pick<PublishedItem, "event_at" | "published_at">>, currentYear: number, highlightYears: number[] = []): number[] {
  const years = new Set([...items.map(experienceYear), ...highlightYears].filter((y) => y >= FIRST_RETRO_YEAR && y <= currentYear));
  return [...years].sort((a, b) => b - a);
}

/** Marco do ano no idioma da página. */
export interface RetroHighlight {
  id: string;
  year: number;
  /** "YYYY-MM-DD" ou null (vale para o ano todo). */
  date: string | null;
  title: string;
  summary: string;
  kind: HighlightKind;
  url: string;
  coverId: string | null;
  position: number;
}

/**
 * Marcos no idioma: o EN só mostra o que tem título em inglês (nunca o PT por baixo); o texto
 * curto em inglês é opcional. Ordem: posição, data, título.
 */
export function localizeHighlights(rows: PublicYearHighlightRow[], locale: Locale): RetroHighlight[] {
  return rows
    .filter((r) => locale === "pt" || r.title_en.trim().length > 0)
    .map((r) => ({
      id: r.id,
      year: r.year,
      date: r.happened_on,
      title: locale === "pt" ? r.title : r.title_en,
      summary: locale === "pt" ? r.summary : r.summary_en,
      kind: (HIGHLIGHT_KINDS as readonly string[]).includes(r.kind) ? (r.kind as HighlightKind) : "outro",
      url: r.url,
      coverId: r.cover_file_id,
      position: r.position,
    }))
    .sort((a, b) => compareHighlights({ ...a, happened_on: a.date }, { ...b, happened_on: b.date }));
}

export type TimelineEntry =
  | { type: "experience"; day: string; chapter: number }
  | { type: "highlight"; day: string; highlight: RetroHighlight };

/**
 * A linha do ano, mês a mês: experiências e marcos datados juntos, na ordem em que aconteceram.
 * Marcos sem data ficam de fora (aparecem nos cartões de marcos). Meses vazios não entram.
 */
export function yearTimeline(chapters: Array<Pick<RetroChapter, "date">>, highlights: RetroHighlight[]): Array<{ month: number; entries: TimelineEntry[] }> {
  const entries: TimelineEntry[] = [
    ...chapters.map((c, i): TimelineEntry => ({ type: "experience", day: institutionalDate(new Date(c.date)), chapter: i })),
    ...highlights.filter((h) => h.date).map((h): TimelineEntry => ({ type: "highlight", day: h.date!, highlight: h })),
  ].sort((a, b) => a.day.localeCompare(b.day) || (a.type === b.type ? 0 : a.type === "highlight" ? -1 : 1));
  const months = new Map<number, TimelineEntry[]>();
  for (const e of entries) {
    const m = Number(e.day.slice(5, 7));
    months.set(m, [...(months.get(m) ?? []), e]);
  }
  return [...months.entries()].sort((a, b) => a[0] - b[0]).map(([month, list]) => ({ month, entries: list }));
}

export interface RetroChapter {
  item: PublishedItem;
  kind: ExperienceKind;
  date: string;
  participants: number | null;
  coverId: string | null;
  photos: PublicGalleryItem[];
}

export interface RetroStats {
  experiences: number;
  visits: number;
  talks: number;
  events: number;
  /** Soma dos participantes declarados nas visitas técnicas (só as que declaram). */
  visitParticipants: number;
  photos: number;
  projects: number;
  /** Marcos do ano publicados (conquistas, parcerias, viagens...). */
  highlights: number;
  /** Empresas do setor citadas nas experiências do ano (lib/content/places.ts). */
  companies: number;
  /** Cidades e regiões visitadas (fora de Joinville), inclusive viagens da coordenação. */
  cities: number;
}

export interface Retrospective {
  year: number;
  chapters: RetroChapter[];
  /** Projetos com texto no idioma (EN só com texto EN, como no resto do site). */
  projects: PublicProject[];
  /** Capa autorizada por projeto (id do projeto → id do arquivo). */
  projectCovers: Record<string, string>;
  stats: RetroStats;
  /** Marcos do ano publicados, no idioma, em ordem. */
  highlights: RetroHighlight[];
  /** Fotos para o mosaico da capa e do encerramento (capas primeiro). */
  mosaic: Array<{ fileId: string; alt: string }>;
  /** Cidades e empresas do ano (RETRO-003), tiradas das experiências publicadas. */
  places: RetroPlace[];
}

export function retroStats(chapters: RetroChapter[], projects: PublicProject[], highlights: RetroHighlight[] = [], places: RetroPlace[] = []): RetroStats {
  const count = (k: ExperienceKind) => chapters.filter((c) => c.kind === k).length;
  return {
    experiences: chapters.length,
    visits: count("visit"),
    talks: count("talk"),
    events: count("event"),
    visitParticipants: chapters.filter((c) => c.kind === "visit").reduce((sum, c) => sum + (c.participants ?? 0), 0),
    photos: chapters.reduce((sum, c) => sum + c.photos.length, 0),
    projects: projects.length,
    highlights: highlights.length,
    companies: retroOrgs(places).length,
    cities: places.filter((p) => !p.home).length,
  };
}

/** Atividade de cada mês do ano (1 a 12): experiências e marcos com data. Para o gráfico "o ritmo do ano". */
export function monthActivity(chapters: Array<Pick<RetroChapter, "date">>, highlights: Array<Pick<RetroHighlight, "date">>): Array<{ month: number; experiences: number; highlights: number }> {
  const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, experiences: 0, highlights: 0 }));
  for (const c of chapters) months[Number(institutionalDate(new Date(c.date)).slice(5, 7)) - 1].experiences++;
  for (const h of highlights) if (h.date) months[Number(h.date.slice(5, 7)) - 1].highlights++;
  return months;
}

/** Experiências publicadas de um idioma (todas as datas). */
export async function listExperiences(locale: Locale): Promise<PublishedItem[]> {
  return listPublished("experience", locale, 500);
}

/** Marcos publicados no idioma, de todos os anos. */
export async function listHighlights(locale: Locale): Promise<RetroHighlight[]> {
  return localizeHighlights(await listPublicYearHighlights(), locale);
}

/** Anos com retrospectiva no idioma (mais recente primeiro). */
export async function listRetroYears(locale: Locale, currentYear: number): Promise<number[]> {
  const [experiences, highlights] = await Promise.all([listExperiences(locale), listHighlights(locale)]);
  return retroYears(experiences, currentYear, highlights.map((h) => h.year));
}

/** Retrospectiva de um ano, ou null se o ano não tem experiência nem marco publicado. */
export async function loadRetrospective(locale: Locale, year: number): Promise<Retrospective | null> {
  const [all, allHighlights] = await Promise.all([listExperiences(locale), listHighlights(locale)]);
  const items = all.filter((i) => experienceYear(i) === year).sort((a, b) => experienceDate(a).localeCompare(experienceDate(b)));
  const highlights = allHighlights.filter((h) => h.year === year);
  if (items.length === 0 && highlights.length === 0) return null;
  const [chapters, allProjects] = await Promise.all([
    Promise.all(
      items.map(async (item): Promise<RetroChapter> => {
        const [coverId, gallery] = await Promise.all([publicCoverId(item), publicGallery(item)]);
        return {
          item,
          kind: experienceKind(item.title),
          date: experienceDate(item),
          participants: declaredParticipants(`${item.summary}\n${item.body_md}`),
          coverId,
          // a capa abre o capítulo; a galeria completa as fotos (sem repetir a capa)
          photos: gallery.filter((g) => g.fileId !== coverId),
        };
      }),
    ),
    listPublicProjects(),
  ]);
  const projects = allProjects.filter((p) => projectText(p, locale) !== null);
  const projectCovers = Object.fromEntries(await publicCoverIds(projects.map((p) => ({ id: p.id, cover_file_id: p.cover_file_id }))));
  const mosaic: Retrospective["mosaic"] = [];
  // só capas que são foto de registro: marcos de ensino e de projeto costumam ter cartaz ou arte (TCC, cartas), não foto do dia
  for (const h of highlights) if (h.coverId && PHOTO_KINDS.has(h.kind)) mosaic.push({ fileId: h.coverId, alt: h.title });
  for (const c of chapters) if (c.coverId) mosaic.push({ fileId: c.coverId, alt: c.item.cover_alt });
  for (const c of chapters) for (const p of c.photos.slice(0, 2)) mosaic.push({ fileId: p.fileId, alt: p.alt });
  const unique = [...new Map(mosaic.map((m) => [m.fileId, m])).values()];
  const trips = highlights.filter((h) => h.kind === "viagem").map((h) => ({ text: `${h.title} ${h.summary}`, date: h.date }));
  const places = withTrips(retroPlaces(chapters.map((c) => ({ slug: c.item.slug, title: c.item.title, summary: c.item.summary, event_place: c.item.event_place, date: c.date }))), trips);
  return { year, chapters, projects, projectCovers, highlights, stats: retroStats(chapters, projects, highlights, places), mosaic: unique.slice(0, 18), places };
}

/** Resumo de um ano para os cartões (Curso e índice das retrospectivas). */
export interface RetroYearSummary {
  year: number;
  experiences: number;
  highlights: number;
  coverId: string | null;
  coverAlt: string;
}

/** Um resumo por ano com retrospectiva, do mais recente; capa: a do primeiro marco com foto, senão a de uma experiência. */
export async function retroSummaries(locale: Locale, currentYear: number): Promise<RetroYearSummary[]> {
  const [experiences, highlights] = await Promise.all([listExperiences(locale), listHighlights(locale)]);
  const years = retroYears(experiences, currentYear, highlights.map((h) => h.year));
  return Promise.all(
    years.map(async (year): Promise<RetroYearSummary> => {
      const items = experiences.filter((i) => experienceYear(i) === year);
      const hl = highlights.filter((h) => h.year === year);
      const fromHighlight = hl.find((h) => h.coverId);
      let coverId = fromHighlight?.coverId ?? null;
      let coverAlt = fromHighlight?.title ?? "";
      for (const i of items) {
        if (coverId) break;
        const c = await publicCoverId(i);
        if (c) {
          coverId = c;
          coverAlt = i.cover_alt;
        }
      }
      return { year, experiences: items.length, highlights: hl.length, coverId, coverAlt };
    }),
  );
}
