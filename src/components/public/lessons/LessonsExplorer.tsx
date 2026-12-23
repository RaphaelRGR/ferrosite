"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { DisciplineEmblem, EMBLEM_TONE, type EmblemKind } from "./DisciplineEmblem";

/** Dados já prontos para exibir (montados no servidor a partir do catálogo e do aulas.json). */
export interface ExplorerLesson {
  number: number;
  title: string;
  href: string;
  details: string;
}
export interface ExplorerDiscipline {
  slug: string;
  name: string;
  /** Sigla para o emblema genérico. */
  code: string;
  kind: EmblemKind;
  /** "EMB5535 · 5ª fase". */
  meta: string;
  /** "2 aulas" ou "Aulas em breve". */
  countLabel: string;
  available: boolean;
  blocks: Array<{ title: string; lessons: ExplorerLesson[] }>;
}
export interface ExplorerGroup {
  id: string;
  title: string;
  description: string;
  disciplines: ExplorerDiscipline[];
}
export interface ExplorerLabels {
  open: string;
  close: string;
  soon: string;
  lessonLabel: string;
  openLesson: string;
}

/** Colunas sem cartão sobrando na última linha: 5 cartões numa linha só; o resto em 3 ou 4. */
const COLUMNS = (n: number) =>
  n === 5 ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" : n % 4 === 0 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

/**
 * Disciplinas da página Aulas (AULAS-002/003), em grupos (ciclo básico no topo, disciplinas do curso
 * abaixo). Cada cartão tem o emblema que se monta ao passar o mouse. Cartão com aula abre, logo abaixo da
 * linha dele, o painel com os blocos e as aulas em ordem, como estações de uma linha; cartão sem aula
 * mostra "Aulas em breve". A grade usa `grid-flow-row-dense`: o painel ocupa a linha inteira e os
 * cartões seguintes completam a linha de cima. `#vp` no endereço abre a disciplina direto.
 */
export function LessonsExplorer({ groups, labels, lang }: { groups: ExplorerGroup[]; labels: ExplorerLabels; lang?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [played, setPlayed] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    const fromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if (groups.some((g) => g.disciplines.some((d) => d.available && d.slug === slug))) setOpen(slug);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [groups]);

  // Painel aberto fora da tela (celular, cartão no fim da grade): rola só o necessário.
  useEffect(() => {
    if (!open || !panelRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panelRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }, [open]);

  const clearHash = () => window.history.replaceState(null, "", window.location.pathname + window.location.search);

  const toggle = (slug: string) => {
    const next = open === slug ? null : slug;
    setOpen(next);
    // no toque não há hover: a montagem do emblema toca ao abrir
    setPlayed(next);
    if (next) window.history.replaceState(null, "", `#${next}`);
    else clearHash();
  };

  const close = (slug: string) => {
    setOpen(null);
    clearHash();
    buttons.current.get(slug)?.focus();
  };

  return (
    <div className="flex flex-col gap-16">
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id={`grupo-${g.id}`} className="t-section font-black">
              {g.title}
            </h2>
            <p className="max-w-[65ch] text-fg-muted">{g.description}</p>
          </div>
          <ul className={`grid grid-flow-row-dense gap-5 ${COLUMNS(g.disciplines.length)}`}>
            {g.disciplines.map((d) => {
              const isOpen = open === d.slug;
              const panelId = `aulas-${d.slug}`;
              return (
                <Fragment key={d.slug}>
                  <li
                    id={d.slug}
                    data-open={isOpen}
                    data-available={d.available}
                    className={`discipline-card group relative flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-line bg-surface ${played === d.slug ? "em-play" : ""}`}
                    onAnimationEnd={(e) => {
                      if (e.animationName === "em-pop") setPlayed(null);
                    }}
                  >
                    <div data-tone={EMBLEM_TONE[d.kind]} className="em-tile relative flex aspect-[16/11] items-center justify-center">
                      <DisciplineEmblem kind={d.kind} code={d.code} className="w-[52%] max-w-36 drop-shadow-sm" />
                      {d.available && (
                        <span className="absolute top-3 right-3 rounded-full bg-action px-2.5 py-1 text-xs font-bold text-fg-on-action shadow-sm">{d.countLabel}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <p className="meta">{d.meta}</p>
                      <h3 lang={lang} className="text-lg leading-snug font-black">
                        {d.available ? (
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
                        ) : (
                          d.name
                        )}
                      </h3>
                      {d.available ? (
                        <span aria-hidden="true" className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold text-link">
                          {isOpen ? labels.close : labels.open}
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="chev size-4">
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </span>
                      ) : (
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-fg-muted">
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                          {labels.soon}
                        </span>
                      )}
                    </div>
                  </li>

                  {d.available && (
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
                              <div data-tone={EMBLEM_TONE[d.kind]} className="em-tile hidden size-16 shrink-0 items-center justify-center rounded-2xl sm:flex">
                                <DisciplineEmblem kind={d.kind} code={d.code} className="w-12" />
                              </div>
                              <div>
                                <p className="meta">
                                  {d.meta} · {d.countLabel}
                                </p>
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

                          <div className={`mt-6 grid gap-8 ${d.blocks.length > 1 ? "lg:grid-cols-2" : ""} ${d.blocks.length % 3 === 0 ? "xl:grid-cols-3" : ""}`}>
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
                                        className="lesson-link relative flex items-center gap-4 rounded-2xl p-1 pr-3 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
                  )}
                </Fragment>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
