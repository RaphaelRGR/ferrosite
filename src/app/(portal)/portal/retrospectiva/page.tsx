import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HighlightForm, HighlightStatusButton, RemoveHighlight } from "@/components/portal/highlights/HighlightForm";
import { Badge } from "@/components/ui/Badge";
import { getDictionary } from "@/i18n/dictionaries";
import { institutionalDate } from "@/i18n/format";
import { isOverseer } from "@/lib/portal/authz";
import { requireActiveProfile } from "@/lib/portal/context";
import { hasPendingMarker, highlightDateLabel, HIGHLIGHT_MAX_YEAR, HIGHLIGHT_MIN_YEAR } from "@/lib/portal/highlights";
import { listSiteImageCandidates } from "@/lib/portal/queries/content";
import { listHighlights, listHighlightYears } from "@/lib/portal/queries/highlights";

export const metadata: Metadata = { title: "Retrospectiva: marcos do ano" };

const TAB = "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

/**
 * Marcos do ano da Retrospectiva (RETRO-002): uma aba por ano (o atual sempre aparece), cadastro,
 * edição (`?editar=<id>`), publicar/voltar a rascunho e remover. Só administração/coordenação.
 */
export default async function PortalHighlightsPage({ searchParams }: PageProps<"/portal/retrospectiva">) {
  const dict = getDictionary("pt").portal;
  const { profile } = await requireActiveProfile();
  if (!isOverseer(profile.global_role)) notFound();
  const c = dict.highlights;
  const current = Number(institutionalDate(new Date()).slice(0, 4));
  const sp = await searchParams;
  const asked = Number(sp.ano);
  const year = Number.isInteger(asked) && asked >= HIGHLIGHT_MIN_YEAR && asked <= HIGHLIGHT_MAX_YEAR ? asked : current;
  const editId = typeof sp.editar === "string" ? sp.editar : "";
  const [items, savedYears, photos] = await Promise.all([listHighlights(year), listHighlightYears(), listSiteImageCandidates()]);
  const years = [...new Set([current, year, ...savedYears])].sort((a, b) => b - a);
  const tabHref = (y: number) => (y === current ? "/portal/retrospectiva" : `/portal/retrospectiva?ano=${y}`);
  const published = items.filter((i) => i.status === "published").length;
  const photoLabel = new Map(photos.map((p) => [p.id, p.label]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">{c.title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-fg-muted">{c.intro}</p>
      </div>

      <nav aria-label={c.year} className="flex flex-wrap items-center gap-2">
        {years.map((y) => (
          <Link key={y} href={tabHref(y)} aria-current={y === year ? "page" : undefined} className={`${TAB} ${y === year ? "border-action bg-action text-fg-on-action" : "border-line-strong bg-surface hover:bg-surface-2"}`}>
            {y}
          </Link>
        ))}
        <form action="/portal/retrospectiva" className="ml-2 flex items-center gap-2 text-sm text-fg-muted">
          <label htmlFor="outro-ano">{c.otherYear}</label>
          <input id="outro-ano" name="ano" type="number" min={HIGHLIGHT_MIN_YEAR} max={HIGHLIGHT_MAX_YEAR} placeholder={String(current + 1)} className="min-h-11 w-24 rounded-lg border border-line-strong bg-surface px-3 text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" />
          <button type="submit" className={`${TAB} border-line-strong bg-surface hover:bg-surface-2`}>
            {c.go}
          </button>
        </form>
      </nav>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-fg-muted">{c.count.replace("{published}", String(published)).replace("{drafts}", String(items.length - published))}</span>
        <a href={`/pt/curso/retrospectiva/${year}`} target="_blank" rel="noopener" className="rounded text-sm font-bold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          {c.viewOnSite} ↗
        </a>
      </div>

      <details className="rounded-xl border border-line bg-surface p-5" open={items.length === 0}>
        <summary className="cursor-pointer text-lg font-bold">{c.add}</summary>
        <div className="mt-4">
          <HighlightForm dict={dict} year={year} photos={photos} />
        </div>
      </details>

      {items.length === 0 ? (
        <p className="text-sm text-fg-muted">{c.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((h) => (
            <li key={h.id} className="rounded-xl border border-line bg-surface p-4" data-highlight={h.title}>
              {editId === h.id ? (
                <>
                  <h2 className="mb-4 font-bold">{c.editTitle}</h2>
                  <HighlightForm dict={dict} year={year} item={h} photos={photos} cancelHref={tabHref(year)} />
                </>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={h.status === "published" ? "success" : "neutral"}>{h.status === "published" ? c.published : c.draft}</Badge>
                      <span className="text-sm font-bold text-fg-muted">
                        {c.kinds[h.kind]}
                        {h.happened_on ? ` · ${highlightDateLabel("pt", h.happened_on)}` : ""} · {c.position} {h.position}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-bold leading-snug">{h.title}</h2>
                    {h.summary && <p className="mt-1 text-sm">{h.summary}</p>}
                    {hasPendingMarker(h.title, h.summary) && (
                      <p className="mt-2">
                        <Badge tone="warning">{c.pendingWarning}</Badge>
                      </p>
                    )}
                    {h.cover_file_id && <p className="mt-2 text-xs text-fg-muted">{c.cover}: {photoLabel.get(h.cover_file_id) ?? h.cover_file_id}</p>}
                    {h.source_note && <p className="mt-1 text-xs text-fg-muted">{c.sourceNote}: {h.source_note}</p>}
                    {!h.title_en && <p className="mt-1 text-xs text-fg-muted">{c.titleEnHelp}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <HighlightStatusButton dict={dict} id={h.id} published={h.status === "published"} />
                    <Link href={`${tabHref(year)}${year === current ? "?" : "&"}editar=${h.id}`} className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-4 text-sm font-bold hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                      {dict.common.edit}
                    </Link>
                    <RemoveHighlight dict={dict} id={h.id} />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
