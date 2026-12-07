"use client";

import { useId, useState } from "react";
import type { CurriculumData } from "@/content/curriculums";
import type { Dictionary } from "@/i18n/dictionaries";

type Labels = Dictionary["flowchart"]["progress"];

export interface ProgressSummary {
  mandatoryDone: number;
  mandatoryTotal: number;
  hoursDone: number;
  optativeDone: number;
  optativeRequired: number;
  available: number;
}

/**
 * Painel "Meu progresso" (FLOW-003): resumo do que foi marcado, atalho para
 * marcar fases inteiras, horas de optativas fora do rol e "Zerar progresso".
 */
export function ProgressPanel({
  curriculum,
  summary,
  extraOptativeHours,
  labels,
  onMarkUpTo,
  onExtraHours,
  onReset,
}: {
  curriculum: CurriculumData;
  summary: ProgressSummary;
  extraOptativeHours: number;
  labels: Labels;
  onMarkUpTo: (phase: number) => void;
  onExtraHours: (hours: number) => void;
  onReset: () => void;
}) {
  const [upTo, setUpTo] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const titleId = useId();
  const pct = summary.mandatoryTotal ? Math.round((summary.mandatoryDone / summary.mandatoryTotal) * 100) : 0;
  const fill = (s: string, values: Record<string, number | string>) => Object.entries(values).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), s);

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-lg font-black">{labels.title}</h3>
        <p className="max-w-3xl text-sm text-fg-muted">{labels.intro}</p>
      </div>

      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={labels.title}
          className="h-2.5 overflow-hidden rounded-full bg-canvas"
        >
          <div className="h-full rounded-full bg-success transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="font-bold">{fill(labels.mandatoryDone, { done: summary.mandatoryDone, total: summary.mandatoryTotal })} ({pct}%)</li>
          <li>{fill(labels.hoursDone, { hours: summary.hoursDone })}</li>
          <li>
            {summary.optativeRequired > 0
              ? fill(labels.optativesDone, { done: Math.min(summary.optativeDone, summary.optativeRequired), required: summary.optativeRequired })
              : fill(labels.optativesNoRule, { done: summary.optativeDone })}
          </li>
          <li className="text-success">{fill(labels.available, { count: summary.available })}</li>
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onMarkUpTo(upTo);
          }}
        >
          <label className="flex flex-col gap-1 text-sm font-bold">
            {labels.markUpTo}
            <select
              value={upTo}
              onChange={(e) => setUpTo(Number(e.target.value))}
              className="min-h-11 rounded-full border border-line-strong bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              {curriculum.phases.map((p) => (
                <option key={p.phase} value={p.phase}>
                  {fill(labels.phaseOption, { phase: p.phase })}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={btn}>{labels.markUpToAction}</button>
        </form>
      </div>

      <details className="group text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full font-bold text-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          {labels.moreOptions}
        </summary>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="flex flex-col gap-1 text-sm font-bold">
            {labels.extraOptatives}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              step={18}
              value={extraOptativeHours}
              onChange={(e) => onExtraHours(Number(e.target.value) || 0)}
              aria-describedby={`${titleId}-extra`}
              className="min-h-11 w-32 rounded-full border border-line-strong bg-surface px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            />
          </label>
          <p id={`${titleId}-extra`} className="text-xs text-fg-muted sm:max-w-56 sm:self-center">{labels.extraOptativesHelp}</p>
          <div className="flex gap-2 sm:ml-auto">
            {confirming ? (
              <>
                <span className="self-center text-sm font-bold">{labels.resetConfirm}</span>
                <button type="button" className={btn} onClick={() => { onReset(); setConfirming(false); }}>{labels.resetYes}</button>
                <button type="button" className={btn} onClick={() => setConfirming(false)}>{labels.resetNo}</button>
              </>
            ) : (
              <button type="button" className={btn} disabled={summary.mandatoryDone === 0 && summary.optativeDone === 0} onClick={() => setConfirming(true)}>
                {labels.reset}
              </button>
            )}
          </div>
        </div>
      </details>
    </section>
  );
}

const btn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-sm font-bold text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-40";
