import type { Metadata } from "next";
import { emblemKind } from "@/components/public/lessons/DisciplineEmblem";
import { LessonsExplorer, type ExplorerDiscipline } from "@/components/public/lessons/LessonsExplorer";
import { Locomotive } from "@/components/public/motion/Locomotive";
import { EmptyState } from "@/components/ui/EmptyState";
import { DEFAULT_LOCALE, hasLocale, LOCALE_TAGS, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/i18n/format";
import { publicPageMetadata } from "@/i18n/metadata";
import { groupLessons, readLessons, type Lesson } from "@/lib/content/lessons";

const PATH = "/aulas";

export async function generateMetadata({ params }: PageProps<"/[locale]/aulas">): Promise<Metadata> {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  return publicPageMetadata(l, PATH, getDictionary(l).pages.lessons);
}

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

function lessonDetails(lesson: Lesson, locale: Locale, t: Dictionary["lessons"]): string {
  return [
    lesson.sizeMb !== null ? fill(t.size, { mb: formatNumber(locale, lesson.sizeMb, { maximumFractionDigits: 1 }) }) : null,
    // meio-dia UTC: a data civil do índice não vira o dia anterior no fuso do curso
    lesson.updated ? fill(t.updated, { date: formatDate(locale, new Date(`${lesson.updated}T12:00:00Z`), { dateStyle: "medium" }) }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Aulas (AULAS-001/002): lista as aulas interativas que o prebuild baixa do repositório das aulas para
 * public/aulas/ (scripts/puxar-aulas.mjs). Página estática: o índice é lido no build, e o deploy hook do
 * repositório das aulas reconstrói o site quando uma aula entra ou muda.
 * Topo com o "como funciona" e o trem; abaixo, um cartão com emblema por disciplina (LessonsExplorer),
 * que abre as aulas em ordem. Sem JavaScript, a lista simples vai no <noscript>.
 * As aulas são em português: em EN a página diz isso e marca os títulos originais com lang="pt-BR".
 */
export default async function AulasPage({ params }: PageProps<"/[locale]/aulas">) {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const t = getDictionary(l).lessons;
  const groups = groupLessons(readLessons());
  const lang = l === "pt" ? undefined : LOCALE_TAGS.pt;
  const total = groups.reduce((n, d) => n + d.count, 0);
  const count = (n: number, many: string, one: string) => (n === 1 ? one : fill(many, { count: n }));

  const disciplines: ExplorerDiscipline[] = groups.map((d) => ({
    slug: d.slug,
    name: d.name,
    code: d.code,
    kind: emblemKind(d.code, d.name),
    countLabel: count(d.count, t.lessonCount, t.lessonCountOne),
    blocks: d.blocks.map((b) => ({
      title: b.title,
      lessons: b.lessons.map((x) => ({ number: x.number, title: x.title, href: x.href, details: lessonDetails(x, l, t) })),
    })),
  }));

  const steps = [
    { title: t.step1Title, text: t.step1Text },
    { title: t.step2Title, text: t.step2Text },
    { title: t.step3Title, text: t.step3Text },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-24">
          <div className="hero-in flex flex-col gap-5">
            <p className="eyebrow">
              <span aria-hidden="true" className="rail-mark h-0.5 w-6 rounded-full bg-action" />
              {t.eyebrow}
            </p>
            <h1 className="t-display font-black">{t.title}</h1>
            <p className="t-lead max-w-[56ch] text-fg-muted">{t.description}</p>
            {l !== "pt" && <p className="max-w-[60ch] text-sm text-fg-muted">{t.languageNote}</p>}
            {total > 0 && (
              <p className="flex flex-wrap gap-2">
                <span className="rounded-full bg-action px-3.5 py-1.5 text-sm font-bold text-fg-on-action">{count(groups.length, t.statDisciplines, t.statDisciplinesOne)}</span>
                <span className="rounded-full bg-surface-2 px-3.5 py-1.5 text-sm font-bold text-fg">{count(total, t.lessonCount, t.lessonCountOne)}</span>
              </p>
            )}
          </div>

          <div className="rounded-3xl bg-canvas p-5 sm:p-7">
            <h2 className="text-sm font-bold text-fg">{t.stepsLabel}</h2>
            <ol data-reveal-group className="mt-4 flex flex-col gap-4">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span aria-hidden="true" className="f-display flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-action text-lg font-black text-link">
                    {i + 1}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-bold">{s.title}</span>
                    <span className="text-sm text-fg-muted">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Faixa de trilho com o trem do curso atravessando (decorativa; parado com movimento reduzido). */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12">
          <div className="absolute inset-x-0 bottom-2 h-1.5 bg-[repeating-linear-gradient(90deg,var(--border-strong)_0_10px,transparent_10px_18px)] opacity-40" />
          <div className="lessons-train absolute bottom-2.5 left-0 w-52 sm:w-72">
            <Locomotive running steam={false} cars={2} className="w-full" />
          </div>
        </div>
      </section>

      <section className="section-regular bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6">
          {disciplines.length === 0 ? (
            <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
          ) : (
            <>
              <h2 className="t-section font-black">{t.disciplinesTitle}</h2>
              <LessonsExplorer
                disciplines={disciplines}
                labels={{ open: t.open, close: t.close, lessonLabel: t.lessonLabel, openLesson: t.openLesson }}
                lang={lang}
              />
              <noscript>
                <ul className="flex flex-col gap-2">
                  {disciplines.flatMap((d) =>
                    d.blocks.flatMap((b) =>
                      b.lessons.map((x) => (
                        <li key={x.href}>
                          <a href={x.href} lang={lang} className="font-bold text-link underline">
                            {d.name} · {fill(t.lessonLabel, { n: x.number })} · {x.title}
                          </a>
                        </li>
                      )),
                    ),
                  )}
                </ul>
              </noscript>
            </>
          )}
        </div>
      </section>
    </>
  );
}
