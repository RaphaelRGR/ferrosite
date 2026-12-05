"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { allSubjects, CURRICULUMS, type Subject, type SubjectCategory } from "@/content/curriculums";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { buildGraph, neighborhood, searchSubjects } from "@/lib/curriculum/graph";
import {
  completedHours, isSlot, mandatorySubjects, missingFor, optativeHoursDone, recommend, requiredOptativeHours,
  statusOf, withPrerequisites, type Missing, type ProgressState, type SubjectStatus,
} from "@/lib/curriculum/progress";
import { useStoredProgress } from "@/lib/curriculum/progress-store";
import { NextSemester } from "./NextSemester";
import { ProgressPanel } from "./ProgressPanel";
import { SubjectDialog } from "./SubjectDialog";

type Labels = Dictionary["flowchart"];
type View = "graph" | "list";

/** Paleta categórica (decorativa: borda superior dos cards; o rótulo textual está na legenda). */
const CAT_COLORS: Record<SubjectCategory, string> = {
  math: "#2563eb", physics: "#16a34a", mech: "#d97706", fluid: "#ca8a04", elec: "#7c3aed", railway: "#0d9488",
  material: "#9a3412", human: "#64748b", design: "#0891b2", comp: "#4f46e5", project: "#db2777", mgmt: "#475569",
};
const CATEGORIES = Object.keys(CAT_COLORS) as SubjectCategory[];
const OPT_COLUMN = "__optatives__";
const ZOOM_STEPS = [0.5, 0.65, 0.8, 1, 1.15, 1.3];

interface Edge {
  key: string;
  d: string;
  kind: "ancestor" | "descendant";
}

/**
 * Explorador do fluxograma (09/FLOW-002): três matrizes, grafo por fase com
 * optativas, seleção persistente (mouse/toque/teclado), ancestrais e
 * dependentes, zoom/ajuste, navegação por fase, lista equivalente, estado na
 * URL e painel acessível. Geometria calculada a partir do layout real
 * (offsets) e recalculada em resize, sem depender de scroll do documento.
 */
