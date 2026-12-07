import { type CurriculumData, type Subject } from "@/content/curriculums";
import type { CurriculumGraph } from "@/lib/curriculum/graph";

/**
 * Progresso do aluno no fluxograma (FLOW-003): o que já cursou, o que está
 * liberado, o que falta para destravar cada disciplina e uma sugestão de
 * matrícula para o próximo semestre. Funções puras (sem DOM nem storage):
 * o estado vive só no navegador do aluno (ver progress-store.ts).
 *
 * Regras, todas do currículo oficial em PDF:
 * - pré-requisitos obrigatórios (`pre`) e grupos de alternativas (`preAny`);
 * - "Pré CH": carga mínima cursada (`minHours`; escopo "mandatory" conta só obrigatórias);
 * - horas de optativas exigidas (`optativeHours`); os slots "Optativa Obrigatória N"
 *   da grade 2016 não se marcam: enchem conforme as optativas cursadas.
 * Pré-requisito com código fora desta matriz não bloqueia (o aluno não tem como
 * marcá-lo aqui); aparece como aviso em `external`.
 */
export interface ProgressState {
  done: ReadonlySet<string>;
  /** Horas de optativas cursadas fora do rol (2025 aceita qualquer disciplina da UFSC). */
  extraOptativeHours: number;
}

export type SubjectStatus = "done" | "available" | "locked";

export interface Missing {
  /** Pré-requisitos obrigatórios desta matriz ainda não cursados. */
  pre: string[];
  /** Grupos de alternativas sem nenhuma cursada (basta uma de cada grupo). */
  anyGroups: string[][];
  /** Horas que faltam para a carga mínima exigida (0 se não houver). */
  hours: number;
  /** Pré-requisitos citados no PDF que não pertencem a esta matriz (não bloqueiam). */
  external: string[];
}

export const isSlot = (s: Pick<Subject, "id">) => s.id.startsWith("OPT-");

/** Atividades acumuladas ao longo do curso (não se "matricula" num semestre). */
export const isAccumulatedActivity = (s: Pick<Subject, "name">) => /^Atividades (Complementares|de Extens)/i.test(s.name);

export function mandatorySubjects(c: CurriculumData): Subject[] {
  return c.phases.flatMap((p) => p.subjects).filter((s) => !isSlot(s));
}

function slots(c: CurriculumData): Subject[] {
  return c.phases.flatMap((p) => p.subjects).filter(isSlot);
}

/** Horas de optativas exigidas para integralizar (PDF; senão, a soma dos slots; senão 0). */
export function requiredOptativeHours(c: CurriculumData): number {
  return c.optativeHours ?? slots(c).reduce((a, s) => a + s.hours, 0);
}

export function optativeHoursDone(c: CurriculumData, state: ProgressState): number {
  return c.optatives.filter((s) => state.done.has(s.id)).reduce((a, s) => a + s.hours, 0) + Math.max(0, state.extraOptativeHours);
}

export function completedHours(c: CurriculumData, state: ProgressState, scope: "mandatory" | "all" = "all"): number {
  const mandatory = mandatorySubjects(c).filter((s) => state.done.has(s.id)).reduce((a, s) => a + s.hours, 0);
  return scope === "mandatory" ? mandatory : mandatory + optativeHoursDone(c, state);
}

/** Slot de optativa N está cheio quando as horas cursadas cobrem N partes iguais da exigência. */
export function slotFilled(c: CurriculumData, state: ProgressState, id: string): boolean {
  const list = slots(c);
  const index = list.findIndex((s) => s.id === id);
  if (index < 0) return false;
  const required = requiredOptativeHours(c);
  return optativeHoursDone(c, state) >= (required * (index + 1)) / list.length;
}

export function missingFor(graph: CurriculumGraph, c: CurriculumData, id: string, state: ProgressState): Missing {
  const s = graph.byId.get(id);
  const empty: Missing = { pre: [], anyGroups: [], hours: 0, external: [] };
  if (!s) return empty;
  const external: string[] = [];
  const pre = s.pre.filter((code) => {
    if (!graph.byId.has(code)) {
      external.push(code);
      return false;
    }
    return !state.done.has(code);
  });
  const anyGroups = s.preAny
    .map((group) => {
      const known = group.filter((code) => graph.byId.has(code));
      if (known.length === 0) {
        external.push(...group);
        return [];
      }
      return known.some((code) => state.done.has(code)) ? [] : known;
    })
    .filter((g) => g.length > 0);
  const hours = s.minHours ? Math.max(0, s.minHours - completedHours(c, state, s.minHoursScope ?? "all")) : 0;
  return { pre, anyGroups, hours, external };
}

export function statusOf(graph: CurriculumGraph, c: CurriculumData, id: string, state: ProgressState): SubjectStatus {
  if (isSlot({ id })) return slotFilled(c, state, id) ? "done" : "available";
  if (state.done.has(id)) return "done";
  const m = missingFor(graph, c, id, state);
  return m.pre.length === 0 && m.anyGroups.length === 0 && m.hours === 0 ? "available" : "locked";
}

