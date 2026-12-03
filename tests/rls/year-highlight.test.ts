import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startHarness, type Harness } from "./harness";

/**
 * RETRO-002: marcos do ano da Retrospectiva. Só administração/coordenação leem e escrevem; o público vê
 * só os publicados, sem nota de fonte nem autoria; a foto só sai se o arquivo puder ser público.
 */
let h: Harness;
const ids: Record<string, string> = {};
let fileId = "";
let privateFileId = "";
const rows = async (userId: string | null, sql: string, params: unknown[] = []) => h.as(userId, async (c) => (await c.query(sql, params)).rows);
const fails = async (userId: string | null, sql: string, params: unknown[] = []) => {
  try {
    await h.as(userId, (c) => c.query(sql, params));
    return null;
  } catch (e) {
    return (e as Error).message;
  }
};
const insert = (who: string, title: string, extra: { cover?: string | null; date?: string | null; year?: number } = {}) =>
  rows(
    who,
    "insert into public.year_highlight (year, happened_on, title, summary, kind, cover_file_id, source_note, created_by, updated_by) values ($1, $2, $3, 'Resumo', 'conquista', $4, 'Drive: cronograma', $5, $5) returning id, status",
    [extra.year ?? 2026, extra.date ?? null, title, extra.cover ?? null, who],
  );

beforeAll(async () => {
  h = await startHarness();
  for (const [key, role] of [["admin", "admin"], ["coord", "coordination"], ["member", "member"]] as const) {
    ids[key] = await h.createUser(`${key}@test.invalid`, key);
    await h.admin.query("update public.profile set global_role = $2, status = 'active' where id = $1", [ids[key], role]);
  }
  const file = (ext: string, classification: string, consent: string) =>
    h.admin.query(
      "insert into public.file_asset (external_id, name, mime_type, size_bytes, content_hash, status, classification, consent, owner_id, created_by, updated_by) values ($1, 'marco.jpg', 'image/jpeg', 100, 'h', 'verified', $2, $3, $4, $4, $4) returning id",
      [ext, classification, consent, ids.coord],
    );
  fileId = (await file("drive-marco-1234567890", "public", "granted")).rows[0].id;
  privateFileId = (await file("drive-marco-0987654321", "internal", "granted")).rows[0].id;
}, 120_000);

afterAll(async () => {
  await h?.stop();
});

describe("marcos do ano", () => {
  it("coordenação e administração cadastram; nasce rascunho; a data precisa ser do próprio ano", async () => {
    const [a] = await insert(ids.coord, "Selecionados no Fundo Catarina", { cover: fileId, date: "2026-11-10" });
    expect(a.status).toBe("draft");
    await insert(ids.admin, "Viagens da coordenação", { cover: privateFileId });
    expect(await fails(ids.admin, "insert into public.year_highlight (year, happened_on, title, created_by, updated_by) values (2026, '2025-12-31', 'Fora do ano', $1, $1)", [ids.admin])).toMatch(/year_highlight_date_in_year/);
    // não dá para registrar em nome de outra pessoa
    expect(await fails(ids.coord, "insert into public.year_highlight (year, title, created_by, updated_by) values (2026, 'Outro autor', $1, $1)", [ids.admin])).toMatch(/row-level security/);
  });

  it("membro não vê nem escreve; anônimo não lê a tabela", async () => {
    expect(await rows(ids.member, "select id from public.year_highlight")).toHaveLength(0);
    expect(await fails(ids.member, "insert into public.year_highlight (year, title, created_by, updated_by) values (2026, 'Tentativa', $1, $1)", [ids.member])).toMatch(/row-level security/);
    expect(await fails(null, "select * from public.year_highlight")).toMatch(/permission denied/);
  });

  it("rascunho não aparece no site; publicado aparece sem nota de fonte e com foto só se pública", async () => {
    expect(await rows(null, "select * from public.public_year_highlight")).toHaveLength(0);
    // foto ainda não servível: o marco é rascunho
    const fileInfo = async (id: string) => (await h.admin.query("select external_id from public.public_file_info($1)", [id])).rows;
    expect(await fileInfo(fileId)).toHaveLength(0);
    await rows(ids.coord, "update public.year_highlight set status = 'published', updated_by = $1", [ids.coord]);
    const pub = await rows(null, "select * from public.public_year_highlight order by title");
    expect(pub.map((r) => r.title)).toEqual(["Selecionados no Fundo Catarina", "Viagens da coordenação"]);
    expect(pub[0]).not.toHaveProperty("source_note");
    expect(pub[0]).not.toHaveProperty("created_by");
    expect(pub[0].cover_file_id).toBe(fileId);
    // arquivo interno não sai como foto, nem pela view nem pela rota de mídia
    expect(pub[1].cover_file_id).toBeNull();
    expect(await fileInfo(privateFileId)).toHaveLength(0);
    expect(await fileInfo(fileId)).toEqual([{ external_id: "drive-marco-1234567890" }]);
    // a rota de mídia é só do servidor: anônimo não chama a função
    expect(await fails(null, "select * from public.public_file_info($1)", [fileId])).toMatch(/permission denied/);
  });

  it("publicação, volta a rascunho e remoção ficam auditadas", async () => {
    const [m] = await rows(ids.admin, "select id from public.year_highlight where title = 'Viagens da coordenação'");
    await rows(ids.admin, "update public.year_highlight set status = 'draft', updated_by = $2 where id = $1", [m.id, ids.admin]);
    await rows(ids.admin, "delete from public.year_highlight where id = $1", [m.id]);
    const audit = await h.admin.query("select action from public.audit_event where target_id = $1 order by id", [m.id]);
    expect(audit.rows.map((r) => r.action)).toEqual(["year_highlight.published", "year_highlight.draft", "year_highlight.deleted"]);
  });

  it("a importação dos rascunhos de 2026 roda, não publica nada e não duplica", async () => {
    const sql = readFileSync("supabase/imports/RETRO-002-marcos-2026-rascunhos.sql", "utf8");
    await h.admin.query(sql);
    await h.admin.query(sql);
    const { rows: imported } = await h.admin.query("select status, count(*)::int as n from public.year_highlight where source_note <> 'Drive: cronograma' group by status");
    expect(imported).toEqual([{ status: "draft", n: 8 }]);
    expect((await rows(null, "select title from public.public_year_highlight")).map((r) => r.title)).not.toContain("Viagens da coordenação");
  });
});
