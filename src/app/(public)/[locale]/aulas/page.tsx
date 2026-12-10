import type { Metadata } from "next";
import { HeroTrain } from "@/components/public/lessons/HeroTrain";
import { LessonsExplorer, type ExplorerDiscipline, type ExplorerGroup } from "@/components/public/lessons/LessonsExplorer";
import { findCatalogEntry, resolveCatalog, type CatalogPlacement, type ResolvedCatalogEntry } from "@/content/lesson-catalog";
import { DEFAULT_LOCALE, hasLocale, LOCALE_TAGS, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/i18n/format";
import { publicPageMetadata } from "@/i18n/metadata";
import { groupLessons, readLessons, type Lesson, type LessonDiscipline } from "@/lib/content/lessons";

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

/** "5ª fase" quando a fase é a mesma nas grades; senão "6ª fase (2025) · 7ª fase (2016)". */
function placementLabel(placements: CatalogPlacement[], t: Dictionary["lessons"]): string {
  const phases = new Set(placements.map((p) => p.phase));
  if (phases.size === 1 && placements.some((p) => p.year === 2025)) return fill(t.phase, { n: placements[0].phase });
  return placements.map((p) => fill(t.phaseByGrade, { phase: fill(t.phase, { n: p.phase }), year: p.year })).join(" · ");
}

/**
 * Aulas (AULAS-001/002/003): lista as aulas interativas que o prebuild baixa do repositório das aulas para
 * public/aulas/ (scripts/puxar-aulas.mjs). Página estática: o índice é lido no build, e o deploy hook do
 * repositório das aulas reconstrói o site quando uma aula entra ou muda.
 * Topo com o "como funciona" e o trem (HeroTrain); abaixo, o catálogo (content/lesson-catalog.ts) em dois
 * grupos, ciclo básico e disciplinas do curso, um cartão com emblema por disciplina (LessonsExplorer).
 * Disciplina com aula abre as aulas em ordem; as demais aparecem como "Aulas em breve".
 * Sem JavaScript, a lista simples vai no <noscript>.
 * As aulas são em português: em EN a página diz isso e marca os títulos originais com lang="pt-BR".
 */
export default async function AulasPage({ params }: PageProps<"/[locale]/aulas">) {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const t = getDictionary(l).lessons;
  const withLessons = groupLessons(readLessons());
  const lang = l === "pt" ? undefined : LOCALE_TAGS.pt;
  const total = withLessons.reduce((n, d) => n + d.count, 0);
  const count = (n: number, many: string, one: string) => (n === 1 ? one : fill(many, { count: n }));

  const catalog = resolveCatalog();
  const byEntry = new Map<string, LessonDiscipline>();
  const extra: LessonDiscipline[] = [];
  for (const d of withLessons) {
    const entry = findCatalogEntry(catalog, d);
    if (entry && !byEntry.has(entry.key)) byEntry.set(entry.key, d);
    else extra.push(d);
  }

  const toCard = (d: LessonDiscipline | undefined, entry?: ResolvedCatalogEntry): ExplorerDiscipline => {
    const code = entry?.placements[0]?.code ?? d?.code ?? "";
    return {
      slug: entry?.key ?? d?.slug ?? "",
      name: entry?.name ?? d?.name ?? "",
      code: d?.code || code,
      kind: entry?.emblem ?? "generico",
      meta: [code, entry ? placementLabel(entry.placements, t) : null].filter(Boolean).join(" · "),
      countLabel: d ? count(d.count, t.lessonCount, t.lessonCountOne) : t.soon,
      available: Boolean(d),
      blocks: (d?.blocks ?? []).map((b) => ({
        title: b.title,
        lessons: b.lessons.map((x) => ({ number: x.number, title: x.title, href: x.href, details: lessonDetails(x, l, t) })),
      })),
    };
  };
  // com aula primeiro; depois a ordem do catálogo (a ordem do curso)
  const firstAvailable = (cards: ExplorerDiscipline[]) => [...cards.filter((c) => c.available), ...cards.filter((c) => !c.available)];
  const cardsOf = (group: "basico" | "curso") => catalog.filter((e) => e.group === group).map((e) => toCard(byEntry.get(e.key), e));
  const groups: ExplorerGroup[] = [
    { id: "basico", title: t.groupBasicTitle, description: t.groupBasicDescription, disciplines: firstAvailable(cardsOf("basico")) },
    {
      id: "curso",
      title: t.groupCourseTitle,
      description: t.groupCourseDescription,
      disciplines: firstAvailable([...cardsOf("curso"), ...extra.map((d) => toCard(d))]),
    },
  ];
  const available = groups.flatMap((g) => g.disciplines.filter((d) => d.available));

  const steps = [
    { title: t.step1Title, text: t.step1Text },
    { title: t.step2Title, text: t.step2Text },
    { title: t.step3Title, text: t.step3Text },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-36 sm:px-6 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-40">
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
                <span className="rounded-full bg-action px-3.5 py-1.5 text-sm font-bold text-fg-on-action">{count(withLessons.length, t.statDisciplines, t.statDisciplinesOne)}</span>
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

        {/* Trem de carga indo e voltando sobre a via (decorativo; parado com movimento reduzido). */}
        <HeroTrain />
      </section>

      <section className="section-regular bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6">
          <LessonsExplorer
            groups={groups}
            labels={{ open: t.open, close: t.close, soon: t.soon, lessonLabel: t.lessonLabel, openLesson: t.openLesson }}
            lang={lang}
          />
          {total === 0 && <p className="text-fg-muted">{t.emptyDescription}</p>}
          <noscript>
            <ul className="flex flex-col gap-2">
              {available.flatMap((d) =>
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
        </div>
      </section>
    </>
  );
}