/**
 * Para marcar uma disciplina trancada "com os pré-requisitos": ela e todos os
 * ancestrais ainda não cursados (nos grupos de alternativas, a primeira opção).
 */
export function withPrerequisites(graph: CurriculumGraph, id: string, state: ProgressState): string[] {
  const out = new Set<string>();
  const visit = (code: string) => {
    if (out.has(code) || state.done.has(code) || !graph.byId.has(code) || isSlot({ id: code })) return;
    out.add(code);
    const s = graph.byId.get(code)!;
    for (const p of s.pre) visit(p);
    for (const group of s.preAny) {
      const known = group.filter((g) => graph.byId.has(g));
      if (known.length && !known.some((g) => state.done.has(g) || out.has(g))) visit(known[0]);
    }
  };
  visit(id);
  return [...out];
}

/**
 * Tudo o que falta antes de poder cursar `id` (transitivo): pré-requisitos não cursados
 * e, nos grupos de alternativas ainda não cumpridos, todas as opções. Para pintar
 * de amarelo o caminho quando o aluno toca numa disciplina trancada.
 */
export function neededFor(graph: CurriculumGraph, id: string, state: ProgressState): Set<string> {
  const out = new Set<string>();
  const visit = (code: string) => {
    const s = graph.byId.get(code);
    if (!s) return;
    const next = s.pre.filter((p) => graph.byId.has(p) && !state.done.has(p));
    for (const group of s.preAny) {
      const known = group.filter((g) => graph.byId.has(g));
      if (known.length && !known.some((g) => state.done.has(g))) next.push(...known);
    }
    for (const n of next) {
      if (out.has(n) || n === id) continue;
      out.add(n);
      visit(n);
    }
  };
  visit(id);
  return out;
}

/** Disciplinas que passam de trancadas a liberadas quando `ids` são marcadas. */
export function unlockedBy(graph: CurriculumGraph, c: CurriculumData, state: ProgressState, ids: string[]): string[] {
  const after: ProgressState = { ...state, done: new Set([...state.done, ...ids]) };
  return [...graph.byId.keys()].filter(
    (code) => !isSlot({ id: code }) && !after.done.has(code) && statusOf(graph, c, code, state) === "locked" && statusOf(graph, c, code, after) === "available",
  );
}

/** Disciplinas marcadas que dependem (direta ou indiretamente) de `id`. */
export function doneDependents(graph: CurriculumGraph, id: string, state: ProgressState): string[] {
  const seen = new Set<string>();
  const stack = [...(graph.dependents.get(id) ?? [])];
  while (stack.length) {
    const d = stack.pop()!;
    if (seen.has(d)) continue;
    seen.add(d);
    stack.push(...(graph.dependents.get(d) ?? []));
  }
  return [...seen].filter((d) => state.done.has(d));
}

// ─── Sugestão de matrícula ─────────────────────────────────────────────────

export type SuggestionReason =
  | { type: "behind"; phase: number }
  | { type: "onTrack"; phase: number }
  | { type: "ahead"; phase: number }
  | { type: "unlocks"; count: number }
  | { type: "optative"; remaining: number };

export interface Suggestion {
  id: string;
  kind: "mandatory" | "optative";
  classes: number;
  reasons: SuggestionReason[];
}

export interface Recommendation {
  /** Fase da obrigatória pendente mais antiga (null quando todas estão cursadas). */
  currentPhase: number | null;
  /** Semestre estimado do aluno: a fase seguinte à mais alta com metade ou mais cursada. */
  nextPhase: number;
  suggestions: Suggestion[];
  totalClasses: number;
  totalHours: number;
  /** Disciplinas que passam a ficar liberadas se o aluno for aprovado em todas as sugeridas. */
  unlocksNext: string[];
  /** Obrigatórias que só esperam carga horária mínima (ex.: estágio). */
  waitingHours: Array<{ id: string; hours: number }>;
  optativeRemaining: number;
}

export interface RecommendOptions {
  /** Teto de aulas semanais (o PDF admite de 16 a 28). */
  maxClasses: number;
}

export const CLASS_LOADS = [16, 20, 24, 28] as const;
export const DEFAULT_CLASS_LOAD = 24;

const classesOf = (s: Subject) => s.classesPerWeek ?? Math.max(1, Math.round(s.hours / 18));

/** Maior cadeia de dependentes a partir da disciplina (caminho crítico até o fim do curso). */
function chainLength(graph: CurriculumGraph, id: string, memo: Map<string, number>, stack = new Set<string>()): number {
  const cached = memo.get(id);
  if (cached !== undefined) return cached;
  if (stack.has(id)) return 0;
  stack.add(id);
  let best = 0;
  for (const d of graph.dependents.get(id) ?? []) best = Math.max(best, 1 + chainLength(graph, d, memo, stack));
  stack.delete(id);
  memo.set(id, best);
  return best;
}

