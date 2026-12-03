import { experienceDate, experienceKind, type ExperienceKind } from "@/components/public/experiences/ExperienceCard";
import { projectText } from "@/components/public/projects/ProjectCards";
import type { Locale } from "@/i18n/config";
import { institutionalDate } from "@/i18n/format";
import { listPublicProjects, listPublished, publicCoverId, publicCoverIds, publicGallery, type PublicGalleryItem, type PublicProject, type PublishedItem } from "./public";

/**
 * Retrospectiva do ano (RETRO-001): a apresentação de fim de ano para alunos,
 * direção e coordenação. Não tem conteúdo próprio: monta-se só com o que já foi
 * publicado pelo Portal (experiências com fotos autorizadas e projetos). Os
 * números saem desses textos aprovados, nunca de estimativa.
 */

/** Título sem o tipo na frente ("Visita técnica: Rumo" → "Rumo"), para rótulos curtos. */
export function shortTitle(title: string): string {
  const rest = title.replace(/^(visita t[ée]cnica|palestra|technical visit|talk)(\s*[:·]\s*|\s+)/i, "").trim();
  return rest.length > 0 ? rest : title;
}

/** Primeiro ano com experiências publicadas pelo Portal; antes disso não há retrospectiva. */
export const FIRST_RETRO_YEAR = 2025;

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

/** Anos que têm retrospectiva: do primeiro ano do Portal até o ano corrente, só os com experiência publicada. */
export function retroYears(items: Array<Pick<PublishedItem, "event_at" | "published_at">>, currentYear: number): number[] {
  const years = new Set(items.map(experienceYear).filter((y) => y >= FIRST_RETRO_YEAR && y <= currentYear));
  return [...years].sort((a, b) => b - a);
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
}

export interface Retrospective {
  year: number;
  chapters: RetroChapter[];
  /** Projetos com texto no idioma (EN só com texto EN, como no resto do site). */
  projects: PublicProject[];
  /** Capa autorizada por projeto (id do projeto → id do arquivo). */
  projectCovers: Record<string, string>;
  stats: RetroStats;
  /** Fotos para o mosaico da capa e do encerramento (capas primeiro). */
  mosaic: Array<{ fileId: string; alt: string }>;
}

export function retroStats(chapters: RetroChapter[], projects: PublicProject[]): RetroStats {
  const count = (k: ExperienceKind) => chapters.filter((c) => c.kind === k).length;
  return {
    experiences: chapters.length,
    visits: count("visit"),
    talks: count("talk"),
    events: count("event"),
    visitParticipants: chapters.filter((c) => c.kind === "visit").reduce((sum, c) => sum + (c.participants ?? 0), 0),
    photos: chapters.reduce((sum, c) => sum + c.photos.length, 0),
    projects: projects.length,
  };
}

/** Experiências publicadas de um idioma (todas as datas). */
export async function listExperiences(locale: Locale): Promise<PublishedItem[]> {
  return listPublished("experience", locale, 500);
}

/** Retrospectiva de um ano, ou null se o ano não tem experiência publicada. */
export async function loadRetrospective(locale: Locale, year: number): Promise<Retrospective | null> {
  const all = await listExperiences(locale);
  const items = all.filter((i) => experienceYear(i) === year).sort((a, b) => experienceDate(a).localeCompare(experienceDate(b)));
  if (items.length === 0) return null;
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
  for (const c of chapters) if (c.coverId) mosaic.push({ fileId: c.coverId, alt: c.item.cover_alt });
  for (const c of chapters) for (const p of c.photos.slice(0, 2)) mosaic.push({ fileId: p.fileId, alt: p.alt });
  return { year, chapters, projects, projectCovers, stats: retroStats(chapters, projects), mosaic: mosaic.slice(0, 18) };
}
