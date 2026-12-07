"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { allSubjects, CURRICULUMS, type Subject, type SubjectCategory } from "@/content/curriculums";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { buildGraph, searchSubjects } from "@/lib/curriculum/graph";
import {
  completedHours, doneDependents, isSlot, mandatorySubjects, missingFor, neededFor, optativeHoursDone, recommend,
  requiredOptativeHours, statusOf, unlockedBy, withPrerequisites, type Missing, type ProgressState, type SubjectStatus,
} from "@/lib/curriculum/progress";
import { useStoredProgress } from "@/lib/curriculum/progress-store";
import { NextSemester } from "./NextSemester";
import { ProgressPanel } from "./ProgressPanel";
import { SubjectDialog } from "./SubjectDialog";

type Labels = Dictionary["flowchart"];
type ProgressLabels = Labels["progress"];
type View = "graph" | "list";

/** Paleta categórica (decorativa: ponto ao lado do código; o rótulo textual está na legenda). */
const CAT_COLORS: Record<SubjectCategory, string> = {
  math: "#2563eb", physics: "#16a34a", mech: "#d97706", fluid: "#ca8a04", elec: "#7c3aed", railway: "#0d9488",
  material: "#9a3412", human: "#64748b", design: "#0891b2", comp: "#4f46e5", project: "#db2777", mgmt: "#475569",
};
const CATEGORIES = Object.keys(CAT_COLORS) as SubjectCategory[];
const OPT_COLUMN = "__optatives__";
const ZOOM_STEPS = [0.5, 0.65, 0.8, 1, 1.15, 1.3];
/** A partir daqui as fases ficam lado a lado (grafo com linhas); abaixo, empilhadas. */
const WIDE_QUERY = "(min-width: 640px)";

type EdgeKind = "need" | "unlock" | "pre" | "post";
interface Edge {
  key: string;
  d: string;
  kind: EdgeKind;
}

/** Resultado da última ação do aluno, mostrado na barra fixa e usado para as cores. */
type Feedback =
  | { kind: "marked"; id: string; unlocked: string[]; prev: string[] }
  | { kind: "unmarked"; id: string; dependents: string[]; prev: string[] }
  | { kind: "unmarkedMany"; count: number; prev: string[] }
  | { kind: "bulk"; count: number; unlocked: string[]; prev: string[] }
  | { kind: "blocked"; id: string }
  | { kind: "slot"; id: string }
  | { kind: "reset"; prev: string[]; extra: number };

/**
 * Tom de cada card (FLOW-004): verde = cursada; azul = pode cursar (anel forte se
 * acabou de ser liberada); cinza = falta pré-requisito; vermelho = trancada que o
 * aluno tocou; amarelo = o que falta para ela.
 */
type Tone = "done" | "available" | "unlocked" | "locked" | "blocked" | "needed";

const TONE_CLASS: Record<Tone, string> = {
  done: "border-success bg-[color-mix(in_srgb,var(--status-success)_16%,var(--bg-surface))] text-fg",
  available: "border-info bg-[color-mix(in_srgb,var(--status-info)_8%,var(--bg-surface))] text-fg hover:bg-[color-mix(in_srgb,var(--status-info)_15%,var(--bg-surface))]",
  unlocked: "border-info bg-[color-mix(in_srgb,var(--status-info)_15%,var(--bg-surface))] text-fg ring-2 ring-info ring-offset-2 ring-offset-canvas",
  locked: "border-line bg-surface text-fg-muted hover:border-line-strong",
  blocked: "border-danger bg-[color-mix(in_srgb,var(--status-danger)_13%,var(--bg-surface))] text-fg ring-2 ring-danger ring-offset-2 ring-offset-canvas",
  needed: "border-warning bg-[color-mix(in_srgb,#facc15_38%,var(--bg-surface))] text-fg",
};
const TONE_TEXT: Record<Tone, string> = {
  done: "text-success", available: "text-info", unlocked: "text-info", locked: "text-fg-muted", blocked: "text-danger", needed: "text-warning",
};
const EDGE_COLOR: Record<EdgeKind, string> = {
  need: "var(--status-warning)", unlock: "var(--status-info)", pre: "var(--border-strong)", post: "var(--border-strong)",
};

/**
 * Fluxograma curricular (FLOW-002 → FLOW-004): três matrizes; tocar numa disciplina
 * marca/desmarca como cursada; tocar numa trancada mostra em vermelho o que ela é e
 * em amarelo o que falta; as que acabaram de ser liberadas ganham destaque azul.
 * No celular as fases ficam empilhadas em duas colunas de cards; a partir de 640 px,
 * lado a lado com linhas. Detalhes (ementa) pelo botão "i" de cada card.
 */
