"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { Subject } from "@/content/curriculums";
import type { CurriculumGraph } from "@/lib/curriculum/graph";
import { isSlot, type SubjectStatus } from "@/lib/curriculum/progress";
import type { Dictionary } from "@/i18n/dictionaries";

type Labels = Dictionary["flowchart"];

/**
 * Painel de detalhes da disciplina (09): ementa oficial, carga, categoria,
 * extensão, pré-requisitos (com alternativas), dependentes e equivalências.
 * Cada código relacionado é um botão que troca a seleção.
 */
export function SubjectDialog({
  subject,
  graph,
  labels,
  status,
  missing,
  external,
  done,
  onClose,
  onSelect,
  onToggle,
  onMarkWithPrereqs,
}: {
  subject: Subject | null;
  graph: CurriculumGraph;
  labels: Labels;
  /** Progresso do aluno (FLOW-003). */
  status: SubjectStatus;
  missing: string;
  external: string[];
  done: ReadonlySet<string>;
  onClose: () => void;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onMarkWithPrereqs: (id: string) => void;
}) {
  const P = labels.progress;
  const chips = (ids: string[]) =>
    ids.length === 0 ? (
      <p className="text-sm text-fg-muted">{labels.none}</p>
    ) : (
      <ul className="flex flex-wrap gap-2">
        {ids.map((id) => {
          const s = graph.byId.get(id);
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                title={s?.name}
                className={`rounded-lg border px-3 py-1.5 text-left text-sm hover:border-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${done.has(id) ? "border-success bg-surface" : "border-line bg-surface-2"}`}
              >
                {done.has(id) && <span className="sr-only">{P.status.done}: </span>}
                <span aria-hidden="true" className={done.has(id) ? "text-success" : "hidden"}>✓ </span>
                <span className="font-mono text-xs text-fg-muted">{id}</span> {s?.shortName ?? ""}
              </button>
            </li>
          );
        })}
      </ul>
    );

  return (
    <Dialog open={!!subject} onClose={onClose} title={subject?.name ?? ""} className="pt-4" variant="sheet">
      {subject && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="rounded bg-surface-2 px-2 py-1 font-mono text-xs font-bold text-fg-muted">{subject.id}</span>
            <Badge tone="info">{labels.categories[subject.cat]}</Badge>
            {subject.ext && <Badge tone="warning">{labels.extension}</Badge>}
            <span className="ml-auto text-sm font-bold">
              {subject.hours} {labels.hours}
              {subject.classesPerWeek ? ` · ${subject.classesPerWeek}/sem` : ""}
            </span>
          </div>

          {/* Meu progresso: status e ação */}
          <section className="mb-6 flex flex-col gap-3 rounded-xl border border-line bg-canvas p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 text-sm">
              <Badge tone={status === "done" ? "success" : status === "available" ? "info" : "warning"}>{P.status[status]}</Badge>
              {isSlot(subject) ? (
                <p className="text-fg-muted">{P.slotHint}</p>
              ) : status === "locked" ? (
                <p><span className="font-bold">{P.missingTitle}</span> {missing}</p>
              ) : null}
            </div>
            {!isSlot(subject) && (
              status === "locked" ? (
                <Button variant="secondary" onClick={() => onMarkWithPrereqs(subject.id)}>{P.markWithPrereqs}</Button>
              ) : (
                <Button variant={status === "done" ? "secondary" : "primary"} onClick={() => onToggle(subject.id)}>
                  {status === "done" ? P.unmark : P.markDone}
                </Button>
              )
            )}
          </section>

          <section className="mb-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">{labels.syllabus}</h3>
            <p className="text-sm leading-relaxed">{subject.syllabus || labels.noSyllabus}</p>
          </section>

          <section className="mb-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">{labels.prerequisites}</h3>
            {chips(subject.pre)}
            {subject.preAny.map((group) => (
              <p key={group.join("|")} className="mt-2 text-sm text-fg-muted">
                ({group.join(" / ")})
              </p>
            ))}
            {subject.minHours ? (
              <p className="mt-2 text-sm text-fg-muted">
                {(subject.minHoursScope === "mandatory" ? P.minHoursMandatory : P.minHours).replace("{hours}", String(subject.minHours))}
              </p>
            ) : null}
            {external.length > 0 && <p className="mt-2 text-sm text-fg-muted">{P.external.replace("{list}", external.join(", "))}</p>}
          </section>

          <section className="mb-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">{labels.dependents}</h3>
            {chips(graph.dependents.get(subject.id) ?? [])}
          </section>

          {subject.equivalents.length > 0 && (
            <section className="mb-6">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">{labels.equivalents}</h3>
              <p className="font-mono text-sm text-fg-muted">{subject.equivalents.join(", ")}</p>
            </section>
          )}

          <div className="mt-6 flex justify-end border-t border-line pt-6">
            <Button variant="secondary" onClick={onClose}>
              {labels.close}
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
