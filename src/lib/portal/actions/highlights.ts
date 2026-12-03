"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "@/lib/auth/session";
import { LOCALES, localizePath } from "@/i18n/config";
import { dbError, fail, type ActionState } from "@/lib/portal/action-state";
import { isOverseer } from "@/lib/portal/authz";
import { dateFitsYear, hasPendingMarker, HIGHLIGHT_KINDS, HIGHLIGHT_MAX_YEAR, HIGHLIGHT_MIN_YEAR, type HighlightKind } from "@/lib/portal/highlights";
import { createClient } from "@/lib/supabase/server";

/**
 * Marcos do ano (RETRO-002): cadastrar, editar, publicar e remover. O acesso é decidido pela RLS
 * (só administração/coordenação); aqui validamos cedo e invalidamos a Retrospectiva do site.
 */
async function overseer(): Promise<{ userId: string } | ActionState> {
  const s = await getCurrentSession();
  if (!s?.profile || s.profile.status !== "active") return { error: "unauthenticated" };
  if (!isOverseer(s.profile.global_role)) return { error: "forbidden" };
  return { userId: s.user.id };
}
const isState = (x: unknown): x is ActionState => typeof x === "object" && x !== null && "error" in x;
const str = (fd: FormData, key: string, max = 600) => String(fd.get(key) ?? "").trim().slice(0, max);
const UUID = /^[0-9a-f-]{36}$/;

function revalidate(year?: number) {
  revalidatePath("/portal/retrospectiva");
  for (const l of LOCALES) {
    revalidatePath(localizePath(l, "/curso"));
    revalidatePath(localizePath(l, "/curso/retrospectiva"));
    if (year) {
      revalidatePath(localizePath(l, `/curso/retrospectiva/${year}`));
      revalidatePath(localizePath(l, `/curso/retrospectiva/${year}/apresentacao`));
    }
  }
}

function readFields(fd: FormData): { fields: Record<string, unknown>; year: number } | ActionState {
  const year = Number(fd.get("year"));
  if (!Number.isInteger(year) || year < HIGHLIGHT_MIN_YEAR || year > HIGHLIGHT_MAX_YEAR) return { error: "invalid", field: "year" };
  const title = str(fd, "title", 160);
  if (title.length < 3) return { error: "invalid", field: "title" };
  const date = str(fd, "happened_on", 10);
  if (date && !dateFitsYear(date, year)) return { error: "invalid", field: "happened_on" };
  const kind = str(fd, "kind") as HighlightKind;
  if (!HIGHLIGHT_KINDS.includes(kind)) return { error: "invalid", field: "kind" };
  const url = str(fd, "url", 500);
  if (url && !/^https?:\/\/\S+$/.test(url)) return { error: "invalid", field: "url" };
  const cover = str(fd, "cover_file_id", 36);
  if (cover && !UUID.test(cover)) return { error: "invalid", field: "cover_file_id" };
  const position = Number(fd.get("position") || 100);
  if (!Number.isInteger(position) || position < 0 || position > 1000) return { error: "invalid", field: "position" };
  return {
    year,
    fields: {
      year,
      happened_on: date || null,
      title,
      title_en: str(fd, "title_en", 160),
      summary: str(fd, "summary", 600),
      summary_en: str(fd, "summary_en", 600),
      kind,
      url,
      cover_file_id: cover || null,
      position,
      source_note: str(fd, "source_note", 500),
    },
  };
}

export async function createHighlight(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const who = await overseer();
  if (isState(who)) return fail(fd, who);
  const parsed = readFields(fd);
  if (isState(parsed)) return fail(fd, parsed);
  const supabase = await createClient();
  const { data, error } = await supabase.from("year_highlight").insert({ ...parsed.fields, created_by: who.userId, updated_by: who.userId } as never).select("id").single();
  if (error) return fail(fd, { error: dbError(error) });
  revalidate(parsed.year);
  return { ok: true, id: data.id };
}

export async function updateHighlight(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id", 36);
  const version = Number(fd.get("version"));
  if (!UUID.test(id) || !Number.isInteger(version)) return fail(fd, { error: "invalid" });
  const who = await overseer();
  if (isState(who)) return fail(fd, who);
  const parsed = readFields(fd);
  if (isState(parsed)) return fail(fd, parsed);
  const supabase = await createClient();
  const { data, error } = await supabase.from("year_highlight").update({ ...parsed.fields, updated_by: who.userId } as never).eq("id", id).eq("version", version).select("id");
  if (error) return fail(fd, { error: dbError(error) });
  if (!data?.length) return fail(fd, { error: "conflict" });
  revalidate(parsed.year);
  return { ok: true };
}

/** Publica ou volta a rascunho (o banco audita a mudança). */
export async function setHighlightStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id", 36);
  const status = str(fd, "status", 10);
  if (!UUID.test(id) || (status !== "draft" && status !== "published")) return { error: "invalid" };
  const who = await overseer();
  if (isState(who)) return who;
  const supabase = await createClient();
  if (status === "published") {
    // lacuna marcada não vai ao site: completar o texto antes
    const { data: row } = await supabase.from("year_highlight").select("title, summary, title_en, summary_en").eq("id", id).maybeSingle();
    if (row && hasPendingMarker(row.title, row.summary, row.title_en, row.summary_en)) return { error: "db:complete o [CONTEÚDO PENDENTE] antes de publicar" };
  }
  const { data, error } = await supabase.from("year_highlight").update({ status, updated_by: who.userId } as never).eq("id", id).select("year");
  if (error) return { error: dbError(error) };
  if (!data?.length) return { error: "not_found" };
  revalidate(data[0].year as number);
  return { ok: true };
}

export async function deleteHighlight(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id", 36);
  if (!UUID.test(id)) return { error: "invalid" };
  const who = await overseer();
  if (isState(who)) return who;
  const supabase = await createClient();
  const { data, error } = await supabase.from("year_highlight").delete().eq("id", id).select("year");
  if (error) return { error: dbError(error) };
  if (!data?.length) return { error: "not_found" };
  revalidate(data[0].year as number);
  return { ok: true };
}
