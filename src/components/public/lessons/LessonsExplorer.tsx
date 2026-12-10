"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { DisciplineEmblem, type EmblemKind } from "./DisciplineEmblem";

/** Dados já prontos para exibir (montados no servidor a partir do aulas.json). */
export interface ExplorerLesson {
  number: number;
  title: string;
  href: string;
  details: string;
}
export interface ExplorerDiscipline {
  slug: string;
  name: string;
  code: string;
  kind: EmblemKind;
  countLabel: string;
  blocks: Array<{ title: string; lessons: ExplorerLesson[] }>;
}
export interface ExplorerLabels {
  open: string;
  close: string;
  lessonLabel: string;
  openLesson: string;
}

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

/**
 * Disciplinas da página Aulas (AULAS-002): um cartão com emblema por disciplina; o clique abre, logo
 * abaixo da linha do cartão, o painel com os blocos e as aulas em ordem, como estações de uma linha.
 * A grade usa `grid-flow-row-dense`: o painel ocupa a linha inteira e os cartões seguintes completam a
 * linha de cima, então o painel fica sempre embaixo do cartão clicado, em qualquer largura.
 * `#vp` no endereço abre a disciplina direto. `lang` marca títulos em PT na página EN.
 */
export function LessonsExplorer({ disciplines, labels, lang }: { disciplines: ExplorerDiscipline[]; labels: ExplorerLabels; lang?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [played, setPlayed] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    const fromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if (disciplines.some((d) => d.slug === slug)) setOpen(slug);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [disciplines]);

  // Painel aberto fora da tela (celular, cartão no fim da grade): rola só o necessário.
  useEffect(() => {
    if (!open || !panelRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panelRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }, [open]);

  const toggle = (slug: string) => {
    const next = open === slug ? null : slug;
    setOpen(next);
    // no toque não há hover: a montagem do emblema toca ao abrir
    setPlayed(next);
    window.history.replaceState(null, "", next ? `#${next}` : window.location.pathname + window.location.search);
  };

  const close = (slug: string) => {
    setOpen(null);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    buttons.current.get(slug)?.focus();
  };

  return (
    <ul className="grid grid-flow-row-dense gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {disciplines.map((d) => {
        const isOpen = open === d.slug;
        const panelId = `aulas-${d.slug}`;
        return (
          <Fragment key={d.slug}>
            <li
              id={d.slug}
              data-open={isOpen}
              className={`discipline-card group relative flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-line bg-surface ${played === d.slug ? "em-play" : ""}`}
              onAnimationEnd={(e) => {
                if (e.animationName === "em-pop") setPlayed(null);
              }}
            >
              <div data-kind={d.kind} className="em-tile flex aspect-[16/10] items-center justify-center">
                <DisciplineEmblem kind={d.kind} code={d.code} className="w-[42%] max-w-40 drop-shadow-sm" />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  {d.code && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-black tracking-wide text-fg">{d.code}</span>}
                  <span className="meta">{d.countLabel}</span>
                </div>
                <h3 lang={lang} className="t-subsection f-display font-black">
                  <button
                    ref={(el) => {
                      if (el) buttons.current.set(d.slug, el);
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(d.slug)}
                    className="rounded text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {d.name}
                  </button>
                </h3>
                <ul lang={lang} className="flex flex-col gap-1 text-sm text-fg-muted">
                  {d.blocks.map((b) => (
                    <li key={b.title} className="line-clamp-1">
                      {b.title}
                    </li>
                  ))}
                </ul>
                <span aria-hidden="true" className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-bold text-link">
                  {isOpen ? labels.close : labels.open}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="chev size-4">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </div>
            </li>

            <li className="col-span-full" hidden={!isOpen}>
              {isOpen && (
                <section
                  ref={panelRef}
                  id={panelId}
                  aria-label={d.name}
                  className="lesson-panel scroll-mt-24 rounded-3xl border border-line bg-surface p-5 sm:p-8"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") close(d.slug);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div data-kind={d.kind} className="em-tile hidden size-16 shrink-0 items-center justify-center rounded-2xl sm:flex">
                        <DisciplineEmblem kind={d.kind} code={d.code} className="w-11" />
                      </div>
                      <div>
                        <p className="meta">{d.countLabel}</p>
                        <p lang={lang} className="t-subsection f-display font-black">
                          {d.name}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => close(d.slug)}
                      aria-label={labels.close}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
                        <path d="m6 6 12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>

                  <div className={`mt-6 grid gap-8 ${d.blocks.length > 1 ? "lg:grid-cols-2" : ""}`}>
                    {d.blocks.map((b, bi) => (
                      <div key={b.title} className="flex flex-col gap-3">
                        <h4 lang={lang} className="font-black">
                          {b.title}
                        </h4>
                        <ol className="lesson-line flex flex-col gap-3">
                          {b.lessons.map((l, li) => (
                            <li key={l.href} className="lesson-stop" style={{ "--n": bi * 4 + li } as CSSProperties}>
                              <a
                                href={l.href}
                                className="lesson-link group/stop relative flex items-center gap-4 rounded-2xl p-1 pr-3 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                              >
                                <span
                                  aria-hidden="true"
                                  className="f-display relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-action text-lg font-black text-fg-on-action ring-4 ring-surface"
                                >
                                  {l.number}
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col">
                                  <span className="meta text-link">
                                    {fill(labels.lessonLabel, { n: l.number })}
                                    <span className="sr-only"> · </span>
                                  </span>
                                  <span lang={lang} className="font-bold leading-snug text-fg">
                                    {l.title}
                                  </span>
                                  {l.details && <span className="text-xs text-fg-muted">{l.details}</span>}
                                </span>
                                <span aria-hidden="true" className="go hidden shrink-0 items-center gap-1 text-sm font-bold text-link sm:inline-flex">
                                  {labels.openLesson} <span>→</span>
                                </span>
                              </a>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}
