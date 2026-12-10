import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Aulas (AULAS-001): as aulas são HTMLs prontos do repositório privado RaphaelRGR/aulas-ferroviaria,
 * baixados no prebuild por `scripts/puxar-aulas.mjs` para `public/aulas/` e servidos como estão.
 * Aqui só se lê o índice `public/aulas/aulas.json` (no build: a página é estática e o deploy hook
 * das aulas reconstrói o site) e se agrupa por disciplina e bloco. Funções puras + uma leitura de disco.
 */

/** Pasta pública das aulas (URL) e no disco. */
export const LESSONS_BASE_PATH = "/aulas";
const LESSONS_DIR = join(process.cwd(), "public", "aulas");

export interface Lesson {
  discipline: string;
  code: string;
  block: string;
  number: number;
  title: string;
  /** Caminho decodificado da URL, relativo a public/aulas (para conferir que o arquivo servido existe). */
  file: string;
  /** URL pública absoluta da aula, já codificada pelo repositório das aulas (não recodificar). */
  href: string;
  sizeMb: number | null;
  updated: string | null;
}

export interface LessonBlock {
  title: string;
  lessons: Lesson[];
}

export interface LessonDiscipline {
  name: string;
  code: string;
  /** Âncora estável na página (#vp). */
  slug: string;
  blocks: LessonBlock[];
  count: number;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
// Texto visível do site sem travessão (AI_CONTEXT §2.9): o que vier do índice também segue a regra.
const visible = (s: string) => s.replace(/\s*[—–]\s*/g, ": ");

/**
 * `url` já vem codificada ("VIA%20PERMANENTE/aulas/aula-01.html"). Só aceita caminho relativo,
 * sem esquema, sem "..", sem barra inicial e terminando em .html: nada no índice leva para fora de /aulas.
 */
export function isSafeLessonUrl(url: string): boolean {
  if (!url || url.startsWith("/") || url.includes("\\") || /[\s?#:]/.test(url)) return false;
  if (!/\.html$/i.test(url)) return false;
  let decoded: string;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    return false;
  }
  return decoded.split("/").every((p) => p !== "" && p !== "." && p !== "..");
}

/** Valida o aulas.json (versão 1). Entrada inválida é descartada; o resto continua aparecendo. */
export function parseLessonsIndex(raw: unknown): Lesson[] {
  if (!raw || typeof raw !== "object") return [];
  const list = (raw as { aulas?: unknown }).aulas;
  if (!Array.isArray(list)) return [];
  const out: Lesson[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    const url = str(a.url);
    const number = typeof a.numero === "number" ? a.numero : Number(a.numero);
    const lesson = {
      discipline: visible(str(a.disciplina)),
      code: str(a.codigo),
      block: visible(str(a.bloco)),
      number,
      title: visible(str(a.titulo)),
      file: isSafeLessonUrl(url) ? decodeURIComponent(url) : "",
      href: `${LESSONS_BASE_PATH}/${url}`,
      sizeMb: typeof a.tamanho_mb === "number" && a.tamanho_mb > 0 ? a.tamanho_mb : null,
      updated: /^\d{4}-\d{2}-\d{2}$/.test(str(a.atualizada)) ? str(a.atualizada) : null,
    };
    if (!lesson.discipline || !lesson.title || !Number.isFinite(number) || !isSafeLessonUrl(url)) continue;
    out.push(lesson);
  }
  return out;
}

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Agrupa por disciplina e bloco, na ordem em que aparecem no índice; aulas por número. */
export function groupLessons(lessons: Lesson[]): LessonDiscipline[] {
  const disciplines = new Map<string, LessonDiscipline>();
  for (const l of lessons) {
    let d = disciplines.get(l.discipline);
    if (!d) {
      d = { name: l.discipline, code: l.code, slug: slugify(l.code || l.discipline) || "disciplina", blocks: [], count: 0 };
      disciplines.set(l.discipline, d);
    }
    const blockTitle = l.block || "Aulas";
    let b = d.blocks.find((x) => x.title === blockTitle);
    if (!b) {
      b = { title: blockTitle, lessons: [] };
      d.blocks.push(b);
    }
    b.lessons.push(l);
    d.count++;
  }
  for (const d of disciplines.values()) {
    for (const b of d.blocks) b.lessons.sort((x, y) => x.number - y.number);
    // blocos na ordem das aulas (o Bloco 1 vem antes mesmo que o índice liste o Bloco 2 primeiro)
    d.blocks.sort((x, y) => x.lessons[0].number - y.lessons[0].number);
  }
  return [...disciplines.values()];
}

/**
 * Lê public/aulas/aulas.json no build. Sem o arquivo (build sem AULAS_TOKEN) ou com JSON inválido,
 * devolve lista vazia e a página mostra "Aulas em breve". Aula cujo HTML não veio fica fora (sem link quebrado).
 */
export function readLessons(dir: string = LESSONS_DIR): Lesson[] {
  const index = join(dir, "aulas.json");
  if (!existsSync(index)) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(index, "utf8"));
  } catch {
    return [];
  }
  return parseLessonsIndex(raw).filter((l) => existsSync(join(dir, ...l.file.split("/"))));
}