export function recommend(graph: CurriculumGraph, c: CurriculumData, state: ProgressState, options: RecommendOptions): Recommendation {
  const pendingMandatory = mandatorySubjects(c).filter((s) => !state.done.has(s.id));
  const phases = pendingMandatory.map((s) => graph.phaseOf.get(s.id) ?? Number.MAX_SAFE_INTEGER);
  const currentPhase = phases.length ? Math.min(...phases) : null;
  // Semestre estimado: a fase seguinte à mais alta em que já cursou ao menos metade das obrigatórias.
  let level = 0;
  for (const p of c.phases) {
    const list = p.subjects.filter((s) => !isSlot(s));
    if (list.length && list.filter((s) => state.done.has(s.id)).length * 2 >= list.length) level = Math.max(level, p.phase);
  }
  const nextPhase = Math.min(level + 1, c.phases.length);
  const phaseLimit = Math.max(nextPhase, (currentPhase ?? 0) + 1);
  const memo = new Map<string, number>();
  const unlockCount = (id: string) => (graph.dependents.get(id) ?? []).filter((d) => !state.done.has(d)).length;

  const available = pendingMandatory.filter((s) => !isAccumulatedActivity(s) && statusOf(graph, c, s.id, state) === "available");
  const ranked = [...available].sort((a, b) => {
    const pa = graph.phaseOf.get(a.id)!;
    const pb = graph.phaseOf.get(b.id)!;
    return pa - pb || chainLength(graph, b.id, memo) - chainLength(graph, a.id, memo) || unlockCount(b.id) - unlockCount(a.id) || a.id.localeCompare(b.id);
  });

  const picked: Suggestion[] = [];
  let classes = 0;
  const tryAdd = (s: Subject, kind: Suggestion["kind"], reasons: SuggestionReason[]) => {
    const n = classesOf(s);
    if (classes + n > options.maxClasses || picked.some((p) => p.id === s.id)) return false;
    picked.push({ id: s.id, kind, classes: n, reasons });
    classes += n;
    return true;
  };

  // 1ª passada: atrasadas e da fase em curso (e a seguinte); 2ª: o que mais couber.
  for (const pass of [1, 2] as const) {
    for (const s of ranked) {
      const phase = graph.phaseOf.get(s.id)!;
      if (pass === 1 && phase > phaseLimit) continue;
      const reasons: SuggestionReason[] = [phase < nextPhase ? { type: "behind", phase } : phase === nextPhase ? { type: "onTrack", phase } : { type: "ahead", phase }];
      const u = unlockCount(s.id);
      if (u > 0) reasons.push({ type: "unlocks", count: u });
      tryAdd(s, "mandatory", reasons);
    }
  }

  // Optativas: quando já há slot de optativa na fase em curso (ou, sem slots, da 6ª fase em
  // diante), ou quando sobra espaço e ainda faltam horas.
  const required = requiredOptativeHours(c);
  let optRemaining = Math.max(0, required - optativeHoursDone(c, state));
  const slotPhase = Math.min(...slots(c).map((s) => graph.phaseOf.get(s.id) ?? Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER);
  const optStart = Number.isFinite(slotPhase) && slotPhase !== Number.MAX_SAFE_INTEGER ? slotPhase : 6;
  const optTime = currentPhase === null || nextPhase >= optStart || picked.length < 3;
  if (optRemaining > 0 && optTime) {
    const opts = c.optatives
      .filter((s) => !state.done.has(s.id) && statusOf(graph, c, s.id, state) === "available")
      .sort((a, b) => Number(b.cat === "railway") - Number(a.cat === "railway") || unlockCount(b.id) - unlockCount(a.id) || a.hours - b.hours || a.id.localeCompare(b.id));
    let added = 0;
    for (const s of opts) {
      if (optRemaining <= 0 || added >= 2) break;
      if (tryAdd(s, "optative", [{ type: "optative", remaining: optRemaining }])) {
        optRemaining -= s.hours;
        added++;
      }
    }
  }

  // O que destrava se for aprovado em tudo que foi sugerido.
  const unlocksNext = unlockedBy(graph, c, state, picked.map((p) => p.id));

  const waitingHours = pendingMandatory
    .map((s) => ({ s, m: missingFor(graph, c, s.id, state) }))
    .filter(({ m }) => m.hours > 0 && m.pre.length === 0 && m.anyGroups.length === 0)
    .map(({ s, m }) => ({ id: s.id, hours: m.hours }));

  return {
    currentPhase,
    nextPhase,
    suggestions: picked,
    totalClasses: classes,
    totalHours: picked.reduce((a, p) => a + (graph.byId.get(p.id)?.hours ?? 0), 0),
    unlocksNext,
    waitingHours,
    optativeRemaining: Math.max(0, required - optativeHoursDone(c, state)),
  };
}