export function CurriculumExplorer({ labels, locale }: { labels: Labels; locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const initialYear = Number(params.get("matriz")) || CURRICULUMS[0].year;
  const [year, setYear] = useState(CURRICULUMS.some((c) => c.year === initialYear) ? initialYear : CURRICULUMS[0].year);
  const curriculum = useMemo(() => CURRICULUMS.find((c) => c.year === year) ?? CURRICULUMS[0], [year]);
  const graph = useMemo(() => buildGraph(curriculum), [curriculum]);

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const id = params.get("disciplina");
    return id && graph.byId.has(id) ? id : null;
  });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [view, setView] = useState<View>(params.get("vista") === "lista" ? "list" : "graph");
  const [zoom, setZoom] = useState(1);
  const [showOptatives, setShowOptatives] = useState(true);
  const [query, setQuery] = useState("");
  const [dialogId, setDialogId] = useState<string | null>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [canvas, setCanvas] = useState({ width: 0, height: 0 });

  const regionRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingId = useId();

  // ─── Progresso do aluno (FLOW-003): só no navegador ─────────────────────────
  const P = labels.progress;
  const [stored, updateStored] = useStoredProgress(year);
  const [announcement, setAnnouncement] = useState("");
  const progress = useMemo<ProgressState>(
    () => ({ done: new Set(stored.done.filter((id) => graph.byId.has(id))), extraOptativeHours: stored.extraOptativeHours }),
    [stored, graph],
  );
  const statuses = useMemo(
    () => new Map(allSubjects(curriculum).map((s) => [s.id, statusOf(graph, curriculum, s.id, progress)] as const)),
    [curriculum, graph, progress],
  );
  const statusFor = (id: string): SubjectStatus => statuses.get(id) ?? "locked";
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

  const addDone = (ids: string[]) => updateStored((p) => ({ ...p, done: [...new Set([...p.done, ...ids])] }));
  const toggleDone = (id: string) => {
    if (isSlot({ id })) {
      select(id);
      setAnnouncement(P.slotHint);
      return;
    }
    if (progress.done.has(id)) {
      updateStored((p) => ({ ...p, done: p.done.filter((d) => d !== id) }));
      setAnnouncement(P.unmarked.replace("{name}", nameOf(id)));
      return;
    }
    if (statusFor(id) === "locked") {
      select(id);
      setAnnouncement(`${P.lockedHint.replace("{name}", nameOf(id))} ${describeMissing(missingFor(graph, curriculum, id, progress))}`);
      return;
    }
    addDone([id]);
    setAnnouncement(P.marked.replace("{name}", nameOf(id)));
  };
  const markWithPrerequisites = (id: string) => {
    const ids = withPrerequisites(graph, id, progress);
    addDone(ids);
    setAnnouncement(P.markedMany.replace("{count}", String(ids.length)));
  };
  const markUpTo = (phase: number) => {
    const ids = curriculum.phases.filter((p) => p.phase <= phase).flatMap((p) => p.subjects).filter((s) => !isSlot(s)).map((s) => s.id);
    addDone(ids);
    setAnnouncement(P.markedMany.replace("{count}", String(ids.filter((id) => !progress.done.has(id)).length)));
  };

  const activeId = selectedId ?? previewId;
  const hood = useMemo(() => (activeId && graph.byId.has(activeId) ? neighborhood(graph, activeId) : null), [activeId, graph]);

  // ─── URL como estado (09): matriz, disciplina e vista ──────────────────────
  useEffect(() => {
    const next = new URLSearchParams(params.toString());
    if (year === CURRICULUMS[0].year) next.delete("matriz");
    else next.set("matriz", String(year));
    if (selectedId) next.set("disciplina", selectedId);
    else next.delete("disciplina");
    if (view === "list") next.set("vista", "lista");
    else next.delete("vista");
    const qs = next.toString();
    if (qs !== params.toString()) router.replace(`${pathname}${qs ? `?${qs}` : ""}#fluxograma`, { scroll: false });
  }, [year, selectedId, view, params, pathname, router]);

  const changeYear = (y: number) => {
    setYear(y);
    setSelectedId(null);
    setPreviewId(null);
    setEdges([]);
  };

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setPreviewId(null);
  }, []);

  // ─── Geometria das arestas: offsets reais dentro do board, recalculados em resize ──
  const computeEdges = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    setCanvas({ width: board.scrollWidth, height: board.scrollHeight });
    if (!hood) {
      setEdges([]);
      return;
    }
    const rect = (id: string) => {
      const el = cardRefs.current.get(id);
      if (!el) return null;
      return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    };
    const next: Edge[] = [];
    for (const [from, to, kind] of hood.edges) {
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
  }, [hood]);

  useLayoutEffect(() => {
    computeEdges();
  }, [computeEdges, zoom, showOptatives, view, year]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => computeEdges());
    ro.observe(board);
    return () => ro.disconnect();
  }, [computeEdges]);

  // ─── Zoom / ajuste / fase ──────────────────────────────────────────────────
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
  const scrollToPhase = (phase: number | string) => {
    const el = boardRef.current?.querySelector<HTMLElement>(`[data-phase="${phase}"]`);
    el?.scrollIntoView({ inline: "start", block: "nearest", behavior: "auto" });
  };

  // ─── Teclado espacial (09): setas entre cards, Enter seleciona, Shift+Enter detalha, Escape limpa ──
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
      case "Escape": e.preventDefault(); select(null); break;
      case " ":
        e.preventDefault();
        toggleDone(id);
        break;
      case "Enter":
        e.preventDefault();
        if (e.shiftKey) { select(id); setDialogId(id); } else select(id);
        break;
    }
  };

  const results = useMemo(() => (query ? searchSubjects(curriculum, query).slice(0, 8) : []), [curriculum, query]);
  const summary = hood
    ? labels.summary
        .replace("{name}", `${hood.id} ${graph.byId.get(hood.id)?.shortName ?? ""}`)
        .replace("{ancestors}", String(hood.ancestors.size))
        .replace("{descendants}", String(hood.descendants.size))
    : labels.noSelection;

  const cardState = (id: string): "selected" | "ancestor" | "descendant" | "dimmed" | "idle" => {
    if (!hood) return "idle";
    if (id === hood.id) return "selected";
    if (hood.ancestors.has(id)) return "ancestor";
    if (hood.descendants.has(id)) return "descendant";
    return "dimmed";
  };

  const stateClass: Record<ReturnType<typeof cardState>, string> = {
    idle: "border-line hover:border-line-strong",
    selected: "border-action ring-2 ring-action ring-offset-2 ring-offset-canvas z-20",
    ancestor: "border-info z-10",
    descendant: "border-success z-10",
    dimmed: "border-line opacity-40",
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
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
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 lg:flex-row lg:flex-wrap lg:items-center">
        <fieldset className="flex items-center gap-1 rounded-full border border-line bg-canvas p-1">
          <legend className="sr-only">{labels.curriculum}</legend>
          {CURRICULUMS.map((c) => (
            <label key={c.id} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold focus-within:ring-2 focus-within:ring-focus ${year === c.year ? "bg-action text-fg-on-action" : "text-fg-muted hover:text-fg"}`}>
              <input type="radio" name="matriz" value={c.year} checked={year === c.year} onChange={() => changeYear(c.year)} className="sr-only" />
              {c.name[locale]}
            </label>
          ))}
        </fieldset>

        <fieldset className="flex items-center gap-1 rounded-full border border-line bg-canvas p-1">
          <legend className="sr-only">{labels.view}</legend>
          {(["graph", "list"] as View[]).map((v) => (
            <label key={v} className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold focus-within:ring-2 focus-within:ring-focus ${view === v ? "bg-action text-fg-on-action" : "text-fg-muted hover:text-fg"}`}>
              <input type="radio" name="vista" value={v} checked={view === v} onChange={() => setView(v)} className="sr-only" />
              {v === "graph" ? labels.graph : labels.list}
            </label>
          ))}
        </fieldset>

        <label className="relative flex-1 lg:max-w-xs">
          <span className="sr-only">{labels.search}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="min-h-10 w-full rounded-full border border-line-strong bg-surface px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          />
          {query && (
            <ul className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg">
              {results.length === 0 && <li className="px-3 py-2 text-sm text-fg-muted">{labels.noResults}</li>}
              {results.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => { select(s.id); setQuery(""); cardRefs.current.get(s.id)?.scrollIntoView({ block: "nearest", inline: "center" }); }}
                    className="flex w-full items-baseline gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <span className="font-mono text-xs text-fg-muted">{s.id}</span> {s.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </label>

        {view === "graph" && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => stepZoom(-1)} aria-label={labels.zoomOut} className={toolBtn}>−</button>
            <button type="button" onClick={() => stepZoom(1)} aria-label={labels.zoomIn} className={toolBtn}>+</button>
            <button type="button" onClick={fitToWidth} className={toolBtn}>{labels.fit}</button>
            <button type="button" onClick={() => setZoom(1)} className={toolBtn}>{labels.reset}</button>
            <label className="ml-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={showOptatives} onChange={(e) => setShowOptatives(e.target.checked)} className="size-4 accent-[var(--action-primary)]" />
              {labels.showOptatives}
            </label>
          </div>
        )}
      </div>

      <ProgressPanel
        curriculum={curriculum}
        summary={progressSummary}
        extraOptativeHours={stored.extraOptativeHours}
        labels={P}
        onMarkUpTo={markUpTo}
        onExtraHours={(h) => updateStored((p) => ({ ...p, extraOptativeHours: Math.min(1000, Math.max(0, Math.round(h))) }))}
        onReset={() => { updateStored((p) => ({ ...p, done: [], extraOptativeHours: 0 })); setAnnouncement(P.resetDone); }}
      />

      {/* ─── Seleção atual (anúncio + ações) ─── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p aria-live="polite" className="text-sm font-bold">{summary}</p>
          {selectedId && (
            <SelectionStatus
              status={statusFor(selectedId)}
              slot={isSlot({ id: selectedId })}
              missing={statusFor(selectedId) === "locked" ? describeMissing(missingFor(graph, curriculum, selectedId, progress)) : ""}
              labels={P}
            />
          )}
          <p aria-live="polite" className="sr-only">{announcement}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedId && !isSlot({ id: selectedId }) && (
            statusFor(selectedId) === "locked" ? (
              <button type="button" onClick={() => markWithPrerequisites(selectedId)} className={toolBtn}>{P.markWithPrereqs}</button>
            ) : (
              <button type="button" onClick={() => toggleDone(selectedId)} aria-pressed={progress.done.has(selectedId)} className={toolBtn}>
                {progress.done.has(selectedId) ? P.unmark : P.markDone}
              </button>
            )
          )}
          <button type="button" disabled={!selectedId} onClick={() => selectedId && setDialogId(selectedId)} className={`${toolBtn} disabled:opacity-40`}>
            {labels.details}
          </button>
          <button type="button" disabled={!selectedId} onClick={() => select(null)} className={`${toolBtn} disabled:opacity-40`}>
            {labels.clear}
          </button>
        </div>
      </div>

      {view === "graph" ? (
        <>
          {/* Celular (DESIGN-D): a lista é mais confortável; o grafo continua disponível. */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 sm:hidden">
            <p className="text-sm text-fg-muted">{labels.mobileHint}</p>
            <button type="button" onClick={() => setView("list")} className={toolBtn}>
              {labels.switchToList}
            </button>
          </div>
          {/* Navegação por fase (útil no toque/mobile): alvos de 44 px; no celular, uma faixa rolável. */}
          <nav aria-label={labels.phase} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {columns.map((col) => (
              <button key={col.key} type="button" onClick={() => scrollToPhase(col.key)} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface px-3 text-sm font-bold text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                {col.phase ?? col.label}
              </button>
            ))}
          </nav>

          <div
            ref={regionRef}
            role="region"
            aria-label={labels.region}
            tabIndex={0}
            className="overflow-auto rounded-2xl border border-line bg-canvas p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            style={{ maxHeight: "80vh" }}
          >
            <div ref={boardRef} className="relative w-max" style={{ zoom }}>
              <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[5]" width={canvas.width} height={canvas.height}>
                {edges.map((e) => (
                  <path
                    key={e.key}
                    d={e.d}
                    fill="none"
                    stroke={e.kind === "ancestor" ? "var(--status-info)" : "var(--status-success)"}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    opacity={0.9}
                  />
                ))}
              </svg>
              <div className="grid grid-flow-col gap-4" style={{ gridAutoColumns: "172px" }}>
                {columns.map((col, colIndex) => (
                  <div key={col.key} data-phase={col.key} className="flex flex-col gap-2">
                    <h3 className="sticky top-0 z-[6] rounded-md border border-line bg-surface px-2 py-1 text-center text-[11px] font-bold uppercase tracking-widest text-fg-muted">
                      {col.label}
                    </h3>
                    {col.subjects.map((s, rowIndex) => {
                      const st = cardState(s.id);
                      const ps = statusFor(s.id);
                      const slot = isSlot(s);
                      return (
                        <div key={s.id} className="relative">
                        <button
                          type="button"
                          ref={(el) => { if (el) cardRefs.current.set(s.id, el); else cardRefs.current.delete(s.id); }}
                          onClick={() => (selectedId === s.id ? setDialogId(s.id) : select(s.id))}
                          onMouseEnter={() => !selectedId && setPreviewId(s.id)}
                          onMouseLeave={() => !selectedId && setPreviewId(null)}
                          onFocus={() => !selectedId && setPreviewId(s.id)}
                          onKeyDown={(e) => onCardKeyDown(e, colIndex, rowIndex, s.id)}
                          aria-pressed={selectedId === s.id}
                          aria-label={`${s.id} ${s.name}, ${s.hours} ${labels.hours}, ${P.status[ps]}${st === "ancestor" ? `, ${labels.ancestor}` : st === "descendant" ? `, ${labels.descendant}` : ""}`}
                          className={`relative flex min-h-[84px] w-full flex-col gap-1 rounded-lg border p-2.5 pr-9 text-left transition-[opacity,border-color,background-color] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${stateClass[st]} ${progressClass[ps]}`}
                          style={{ borderTopWidth: 4, borderTopColor: CAT_COLORS[s.cat] }}
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-fg-muted">{s.id}</span>
                            {s.ext && <span className="rounded bg-action px-1 text-[9px] font-black text-fg-on-action">EXT</span>}
                          </span>
                          <span className="text-[12px] font-bold leading-snug">{s.shortName}</span>
                          <span className="mt-auto flex items-center justify-between gap-1 text-[10px] font-bold text-fg-muted">
                            <span>{s.hours} {labels.hours}</span>
                            {ps === "available" && !slot && <span className="text-success">{P.statusShort.available}</span>}
                          </span>
                        </button>
                        <DoneToggle
                          status={ps}
                          slot={slot}
                          label={(progress.done.has(s.id) ? P.toggleUndo : ps === "locked" ? P.toggleLocked : P.toggle).replace("{name}", `${s.id} ${s.shortName}`)}
                          onToggle={() => toggleDone(s.id)}
                        />
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs text-fg-muted">{labels.keyboardHelp}</p>
        </>
      ) : (
        <div className="flex flex-col gap-6">
          {columns.map((col) => (
            <section key={col.key} className="rounded-2xl border border-line bg-surface p-4">
              {/* fase fixa no topo enquanto a lista da fase rola (abaixo do cabeçalho do site) */}
              <h3 className="sticky top-[5.75rem] z-[5] -mx-4 bg-surface px-4 py-2 text-lg font-black text-action">{col.label}</h3>
              <ul className="mt-3 divide-y divide-line">
                {col.subjects.map((s) => {
                  const st = cardState(s.id);
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                      <DoneToggle
                        status={statusFor(s.id)}
                        slot={isSlot(s)}
                        inline
                        label={(progress.done.has(s.id) ? P.toggleUndo : statusFor(s.id) === "locked" ? P.toggleLocked : P.toggle).replace("{name}", `${s.id} ${s.shortName}`)}
                        onToggle={() => toggleDone(s.id)}
                      />
                      <button
                        type="button"
                        onClick={() => (selectedId === s.id ? setDialogId(s.id) : select(s.id))}
                        aria-pressed={selectedId === s.id}
                        className={`min-w-0 basis-[calc(100%-2.75rem)] rounded text-left font-bold underline-offset-4 hover:underline sm:basis-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${st === "selected" ? "text-link" : ""}`}
                      >
                        <span className="font-mono text-xs text-fg-muted">{s.id}</span> {s.name}
                      </button>
                      <span className="text-xs text-fg-muted">{s.hours} {labels.hours} · {labels.categories[s.cat]} · <span className={statusFor(s.id) === "available" ? "font-bold text-success" : ""}>{P.status[statusFor(s.id)]}</span></span>
                      {(s.pre.length > 0 || s.preAny.length > 0) && (
                        <span className="text-xs text-fg-muted">
                          {labels.prerequisites}: {[...s.pre, ...s.preAny.map((g) => `(${g.join(" / ")})`)].join(", ")}
                        </span>
                      )}
                      {st === "ancestor" && <span className="text-xs font-bold text-info">{labels.ancestor}</span>}
                      {st === "descendant" && <span className="text-xs font-bold text-success">{labels.descendant}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <NextSemester
        recommendation={recommendation}
        graph={graph}
        labels={labels.next}
        hoursLabel={labels.hours}
        maxClasses={stored.maxClasses}
        nothingMarked={progress.done.size === 0 && progress.extraOptativeHours === 0}
        onMaxClasses={(n) => updateStored((p) => ({ ...p, maxClasses: n }))}
        onOpen={(id) => { select(id); setDialogId(id); }}
      />

      {/* ─── Legenda ─── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
        <p className="text-sm font-bold text-fg">{labels.legend}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li className="flex items-center gap-2"><span aria-hidden="true" className={`inline-flex size-5 items-center justify-center rounded-full border ${toggleClass.done}`}><CheckIcon /></span> {P.status.done}</li>
          <li className="flex items-center gap-2"><span aria-hidden="true" className={`inline-flex size-5 items-center justify-center rounded-full border ${toggleClass.available}`} /> {P.status.available}</li>
          <li className="flex items-center gap-2"><span aria-hidden="true" className={`inline-flex size-5 items-center justify-center rounded-full border ${toggleClass.locked}`}><LockIcon /></span> {P.status.locked}</li>
        </ul>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-6 rounded border-2 border-action" /> {labels.selected}</li>
          <li className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-6 rounded border-2 border-info" /> {labels.ancestor}</li>
          <li className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-6 rounded border-2 border-success" /> {labels.descendant}</li>
        </ul>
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
        onToggle={toggleDone}
        onMarkWithPrereqs={markWithPrerequisites}
        onClose={() => setDialogId(null)}
        onSelect={(id) => { select(id); setDialogId(id); }}
      />
    </section>
  );
}

/** Fundo por progresso (a borda continua com a seleção/vizinhança). */
const progressClass: Record<SubjectStatus, string> = {
  done: "bg-[color-mix(in_srgb,var(--status-success)_14%,var(--bg-surface))] text-fg",
  available: "bg-surface text-fg",
  locked: "bg-surface text-fg-muted",
};

const toggleClass: Record<SubjectStatus, string> = {
  done: "border-success bg-success text-fg-on-action",
  available: "border-success bg-surface text-success",
  locked: "border-line-strong bg-canvas text-fg-muted",
};

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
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

/** Marcador "cursada": liberada = círculo vazio; cursada = check; trancada = cadeado (clicar mostra o que falta). */
function DoneToggle({ status, slot, label, inline = false, onToggle }: { status: SubjectStatus; slot: boolean; label: string; inline?: boolean; onToggle: () => void }) {
  if (slot) {
    return (
      <span aria-hidden="true" className={`${inline ? "" : "absolute right-2 top-3"} inline-flex size-7 items-center justify-center rounded-full border ${toggleClass[status]}`}>
        {status === "done" ? <CheckIcon /> : null}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={status === "done"}
      title={label}
      className={`${inline ? "" : "absolute right-1.5 top-2.5 z-[25]"} inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors hover:border-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none ${toggleClass[status]}`}
    >
      {status === "done" ? <CheckIcon /> : status === "locked" ? <LockIcon /> : null}
    </button>
  );
}

function SelectionStatus({ status, slot, missing, labels }: { status: SubjectStatus; slot: boolean; missing: string; labels: Dictionary["flowchart"]["progress"] }) {
  if (slot) return <p className="text-sm text-fg-muted">{labels.slotHint}</p>;
  if (status === "locked") {
    return (
      <p className="text-sm">
        <span className="font-bold">{labels.missingTitle}</span> {missing}
      </p>
    );
  }
  return <p className={`text-sm ${status === "available" ? "text-success" : "text-fg-muted"}`}>{labels.status[status]}</p>;
}

const toolBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-sm font-bold text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
