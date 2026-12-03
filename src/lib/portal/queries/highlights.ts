import { createClient } from "@/lib/supabase/server";
import { compareHighlights, type HighlightKind } from "@/lib/portal/highlights";

/** Marcos do ano no Portal (RETRO-002): a RLS entrega só a administração/coordenação. */
export interface HighlightRow {
  id: string;
  year: number;
  happened_on: string | null;
  title: string;
  title_en: string;
  summary: string;
  summary_en: string;
  kind: HighlightKind;
  cover_file_id: string | null;
  url: string;
  status: "draft" | "published";
  position: number;
  source_note: string;
  version: number;
  updated_at: string;
}

export async function listHighlights(year: number): Promise<HighlightRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("year_highlight")
    .select("id, year, happened_on, title, title_en, summary, summary_en, kind, cover_file_id, url, status, position, source_note, version, updated_at")
    .eq("year", year);
  return ((data ?? []) as HighlightRow[]).sort(compareHighlights);
}

/** Anos com marcos cadastrados (para as abas). */
export async function listHighlightYears(): Promise<number[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("year_highlight").select("year").order("year", { ascending: false }).limit(2000);
  return [...new Set((data ?? []).map((r) => r.year as number))];
}
