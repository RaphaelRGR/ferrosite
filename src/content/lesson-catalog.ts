import { CURRICULUMS, type CurriculumData } from "./curriculums";

/**
 * Catálogo da página Aulas (AULAS-003): quais disciplinas aparecem, em que grupo e com que emblema.
 * Os nomes NÃO são escritos aqui: vêm das grades oficiais (content/curriculum/2025.json e 2016.json,
 * geradas dos PDFs), pelo código da disciplina. Disciplina do catálogo sem aula publicada aparece como
 * "Aulas em breve"; disciplina que chega no aulas.json e não está aqui entra no grupo do curso com o
 * emblema genérico.
 */
export type EmblemKind =
  | "calculo1"
  | "calculo2"
  | "fisica1"
  | "fisica2"
  | "fisica3"
  | "intro"
  | "via"
  | "locomotiva"
  | "vagoes"
  | "dinamica"
  | "roda"
  | "sinalizacao"
  | "operacao"
  | "tracao"
  | "manutencao1"
  | "manutencao2"
  | "acidentes"
  | "gestao"
  | "generico";

export type CatalogGroup = "basico" | "curso";

export interface CatalogEntry {
  key: string;
  group: CatalogGroup;
  /** Códigos da disciplina nas grades (2025 primeiro; 2016 quando muda ou só existe lá). */
  ids: string[];
  emblem: EmblemKind;
}

export const LESSON_CATALOG: CatalogEntry[] = [
  { key: "calculo-1", group: "basico", ids: ["EMB5001"], emblem: "calculo1" },
  { key: "calculo-2", group: "basico", ids: ["EMB5029"], emblem: "calculo2" },
  { key: "fisica-1", group: "basico", ids: ["EMB5048", "EMB5034"], emblem: "fisica1" },
  { key: "fisica-2", group: "basico", ids: ["EMB5039"], emblem: "fisica2" },
  { key: "fisica-3", group: "basico", ids: ["EMB5043"], emblem: "fisica3" },
  { key: "introducao", group: "curso", ids: ["EMB5540", "EMB5526"], emblem: "intro" },
  { key: "vp", group: "curso", ids: ["EMB5535"], emblem: "via" },
  { key: "locomotivas", group: "curso", ids: ["EMB5542", "EMB5529"], emblem: "locomotiva" },
  { key: "vagoes", group: "curso", ids: ["EMB5543", "EMB5510"], emblem: "vagoes" },
  { key: "dinamica", group: "curso", ids: ["EMB5544", "EMB5536"], emblem: "dinamica" },
  { key: "roda-suspensao", group: "curso", ids: ["EMB5545", "EMB5530"], emblem: "roda" },
  { key: "sinalizacao", group: "curso", ids: ["EMB5546", "EMB5532"], emblem: "sinalizacao" },
  { key: "operacao", group: "curso", ids: ["EMB5549", "EMB5537"], emblem: "operacao" },
  { key: "tracao-eletrica", group: "curso", ids: ["EMB5551", "EMB5528"], emblem: "tracao" },
  { key: "manutencao-1", group: "curso", ids: ["EMB5547", "EMB5512"], emblem: "manutencao1" },
  { key: "manutencao-2", group: "curso", ids: ["EMB5548", "EMB5517"], emblem: "manutencao2" },
  { key: "acidentes", group: "curso", ids: ["EMB5552", "EMB5531"], emblem: "acidentes" },
];

/** Onde a disciplina aparece em cada grade (para "5ª fase"). */
export interface CatalogPlacement {
  year: number;
  code: string;
  phase: number;
}

export interface ResolvedCatalogEntry extends CatalogEntry {
  /** Nome oficial limpo (grade 2025, senão 2016). */
  name: string;
  /** Todos os nomes oficiais (para casar com o aulas.json). */
  names: string[];
  placements: CatalogPlacement[];
}

/**
 * Limpa marcas do PDF que não são parte do nome: "(EXT 36h-a)" e restos de pré-requisito colados
 * ("Física II eh(EMB5009"). Travessão vira dois-pontos (texto visível do site).
 */
export function cleanSubjectName(raw: string): string {
  return raw
    .replace(/\s*\(EXT[^)]*\)?/gi, "")
    .replace(/\s+eh\(.*$/i, "")
    .replace(/\s*[—–]\s*/g, ": ")
    .replace(/\s+/g, " ")
    .trim();
}

const GRADES = [2025, 2016];

/** Ordem de exibição: fase na grade 2025 (a vigente); sem par na 2025, a fase da 2016 depois das demais. */
function phaseOrder(e: ResolvedCatalogEntry): number {
  const p2025 = e.placements.find((p) => p.year === 2025);
  return p2025 ? p2025.phase : 100 + (e.placements[0]?.phase ?? 0);
}

/**
 * Catálogo com nomes e fases das grades. O ciclo básico fica na ordem do catálogo (Cálculo I e II, Física
 * I a III); as disciplinas do curso seguem a fase da grade 2025, da 1ª em diante (empate: ordem do catálogo).
 */
export function resolveCatalog(curriculums: CurriculumData[] = CURRICULUMS): ResolvedCatalogEntry[] {
  const grades = GRADES.map((y) => curriculums.find((c) => c.year === y)).filter((c): c is CurriculumData => Boolean(c));
  const resolved = LESSON_CATALOG.flatMap((entry): ResolvedCatalogEntry[] => {
    const placements: CatalogPlacement[] = [];
    const names: string[] = [];
    for (const c of grades) {
      for (const p of c.phases) {
        const s = p.subjects.find((x) => entry.ids.includes(x.id));
        if (s) {
          placements.push({ year: c.year, code: s.id, phase: p.phase });
          names.push(cleanSubjectName(s.name));
        }
      }
    }
    // disciplina que saiu das duas grades não aparece (o catálogo nunca inventa nome)
    if (names.length === 0) return [];
    return [{ ...entry, name: names[0], names: [...new Set(names)], placements }];
  });
  const basic = resolved.filter((e) => e.group === "basico");
  const course = resolved.filter((e) => e.group === "curso").sort((a, b) => phaseOrder(a) - phaseOrder(b));
  return [...basic, ...course];
}

/** Nome comparável: sem acento, caixa ou espaço extra ("VIA PERMANENTE" = "Via Permanente"). */
export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Entrada do catálogo de uma disciplina do aulas.json: pelo nome (qualquer nome oficial dela) ou pelo
 * nome curto ou sigla igual à chave ("Cálculo 1" → "calculo-1", "VP" → "vp"), ou pelo começo do nome
 * oficial, se só uma disciplina começa assim ("Introdução à Engenharia Ferroviária"; "Manutenção" não serve).
 * Sem par, undefined (a página usa o emblema genérico).
 */
export function findCatalogEntry<T extends ResolvedCatalogEntry>(catalog: T[], discipline: { name: string; code: string }): T | undefined {
  const name = normalizeName(discipline.name);
  const code = normalizeName(discipline.code);
  const exact = catalog.find((e) => e.names.some((n) => normalizeName(n) === name)) ?? catalog.find((e) => e.key === name.replaceAll(" ", "-") || e.key === code);
  if (exact) return exact;
  const starting = catalog.filter((e) => e.names.some((n) => normalizeName(n).startsWith(`${name} `)));
  return starting.length === 1 ? starting[0] : undefined;
}
