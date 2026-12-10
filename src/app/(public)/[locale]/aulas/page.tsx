import type { Metadata } from "next";
import { SectionHeading } from "@/components/public/SectionHeading";
import { EmptyState } from "@/components/ui/EmptyState";
import { DEFAULT_LOCALE, hasLocale, LOCALE_TAGS } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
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

/**
 * Aulas (AULAS-001): lista as aulas interativas que o prebuild baixa do repositório das aulas
 * para public/aulas/ (scripts/puxar-aulas.mjs). Página estática: o índice é lido no build, e o
 * deploy hook do repositório das aulas reconstrói o site quando uma aula entra ou muda.
 * Cada cartão abre o HTML da aula na mesma aba (a aula tem o próprio botão de tela cheia).
 * As aulas são em português: em EN a página diz isso e mantém os títulos originais com lang="pt-BR".
 */
export default async function AulasPage({ params }: PageProps<"/[locale]/aulas">) {
  const { locale } = await params;
  const l = hasLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(l);
  const t = dict.lessons;
  const disciplines = groupLessons(readLessons());
  const lang = l === "pt" ? undefined : LOCALE_TAGS.pt;

  return (
    <>
      <section className="section-compact bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6">
          <SectionHeading as="h1" title={t.title} description={t.description} />
          {l !== "pt" && <p className="max-w-[65ch] text-sm text-fg-muted">{t.languageNote}</p>}
          {disciplines.length > 1 && (
            <nav aria-label={t.disciplinesLabel} className="flex flex-wrap gap-2">
              {disciplines.map((d) => (
                <a
                  key={d.slug}
                  href={`#${d.slug}`}
                  lang={lang}
                  className="inline-flex min-h-9 items-center rounded-full border border-line-strong bg-surface px-3 text-xs font-bold text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {d.name}
                </a>
              ))}
            </nav>
          )}
        </div>
      </section>

      <section className="section-regular bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 sm:px-6">
          {disciplines.length === 0 ? (
            <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
          ) : (
            <>
              <p className="max-w-[70ch] text-sm text-fg-muted">{t.hint}</p>
              {disciplines.map((d) => (
                <section key={d.slug} id={d.slug} aria-labelledby={`${d.slug}-titulo`} className="flex scroll-mt-24 flex-col gap-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line pb-4">
                    <h2 id={`${d.slug}-titulo`} lang={lang} className="t-section font-black">
                      {d.name}
                    </h2>
                    <p className="meta text-fg-muted">{d.count === 1 ? t.lessonCountOne : fill(t.lessonCount, { count: d.count })}</p>
                  </div>
                  {d.blocks.map((b) => (
                    <div key={b.title} className="flex flex-col gap-4">
                      <h3 lang={lang} className="t-subsection f-display font-black">
                        {b.title}
                      </h3>
                      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {b.lessons.map((lesson) => (
                          <LessonCard key={lesson.href} lesson={lesson} locale={l} t={t} lang={lang} />
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              ))}
            </>
          )}
        </div>
      </section>
    </>
  );
}

function LessonCard({
  lesson,
  locale,
  t,
  lang,
}: {
  lesson: Lesson;
  locale: "pt" | "en";
  t: ReturnType<typeof getDictionary>["lessons"];
  lang: string | undefined;
}) {
  const details = [
    lesson.sizeMb !== null ? fill(t.size, { mb: formatNumber(locale, lesson.sizeMb, { maximumFractionDigits: 1 }) }) : null,
    // meio-dia UTC: a data civil do índice não vira o dia anterior no fuso do curso
    lesson.updated ? fill(t.updated, { date: formatDate(locale, new Date(`${lesson.updated}T12:00:00Z`), { dateStyle: "medium" }) }) : null,
  ].filter(Boolean);
  return (
    <li className="card-lift relative flex gap-4 rounded-2xl border border-line bg-surface p-5">
      <span aria-hidden="true" className="f-display flex size-14 shrink-0 items-center justify-center rounded-xl bg-action text-2xl font-black text-fg-on-action">
        {lesson.number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h4 className="font-bold leading-snug">
          {/* <a> e não <Link>: a aula é um arquivo estático, não uma rota do Next */}
          <a href={lesson.href} className="rounded after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            <span className="meta block text-link">
              {fill(t.lessonLabel, { n: lesson.number })}
              <span className="sr-only"> · </span>
            </span>
            <span lang={lang}>{lesson.title}</span>
          </a>
        </h4>
        {details.length > 0 && <p className="text-sm text-fg-muted">{details.join(" · ")}</p>}
      </div>
    </li>
  );
}
