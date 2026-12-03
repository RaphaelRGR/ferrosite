import { SectionHeading } from "@/components/public/SectionHeading";
import { localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { institutionalToday } from "@/lib/calendar/rail";
import { retroSummaries } from "@/lib/content/retrospective";
import { retroPaths } from "./paths";
import { RetroYearCards } from "./RetroView";

/** Seção "Retrospectivas" na página do Curso (RETRO-002): um cartão por ano; some se não há nenhum ano. */
export async function CourseRetrospectives({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const summaries = await retroSummaries(locale, Number(institutionalToday().slice(0, 4)));
  if (summaries.length === 0) return null;
  const t = dict.retrospective;
  return (
    <section id="retrospectivas" aria-labelledby="retrospectivas-titulo" className="bg-surface section-regular">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div id="retrospectivas-titulo">
          <SectionHeading title={t.courseTitle} description={t.courseLead} link={summaries.length > 1 ? { href: localizePath(locale, retroPaths.hub), label: t.hubTitle } : undefined} />
        </div>
        <div className="mt-10">
          <RetroYearCards summaries={summaries.slice(0, 3)} locale={locale} dict={dict} headingLevel="h3" />
        </div>
      </div>
    </section>
  );
}
