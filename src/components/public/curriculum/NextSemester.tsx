"use client";

import { useId } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { CurriculumGraph } from "@/lib/curriculum/graph";
import { CLASS_LOADS, type Recommendation, type SuggestionReason } from "@/lib/curriculum/progress";

type Labels = Dictionary["flowchart"]["next"];

const fill = (s: string, values: Record<string, number | string>) => Object.entries(values).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), s);

/**
 * "Sugestão para o próximo semestre" (FLOW-003): disciplinas liberadas,
 * priorizando pendências de fases anteriores e o caminho crítico, dentro do
 * teto de aulas semanais escolhido; inclui optativas quando faltam horas.
 */
export function NextSemester({
  recommendation: r,
  graph,
  labels,
  hoursLabel,
  maxClasses,
  nothingMarked,
  onMaxClasses,
  onOpen,
}: {
  recommendation: Recommendation;
  graph: CurriculumGraph;
  labels: Labels;
  hoursLabel: string;
  maxClasses: number;
  nothingMarked: boolean;
  onMaxClasses: (n: number) => void;
  onOpen: (id: string) => void;
}) {
  const titleId = useId();
  const name = (id: string) => graph.byId.get(id)?.shortName ?? id;
  const reasonText = (reason: SuggestionReason) => {
    switch (reason.type) {
      case "behind": return fill(labels.reasonBehind, { phase: reason.phase });
      case "onTrack": return fill(labels.reasonOnTrack, { phase: reason.phase });
      case "ahead": return fill(labels.reasonAhead, { phase: reason.phase });
      case "unlocks": return fill(reason.count === 1 ? labels.reasonUnlocksOne : labels.reasonUnlocks, { count: reason.count });
      case "optative": return fill(labels.reasonOptative, { remaining: reason.remaining });
    }
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 id={titleId} className="text-xl font-black">{labels.title}</h3>
          <p className="max-w-2xl text-sm text-fg-muted">{nothingMarked ? labels.introEmpty : labels.intro}</p>
          {r.currentPhase !== null && !nothingMarked && <p className="text-sm font-bold">{fill(labels.estimate, { phase: r.nextPhase })}</p>}
        </div>
        <label className="flex shrink-0 flex-col gap-1 text-sm font-bold">
          {labels.load}
          <select
            value={maxClasses}
            onChange={(e) => onMaxClasses(Number(e.target.value))}
            className="min-h-11 rounded-full border border-line-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {CLASS_LOADS.map((n) => (
              <option key={n} value={n}>{fill(labels.loadOption, { n })}</option>
            ))}
          </select>
        </label>
      </div>

      {r.currentPhase === null && r.optativeRemaining === 0 ? (
        <p className="rounded-xl bg-canvas px-4 py-3 font-bold text-success">{labels.allDone}</p>
      ) : r.suggestions.length === 0 ? (
        <p className="rounded-xl bg-canvas px-4 py-3 text-sm">{labels.none}</p>
      ) : (
        <>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {r.suggestions.map((s, i) => {
              const subject = graph.byId.get(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(s.id)}
                    className="flex h-full w-full flex-col gap-1 rounded-xl border border-line bg-canvas p-3 text-left hover:border-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-fg-muted">{i + 1}. {s.id}</span>
                      <span className="text-xs font-bold text-fg-muted">
                        {subject?.hours} {hoursLabel} · {fill(labels.classes, { n: s.classes })}
                      </span>
                    </span>
                    <span className="font-bold leading-snug">{subject?.name}</span>
                    <span className="flex flex-wrap gap-1.5">
                      {s.reasons.map((reason) => (
                        <span
                          key={reason.type}
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${reason.type === "behind" ? "border-warning text-warning" : reason.type === "optative" ? "border-info text-info" : "border-line-strong text-fg-muted"}`}
                        >
                          {reasonText(reason)}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="text-sm font-bold">
            {fill(labels.total, { count: r.suggestions.length, classes: r.totalClasses, hours: r.totalHours })}
          </p>
        </>
      )}

      {r.unlocksNext.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold">{labels.unlocks}</p>
          <ul className="flex flex-wrap gap-2">
            {r.unlocksNext.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onOpen(id)}
                  className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-left text-sm hover:border-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <span className="font-mono text-xs text-fg-muted">{id}</span> {name(id)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(r.waitingHours.length > 0 || r.optativeRemaining > 0) && (
        <ul className="flex flex-col gap-1 text-sm text-fg-muted">
          {r.optativeRemaining > 0 && <li>{fill(labels.optativesRemaining, { remaining: r.optativeRemaining })}</li>}
          {r.waitingHours.map((w) => (
            <li key={w.id}>{fill(labels.waitingHours, { name: name(w.id), hours: w.hours })}</li>
          ))}
        </ul>
      )}

      <p className="text-xs text-fg-muted">{labels.disclaimer}</p>
    </section>
  );
}