export function CurriculumExplorer({ labels, locale }: { labels: Labels; locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const P = labels.progress;

  const initialYear = Number(params.get("matriz")) || CURRICULUMS[0].year;
  const [year, setYear] = useState(CURRICULUMS.some((c) => c.year === initialYear) ? initialYear : CURRICULUMS[0].year);
  const curriculum = useMemo(() => CURRICULUMS.find((c) => c.year === year) ?? CURRICULUMS[0], [year]);
  const graph = useMemo(() => buildGraph(curriculum), [curriculum]);

  const [focusId, setFocusId] = useState<string | null>(() => {
    const id = params.get("disciplina");
    return id && graph.byId.has(id) ? id : null;
  });
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [view, setView] = useState<View>(params.get("vista") === "lista" ? "list" : "graph");
  const [zoom, setZoom] = useState(1);
  const [showOptatives, setShowOptatives] = useState(true);
  const [query, setQuery] = useState("");
  const [dialogId, setDialogId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [canvas, setCanvas] = useState({ width: 0, height: 0 });

  const regionRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingId = useId();

  const columns = useMemo(() => {
    const cols: Array<{ key: string; label: string; phase?: number; subjects: Subject[] }> = curriculum.phases.map((p) => ({
      key: String(p.phase),
      label: `${p.phase}ª ${labels.phase.toLowerCase()}`,
      phase: p.phase,
      subjects: p.subjects,
    }));
    if (showOptatives && curriculum.optatives.length) cols.push({ key: OPT_COLUMN, label: labels.optatives, subjects: curriculum.optatives });
    return cols;
  }, [curriculum, showOptatives, labels]);

  // ─── Progresso do aluno (só no navegador) ──────────────────────────────────
  const [stored, updateStored] = useStoredProgress(year);
  const progress = useMemo<ProgressState>(
    () => ({ done: new Set(stored.done.filter((id) => graph.byId.has(id))), extraOptativeHours: stored.extraOptativeHours }),
    [stored, graph],
  );
  const statuses = useMemo(
    () => new Map(allSubjects(curriculum).map((s) => [s.id, statusOf(graph, curriculum, s.id, progress)] as const)),
    [curriculum, graph, progress],
  );
  const statusFor = useCallback((id: string): SubjectStatus => statuses.get(id) ?? "locked", [statuses]);
  const recommendation = useMemo(
    () => recommend(graph, curriculum, progress, { maxClasses: stored.maxClasses }),
    [graph, curriculum, progress, stored.maxClasses],
  );
  const progressSummary = useMemo(() => {
    const mandatory = mandatorySubjects(curriculum);
    return {
      mandatoryDone: mandatory.filter((s) => progress.done.has(s.id)).length,
      mandatoryTotal: mandatory.length,
      hoursDone: completedHours(curriculum, progress),
      optativeDone: optativeHoursDone(curriculum, progress),
      optativeRequired: requiredOptativeHours(curriculum),
      available: [...mandatory, ...curriculum.optatives].filter((s) => statuses.get(s.id) === "available").length,
    };
  }, [curriculum, progress, statuses]);

  const nameOf = useCallback((id: string) => `${id} ${graph.byId.get(id)?.shortName ?? ""}`.trim(), [graph]);
  const describeMissing = useCallback(
    (m: Missing) => [
      ...m.pre.map(nameOf),
      ...m.anyGroups.map((g) => P.missingAny.replace("{list}", g.map(nameOf).join(` ${P.or} `))),
      ...(m.hours > 0 ? [P.missingHours.replace("{hours}", String(m.hours))] : []),
    ].join("; "),
    [P, nameOf],
  );

  // ─── Cores derivadas da última ação ────────────────────────────────────────
  const blockedId = feedback?.kind === "blocked" && statusFor(feedback.id) === "locked" ? feedback.id : null;
  const needed = useMemo(() => (blockedId ? neededFor(graph, blockedId, progress) : new Set<string>()), [blockedId, graph, progress]);
  const unlockedNow = useMemo(
    () => new Set(feedback?.kind === "marked" || feedback?.kind === "bulk" ? feedback.unlocked.filter((id) => statusFor(id) === "available") : []),
    [feedback, statusFor],
  );
  const toneOf = (id: string): Tone => {
    if (id === blockedId) return "blocked";
    if (needed.has(id)) return "needed";
    const st = statusFor(id);
    if (st === "done") return "done";
    if (st === "available") return unlockedNow.has(id) ? "unlocked" : "available";
    return "locked";
  };

  // ─── Ações ─────────────────────────────────────────────────────────────────
  const setDone = (done: string[]) => updateStored((p) => ({ ...p, done }));
  const current = () => [...progress.done];

  const activate = (id: string) => {
    setFocusId(id);
    if (isSlot({ id })) {
      setFeedback({ kind: "slot", id });
      return;
    }
    if (progress.done.has(id)) {
      const prev = current();
      setDone(prev.filter((d) => d !== id));
      setFeedback({ kind: "unmarked", id, dependents: doneDependents(graph, id, progress), prev });
      return;
    }
    if (statusFor(id) === "locked") {
      setFeedback(blockedId === id ? null : { kind: "blocked", id });
      return;
    }
    const prev = current();
    const unlocked = unlockedBy(graph, curriculum, progress, [id]);
    setDone([...prev, id]);
    setFeedback({ kind: "marked", id, unlocked, prev });
  };
  const markMany = (ids: string[]) => {
    const fresh = ids.filter((id) => !progress.done.has(id));
    const prev = current();
    const unlocked = unlockedBy(graph, curriculum, progress, fresh);
    setDone([...prev, ...fresh]);
    setFeedback({ kind: "bulk", count: fresh.length, unlocked, prev });
  };
  const markWithPrerequisites = (id: string) => markMany(withPrerequisites(graph, id, progress));
  const markUpTo = (phase: number) =>
    markMany(curriculum.phases.filter((p) => p.phase <= phase).flatMap((p) => p.subjects).filter((s) => !isSlot(s)).map((s) => s.id));
  const unmarkMany = (ids: string[]) => {
    const prev = current();
    setDone(prev.filter((d) => !ids.includes(d)));
    setFeedback({ kind: "unmarkedMany", count: ids.length, prev });
  };
  const undo = (fb: Feedback) => {
    if (fb.kind === "reset") updateStored((p) => ({ ...p, done: fb.prev, extraOptativeHours: fb.extra }));
    else if ("prev" in fb) setDone(fb.prev);
    setFeedback(null);
  };
  const reset = () => {
    setFeedback({ kind: "reset", prev: current(), extra: stored.extraOptativeHours });
    updateStored((p) => ({ ...p, done: [], extraOptativeHours: 0 }));
  };
  /** Leva ao primeiro card amarelo (no celular ele costuma estar fora da tela). */
  const showNeeded = () => {
    const first = columns.flatMap((c) => c.subjects).find((s) => needed.has(s.id));
    const el = first ? cardRefs.current.get(first.id) : null;
    el?.scrollIntoView({ block: "center", inline: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const openDetails = (id: string) => {
    setFocusId(id);
    setDialogId(id);
  };

  // ─── URL como estado: matriz, disciplina em foco e vista ───────────────────
  useEffect(() => {
    const next = new URLSearchParams(params.toString());
    if (year === CURRICULUMS[0].year) next.delete("matriz");
    else next.set("matriz", String(year));
    if (focusId) next.set("disciplina", focusId);
    else next.delete("disciplina");
    if (view === "list") next.set("vista", "lista");
    else next.delete("vista");
    const qs = next.toString();
    if (qs !== params.toString()) router.replace(`${pathname}${qs ? `?${qs}` : ""}#fluxograma`, { scroll: false });
  }, [year, focusId, view, params, pathname, router]);

  const changeYear = (y: number) => {
    setYear(y);
    setFocusId(null);
    setHoverId(null);
    setFeedback(null);
    setDialogId(null);
    setEdges([]);
  };

  // ─── Linhas (só com as fases lado a lado) ──────────────────────────────────
  const edgeSpec = useMemo<Array<[string, string, EdgeKind]>>(() => {
    if (blockedId) {
      const out: Array<[string, string, EdgeKind]> = [];
      for (const node of [blockedId, ...needed]) for (const pre of graph.prereqs.get(node) ?? []) if (needed.has(pre)) out.push([pre, node, "need"]);
      return out;
    }
    if (feedback?.kind === "marked" && unlockedNow.size) {
      const from = feedback.id;
      return [...unlockedNow].filter((u) => (graph.prereqs.get(u) ?? []).includes(from)).map((u) => [from, u, "unlock"]);
    }
    const id = hoverId ?? focusId;
    if (!id || !graph.byId.has(id)) return [];
    return [
      ...(graph.prereqs.get(id) ?? []).map((pre): [string, string, EdgeKind] => [pre, id, "pre"]),
      ...(graph.dependents.get(id) ?? []).map((dep): [string, string, EdgeKind] => [id, dep, "post"]),
    ];
  }, [blockedId, needed, feedback, unlockedNow, hoverId, focusId, graph]);

  const computeEdges = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    if (!window.matchMedia(WIDE_QUERY).matches) {
      setEdges([]);
      setCanvas({ width: 0, height: 0 });
      return;
    }
    setCanvas({ width: board.scrollWidth, height: board.scrollHeight });
    // Offsets acumulados até o board (o card fica dentro de um invólucro posicionado).
    const rect = (id: string) => {
      const el = cardRefs.current.get(id);
      if (!el) return null;
      let x = 0;
      let y = 0;
      let node: HTMLElement | null = el;
      while (node && node !== board) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };
    const next: Edge[] = [];
    for (const [from, to, kind] of edgeSpec) {
      const a = rect(from);
      const b = rect(to);
      if (!a || !b) continue;
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 2;
      const x2 = b.x;
      const y2 = b.y + b.h / 2;
      const dx = Math.max(24, Math.abs(x2 - x1) / 2);
      next.push({ key: `${from}->${to}`, kind, d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}` });
    }
    setEdges(next);
  }, [edgeSpec]);

  useLayoutEffect(() => {
    // No próximo quadro: o layout (zoom, fases) já está aplicado.
    const frame = requestAnimationFrame(computeEdges);
    return () => cancelAnimationFrame(frame);
  }, [computeEdges, zoom, showOptatives, view, year]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => computeEdges());
    ro.observe(board);
    return () => ro.disconnect();
  }, [computeEdges, view]);

  // ─── Zoom / fase ───────────────────────────────────────────────────────────
  const fitToWidth = () => {
    const region = regionRef.current;
    const board = boardRef.current;
    if (!region || !board) return;
    const natural = board.scrollWidth * (1 / zoom);
    setZoom(Math.max(0.35, Math.min(1, (region.clientWidth - 8) / natural)));
  };
  const stepZoom = (dir: 1 | -1) => {
    const idx = ZOOM_STEPS.findIndex((z) => z >= zoom - 0.001);
    const nextIdx = Math.min(ZOOM_STEPS.length - 1, Math.max(0, (idx < 0 ? 3 : idx) + dir));
    setZoom(ZOOM_STEPS[nextIdx]);
  };
  const scrollToPhase = (phase: string) => {
    const el = document.querySelector<HTMLElement>(`#fluxograma [data-phase="${phase}"]`);
    if (!el) return;
    if (window.matchMedia(WIDE_QUERY).matches && view === "graph") el.scrollIntoView({ inline: "start", block: "nearest" });
    else el.scrollIntoView({ block: "start" });
  };

  const phaseProgress = (subjects: Subject[]) => {
    const real = subjects.filter((s) => !isSlot(s));
    return { done: real.filter((s) => progress.done.has(s.id)).length, total: real.length };
  };

  // ─── Teclado: setas entre cards; Enter/Espaço marca; Shift+Enter ou "i" detalha; Escape limpa ──
  const onCardKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, colIndex: number, rowIndex: number, id: string) => {
    const move = (c: number, r: number) => {
      const col = columns[Math.max(0, Math.min(columns.length - 1, c))];
      const target = col.subjects[Math.max(0, Math.min(col.subjects.length - 1, r))];
      cardRefs.current.get(target.id)?.focus();
    };
    switch (e.key) {
      case "ArrowRight": e.preventDefault(); move(colIndex + 1, rowIndex); break;
      case "ArrowLeft": e.preventDefault(); move(colIndex - 1, rowIndex); break;
      case "ArrowDown": e.preventDefault(); move(colIndex, rowIndex + 1); break;
      case "ArrowUp": e.preventDefault(); move(colIndex, rowIndex - 1); break;
      case "Home": e.preventDefault(); move(colIndex, 0); break;
      case "End": e.preventDefault(); move(colIndex, Number.MAX_SAFE_INTEGER); break;
      case "Escape": e.preventDefault(); setFeedback(null); setFocusId(null); break;
      case "i":
      case "I": e.preventDefault(); openDetails(id); break;
      case "Enter":
        e.preventDefault();
        if (e.shiftKey) openDetails(id);
        else activate(id);
        break;
      case " ": e.preventDefault(); activate(id); break;
    }
  };

  const results = useMemo(() => (query ? searchSubjects(curriculum, query).slice(0, 8) : []), [curriculum, query]);
  const pickResult = (id: string) => {
    setQuery("");
    setFocusId(id);
    if (view === "graph") {
      const el = cardRefs.current.get(id);
      el?.scrollIntoView({ block: "center", inline: "center" });
      el?.focus({ preventScroll: true });
    } else {
      setDialogId(id);
    }
  };

  const cardLabel = (s: Subject, tone: Tone) => {
    const action = isSlot(s) ? "" : tone === "done" ? P.cardUnmark : tone === "locked" || tone === "blocked" ? P.cardLocked : P.cardMark;
    return `${s.id} ${s.name}, ${s.hours} ${labels.hours}, ${P.tone[tone]}${action ? `. ${action}` : ""}`;
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="text-2xl font-black sm:text-3xl">
          {labels.title}
        </h2>
        <p className="max-w-3xl text-fg-muted">{labels.description}</p>
        {curriculum.prerequisitesSource === "legacy-unverified" && (
          <p className="rounded-lg border border-warning bg-surface px-3 py-2 text-sm text-fg" role="note">
            {labels.legacyPrerequisites}
          </p>
        )}
      </div>

      {/* ─── Barra de ferramentas ─── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:gap-4 sm:p-4 lg:flex-row lg:flex-wrap lg:items-center">
        <fieldset className="grid grid-cols-3 gap-1 rounded-full border border-line bg-canvas p-1 sm:flex sm:items-center">
          <legend className="sr-only">{labels.curriculum}</legend>
          {CURRICULUMS.map((c) => (
            <label key={c.id} className={`cursor-pointer rounded-full px-3 py-2 text-center text-sm font-bold focus-within:ring-2 focus-within:ring-focus sm:py-1.5 ${year === c.year ? "bg-action text-fg-on-action" : "text-fg-muted hover:text-fg"}`}>
              <input type="radio" name="matriz" value={c.year} checked={year === c.year} onChange={() => changeYear(c.year)} className="sr-only" />
              {c.name[locale]}
            </label>
          ))}
        </fieldset>

        <div className="flex gap-2 sm:contents">
          <fieldset className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-canvas p-1">
            <legend className="sr-only">{labels.view}</legend>
            {(["graph", "list"] as View[]).map((v) => (
              <label key={v} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold focus-within:ring-2 focus-within:ring-focus ${view === v ? "bg-action text-fg-on-action" : "text-fg-muted hover:text-fg"}`}>
                <input type="radio" name="vista" value={v} checked={view === v} onChange={() => setView(v)} className="sr-only" />
                {v === "graph" ? labels.graph : labels.list}
              </label>
            ))}
          </fieldset>

          <label className="relative min-w-0 flex-1 lg:max-w-xs">
            <span className="sr-only">{labels.search}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              className="min-h-10 w-full rounded-full border border-line-strong bg-surface px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            />
            {query && (
              <ul className="absolute left-0 right-0 top-full z-40 mt-1 max-h-64 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg">
                {results.length === 0 && <li className="px-3 py-2 text-sm text-fg-muted">{labels.noResults}</li>}
                {results.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => pickResult(s.id)}
                      className="flex w-full items-baseline gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <span className="font-mono text-xs text-fg-muted">{s.id}</span> {s.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </label>
        </div>

        {view === "graph" && (
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <button type="button" onClick={() => stepZoom(-1)} aria-label={labels.zoomOut} className={toolBtn}>−</button>
            <button type="button" onClick={() => stepZoom(1)} aria-label={labels.zoomIn} className={toolBtn}>+</button>
            <button type="button" onClick={fitToWidth} className={toolBtn}>{labels.fit}</button>
            <button type="button" onClick={() => setZoom(1)} className={toolBtn}>{labels.reset}</button>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showOptatives} onChange={(e) => setShowOptatives(e.target.checked)} className="size-4 accent-[var(--action-primary)]" />
          {labels.showOptatives}
        </label>
      </div>

      <ProgressPanel
        curriculum={curriculum}
        summary={progressSummary}
        extraOptativeHours={stored.extraOptativeHours}
        labels={P}
        onMarkUpTo={markUpTo}
        onExtraHours={(h) => updateStored((p) => ({ ...p, extraOptativeHours: Math.min(1000, Math.max(0, Math.round(h))) }))}
        onReset={reset}
      />

      <Legend labels={P} />

      {/* Fases: faixa rolável no celular, alvos de 44 px. */}
      <nav aria-label={labels.phase} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {columns.map((col) => {
          const pp = phaseProgress(col.subjects);
          const complete = pp.total > 0 && pp.done === pp.total;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => scrollToPhase(col.key)}
              aria-label={`${col.label}: ${P.phaseCount.replace("{done}", String(pp.done)).replace("{total}", String(pp.total))}`}
              className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-full border px-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${complete ? "border-success bg-[color-mix(in_srgb,var(--status-success)_16%,var(--bg-surface))] text-fg" : "border-line bg-surface text-fg-muted hover:text-fg"}`}
            >
              {complete && <CheckIcon className="size-3.5 text-success" />}
              {col.phase ?? col.label}
            </button>
          );
        })}
      </nav>

      {view === "graph" ? (
        <div
          ref={regionRef}
          role="region"
          aria-label={labels.region}
          tabIndex={0}
          className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:max-h-[80vh] sm:overflow-auto sm:border sm:border-line sm:bg-canvas sm:p-3"
        >
          <div ref={boardRef} className="relative sm:w-max" style={{ zoom }}>
            <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[5] hidden sm:block" width={canvas.width} height={canvas.height}>
              {edges.map((e) => (
                <path
                  key={e.key}
                  d={e.d}
                  fill="none"
                  stroke={EDGE_COLOR[e.kind]}
                  strokeWidth={e.kind === "pre" || e.kind === "post" ? 2 : 3}
                  strokeDasharray={e.kind === "post" ? "5 4" : undefined}
                  strokeLinecap="round"
                />
              ))}
            </svg>
            <div className="flex flex-col gap-6 sm:grid sm:grid-flow-col sm:gap-4 sm:[grid-auto-columns:176px]">
              {columns.map((col, colIndex) => {
                const pp = phaseProgress(col.subjects);
                return (
                  <div key={col.key} data-phase={col.key} className="flex scroll-mt-28 flex-col gap-2 sm:scroll-mt-0">
                    <h3 className="sticky top-[5.25rem] z-[6] flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-black sm:top-0 sm:justify-center sm:px-2 sm:py-1 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-widest sm:text-fg-muted">
                      <span>{col.label}</span>
                      {pp.total > 0 && <span className="text-xs font-bold text-fg-muted sm:hidden">{pp.done}/{pp.total}</span>}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-col">
                      {col.subjects.map((s, rowIndex) => {
                        const tone = toneOf(s.id);
                        return (
                          <div key={s.id} className="relative">
                            <button
                              type="button"
                              ref={(el) => { if (el) cardRefs.current.set(s.id, el); else cardRefs.current.delete(s.id); }}
                              onClick={() => activate(s.id)}
                              onPointerEnter={(e) => e.pointerType === "mouse" && setHoverId(s.id)}
                              onPointerLeave={(e) => e.pointerType === "mouse" && setHoverId(null)}
                              onKeyDown={(e) => onCardKeyDown(e, colIndex, rowIndex, s.id)}
                              aria-pressed={isSlot(s) ? undefined : tone === "done"}
                              aria-label={cardLabel(s, tone)}
                              className={`flex h-full min-h-[92px] w-full touch-manipulation select-none flex-col gap-1 rounded-xl border-2 p-2.5 pr-9 text-left transition-[background-color,border-color,box-shadow] duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${TONE_CLASS[tone]}`}
                            >
                              <span className="flex items-center gap-1.5">
                                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: CAT_COLORS[s.cat] }} />
                                <span className="font-mono text-[10px] font-bold text-fg-muted">{s.id}</span>
                                {s.ext && <span className="rounded bg-action px-1 text-[9px] font-black text-fg-on-action">EXT</span>}
                              </span>
                              <span className="text-[13px] font-bold leading-snug sm:text-[12px]">{s.shortName}</span>
                              <span className="mt-auto flex items-center justify-between gap-1 text-[10px] font-bold">
                                <span className="text-fg-muted">{s.hours} {labels.hours}</span>
                                <ToneMark tone={tone} slot={isSlot(s)} labels={P} />
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDetails(s.id)}
                              aria-label={P.info.replace("{name}", `${s.id} ${s.shortName}`)}
                              title={labels.details}
                              className="absolute right-1 top-1 z-10 inline-flex size-8 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                              <InfoIcon />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {columns.map((col) => (
            <section key={col.key} data-phase={col.key} className="scroll-mt-28 rounded-2xl border border-line bg-surface p-4">
              <h3 className="sticky top-[5.25rem] z-[5] -mx-4 bg-surface px-4 py-2 text-lg font-black text-action">{col.label}</h3>
              <ul className="mt-3 divide-y divide-line">
                {col.subjects.map((s) => {
                  const tone = toneOf(s.id);
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                      {isSlot(s) ? (
                        <span aria-hidden="true" className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 ${TONE_CLASS[tone]}`}>
                          {tone === "done" && <CheckIcon />}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => activate(s.id)}
                          aria-pressed={tone === "done"}
                          aria-label={cardLabel(s, tone)}
                          className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${TONE_CLASS[tone]}`}
                        >
                          {tone === "done" ? <CheckIcon /> : tone === "locked" || tone === "blocked" ? <LockIcon /> : null}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openDetails(s.id)}
                        className="min-w-0 basis-[calc(100%-2.75rem)] rounded text-left font-bold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:basis-auto"
                      >
                        <span className="font-mono text-xs text-fg-muted">{s.id}</span> {s.name}
                      </button>
                      <span className="text-xs text-fg-muted">
                        {s.hours} {labels.hours} · {labels.categories[s.cat]} · <span className={`font-bold ${TONE_TEXT[tone]}`}>{P.tone[tone]}</span>
                      </span>
                      {(s.pre.length > 0 || s.preAny.length > 0) && (
                        <span className="text-xs text-fg-muted">
                          {labels.prerequisites}: {[...s.pre, ...s.preAny.map((g) => `(${g.join(" / ")})`)].join(", ")}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <FeedbackBar
        feedback={feedback}
        labels={P}
        detailsLabel={labels.details}
        closeLabel={labels.close}
        nameOf={nameOf}
        missingText={blockedId ? describeMissing(missingFor(graph, curriculum, blockedId, progress)) : ""}
        onUndo={undo}
        onDetails={openDetails}
        onMarkWithPrereqs={markWithPrerequisites}
        onShowNeeded={showNeeded}
        onUnmarkMany={unmarkMany}
        onClose={() => setFeedback(null)}
      />
      <p className="hidden text-xs text-fg-muted sm:block">{labels.keyboardHelp}</p>

      <NextSemester
        recommendation={recommendation}
        graph={graph}
        labels={labels.next}
        hoursLabel={labels.hours}
        maxClasses={stored.maxClasses}
        nothingMarked={progress.done.size === 0 && progress.extraOptativeHours === 0}
        onMaxClasses={(n) => updateStored((p) => ({ ...p, maxClasses: n }))}
        onOpen={openDetails}
      />

      {/* ─── Categorias e fonte ─── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
        <p className="text-sm font-bold text-fg">{labels.legend}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {CATEGORIES.map((cat) => (
            <li key={cat} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: CAT_COLORS[cat] }} />
              {labels.categories[cat]}
            </li>
          ))}
        </ul>
        {curriculum.unknownPrerequisites.length > 0 && (
          <p className="text-xs text-fg-muted">
            {labels.unknownPrerequisites} <span className="font-mono">{curriculum.unknownPrerequisites.join(", ")}</span>
          </p>
        )}
        <a href={`/${curriculum.source.file.replace(/^public\//, "")}`} className="w-fit rounded text-sm font-bold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          {labels.pdf} · {curriculum.year}
        </a>
      </div>

      <SubjectDialog
        subject={dialogId ? graph.byId.get(dialogId) ?? null : null}
        graph={graph}
        labels={labels}
        status={dialogId ? statusFor(dialogId) : "locked"}
        missing={dialogId && statusFor(dialogId) === "locked" ? describeMissing(missingFor(graph, curriculum, dialogId, progress)) : ""}
        external={dialogId ? missingFor(graph, curriculum, dialogId, progress).external : []}
        done={progress.done}
        onToggle={(id) => activate(id)}
        onMarkWithPrereqs={markWithPrerequisites}
        onClose={() => setDialogId(null)}
        onSelect={openDetails}
      />
    </section>
  );
}

// ─── Peças ───────────────────────────────────────────────────────────────────

function Legend({ labels }: { labels: ProgressLabels }) {
  const items: Tone[] = ["available", "done", "locked", "blocked", "needed"];
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface px-4 py-3">
      <p className="text-sm font-bold">{labels.howTo}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {items.map((t) => (
          <li key={t} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-flex h-5 w-7 items-center justify-center rounded-md border-2 ${TONE_CLASS[t].replace(/ring-\S+/g, "")}`}>
              <ToneIcon tone={t} />
            </span>
            {labels.legend[t]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ToneMark({ tone, slot, labels }: { tone: Tone; slot: boolean; labels: ProgressLabels }) {
  if (slot && tone !== "done") return <span className="text-fg-muted">{labels.slotShort}</span>;
  return (
    <span className={`inline-flex items-center gap-0.5 ${TONE_TEXT[tone]}`}>
      <ToneIcon tone={tone} />
      {tone === "unlocked" ? labels.tone.unlocked : tone === "needed" ? labels.neededShort : null}
    </span>
  );
}

function ToneIcon({ tone }: { tone: Tone }) {
  if (tone === "done") return <CheckIcon />;
  if (tone === "locked" || tone === "blocked") return <LockIcon />;
  if (tone === "needed") return <AlertIcon />;
  return <PlusIcon />;
}

function FeedbackBar({
  feedback, labels, detailsLabel, closeLabel, nameOf, missingText, onUndo, onDetails, onMarkWithPrereqs, onShowNeeded, onUnmarkMany, onClose,
}: {
  feedback: Feedback | null;
  labels: ProgressLabels;
  detailsLabel: string;
  closeLabel: string;
  nameOf: (id: string) => string;
  missingText: string;
  onUndo: (fb: Feedback) => void;
  onDetails: (id: string) => void;
  onMarkWithPrereqs: (id: string) => void;
  onShowNeeded: () => void;
  onUnmarkMany: (ids: string[]) => void;
  onClose: () => void;
}) {
  const list = (ids: string[]) => {
    const shown = ids.slice(0, 4).map(nameOf).join(", ");
    return ids.length > 4 ? `${shown} ${labels.andMore.replace("{count}", String(ids.length - 4))}` : shown;
  };
  let tone = "border-line";
  let main: string = labels.tapHint;
  let extra = "";
  const actions: Array<{ label: string; run: () => void }> = [];

  if (feedback) {
    switch (feedback.kind) {
      case "marked":
        tone = "border-success";
        main = labels.marked.replace("{name}", nameOf(feedback.id));
        if (feedback.unlocked.length) extra = `${labels.unlockedList} ${list(feedback.unlocked)}`;
        actions.push({ label: labels.undo, run: () => onUndo(feedback) }, { label: detailsLabel, run: () => onDetails(feedback.id) });
        break;
      case "bulk":
        tone = "border-success";
        main = labels.markedMany.replace("{count}", String(feedback.count));
        if (feedback.unlocked.length) extra = `${labels.unlockedList} ${list(feedback.unlocked)}`;
        actions.push({ label: labels.undo, run: () => onUndo(feedback) });
        break;
      case "unmarked":
        main = labels.unmarked.replace("{name}", nameOf(feedback.id));
        if (feedback.dependents.length) {
          tone = "border-warning";
          extra = labels.dependentsDone.replace("{count}", String(feedback.dependents.length));
          actions.push({ label: labels.unmarkDependents, run: () => onUnmarkMany(feedback.dependents) });
        }
        actions.push({ label: labels.undo, run: () => onUndo(feedback) });
        break;
      case "unmarkedMany":
        main = labels.unmarkedMany.replace("{count}", String(feedback.count));
        actions.push({ label: labels.undo, run: () => onUndo(feedback) });
        break;
      case "blocked":
        tone = "border-danger";
        main = labels.blockedTitle.replace("{name}", nameOf(feedback.id));
        extra = missingText ? `${labels.missingTitle} ${missingText}` : "";
        actions.push(
          { label: labels.markWithPrereqs, run: () => onMarkWithPrereqs(feedback.id) },
          { label: labels.showNeeded, run: onShowNeeded },
          { label: detailsLabel, run: () => onDetails(feedback.id) },
        );
        break;
      case "slot":
        main = labels.slotHint;
        break;
      case "reset":
        main = labels.resetDone;
        actions.push({ label: labels.undo, run: () => onUndo(feedback) });
        break;
    }
  }

  return (
    <div className={`${feedback ? "sticky bottom-2 z-30 shadow-lg sm:bottom-3" : "relative"} -mx-1 flex flex-col gap-2 rounded-2xl border-2 bg-surface px-3 py-2.5 sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3 ${tone}`}>
      <div aria-live="polite" data-feedback className={`flex min-w-0 flex-col gap-0.5 text-sm ${feedback ? "pr-9 sm:pr-0" : ""}`}>
        <p className={feedback ? "font-bold leading-snug" : "text-fg-muted"}>{main}</p>
        {extra && <p className="line-clamp-2 text-xs text-fg-muted sm:line-clamp-none sm:text-sm">{extra}</p>}
      </div>
      {actions.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-2 sm:pr-11">
          {actions.map((a) => (
            <button key={a.label} type="button" onClick={a.run} className={`${smallBtn} shrink-0`}>{a.label}</button>
          ))}
        </div>
      )}
      {feedback && (
        <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:top-1/2 sm:-translate-y-1/2">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      )}
    </div>
  );
}

function CheckIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 2 21h20L12 3Zm0 7v5m0 3h.01" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}

const toolBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-sm font-bold text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
const smallBtn =
  "inline-flex min-h-9 items-center justify-center rounded-full border border-line-strong bg-surface px-3 text-sm font-bold text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
