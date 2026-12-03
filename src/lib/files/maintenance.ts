import { MEDIA_PRESETS } from "@/lib/content/media";
import { logEvent } from "@/lib/observability/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDriveClient, recordCheck } from "./drive-connection";
import {
  cacheKey,
  fetchDriveThumb,
  listCachedFileIds,
  listCachedVariants,
  purgeCachedFile,
  storeCachedThumb,
  type ThumbFormat,
} from "./media-cache";

/**
 * Manutenção diária do site (MEDIA-002), chamada pelo cron da Vercel e pelo
 * botão "Preparar fotos" das Integrações:
 *
 * 1. consulta o banco, para o Supabase gratuito não pausar por inatividade
 *    (pausado, o site perde experiências, projetos e o login do Portal);
 * 2. testa o Drive (renova o token e registra o resultado em Integrações);
 * 3. preenche o cache de miniaturas com todas as fotos públicas, nas larguras
 *    que o site pede, até o tempo acabar (continua na próxima chamada);
 * 4. apaga as cópias de arquivos que deixaram de ser públicos.
 */

/** Variantes que o site pede: todas as larguras dos presets em WebP + a de compartilhamento (JPEG). */
export function wantedVariants(): Array<{ width: number; format: ThumbFormat }> {
  const widths = [...new Set(Object.values(MEDIA_PRESETS).flatMap((p) => [...p.widths]))].sort((a, b) => a - b);
  return [...widths.map((width) => ({ width, format: "webp" as const })), { width: 1280, format: "jpeg" as const }];
}

export interface MaintenanceReport {
  database: "ok" | "error";
  drive: { mode: "oauth" | "service_account" | "none"; ok: boolean; error?: string };
  cache: { publicFiles: number; complete: number; stored: number; failed: number; purged: number; pending: number; timedOut: boolean };
}

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

/** Todos os arquivos que o site pode mostrar hoje (o banco decide por `public_file_info`), capas primeiro. */
async function publicFiles(admin: Admin): Promise<{ files: Array<{ id: string; externalId: string }>; reliable: boolean }> {
  let reliable = true;
  const covers = new Set<string>();
  const others = new Set<string>();
  const { data: pubs, error: e1 } = await admin.from("public_publication").select("id, cover_file_id, gallery_file_ids");
  if (e1) reliable = false;
  for (const p of pubs ?? []) {
    if (isUuid(p.cover_file_id)) covers.add(p.cover_file_id);
    for (const g of (p.gallery_file_ids as unknown[] | null) ?? []) if (isUuid(g)) others.add(g);
  }
  const { data: projects, error: e2 } = await admin.from("public_project").select("slug, cover_file_id");
  if (e2) reliable = false;
  for (const p of projects ?? []) {
    if (isUuid(p.cover_file_id)) covers.add(p.cover_file_id);
    if (!p.slug) continue;
    const { data: gallery, error } = await admin.rpc("public_project_gallery", { p_slug: p.slug });
    if (error) reliable = false;
    for (const g of gallery ?? []) if (isUuid(g.file_id)) others.add(g.file_id);
  }
  const { data: images, error: e3 } = await admin.from("site_image").select("file_id");
  if (e3) reliable = false;
  for (const i of images ?? []) if (isUuid(i.file_id)) covers.add(i.file_id);
  // fotos dos marcos do ano publicados (Retrospectiva, RETRO-002)
  const { data: highlights, error: e4 } = await admin.from("public_year_highlight").select("cover_file_id");
  if (e4) reliable = false;
  for (const h of highlights ?? []) if (isUuid(h.cover_file_id)) covers.add(h.cover_file_id);

  const out: Array<{ id: string; externalId: string }> = [];
  for (const id of [...covers, ...[...others].filter((o) => !covers.has(o))]) {
    const { data, error } = await admin.rpc("public_file_info", { p_file: id });
    if (error) reliable = false;
    const f = data?.[0];
    if (f) out.push({ id, externalId: f.external_id });
  }
  return { files: out, reliable };
}

export async function runMaintenance(opts: { budgetMs: number; maxStores?: number; now?: () => number }): Promise<MaintenanceReport> {
  const now = opts.now ?? Date.now;
  const deadline = now() + opts.budgetMs;
  const report: MaintenanceReport = {
    database: "error",
    drive: { mode: "none", ok: false },
    cache: { publicFiles: 0, complete: 0, stored: 0, failed: 0, purged: 0, pending: 0, timedOut: false },
  };
  const admin = createAdminClient();
  if (!admin) return report;

  // 1. banco: qualquer leitura conta como atividade
  const ping = await admin.from("public_publication").select("id", { count: "exact", head: true });
  report.database = ping.error ? "error" : "ok";
  if (ping.error) {
    logEvent("error", "maintenance.db_failed", { message: ping.error.message });
    return report;
  }

  // 2. Drive: about() renova o token se preciso; o resultado aparece em Integrações
  const conn = await getDriveClient();
  if (conn) {
    report.drive.mode = conn.mode;
    const about = await conn.client.about();
    report.drive.ok = about.ok;
    if (about.ok) await recordCheck({ ok: true, mode: conn.mode, via: "manutencao" });
    else {
      report.drive.error = about.error;
      await recordCheck({ ok: false, step: "about", error: about.error, via: "manutencao" }, about.error);
    }
  }

  // 3. cache: completa o que falta, capas primeiro
  const { files, reliable } = await publicFiles(admin);
  report.cache.publicFiles = files.length;
  const variants = wantedVariants();
  const maxStores = opts.maxStores ?? Number.POSITIVE_INFINITY;
  for (const f of files) {
    const have = await listCachedVariants(admin, f.id);
    const missing = variants.filter((v) => !have.has(cacheKey(f.id, v.width, v.format).split("/")[1]));
    if (missing.length === 0) {
      report.cache.complete++;
      continue;
    }
    if (!report.drive.ok || !conn || now() > deadline || report.cache.stored >= maxStores) {
      report.cache.pending++;
      report.cache.timedOut ||= now() > deadline || report.cache.stored >= maxStores;
      continue;
    }
    let all = true;
    for (const v of missing) {
      if (now() > deadline || report.cache.stored >= maxStores) {
        all = false;
        report.cache.timedOut = true;
        break;
      }
      const thumb = await fetchDriveThumb(conn.client, f.externalId, v.width, v.format);
      if (thumb.ok && (await storeCachedThumb(admin, f.id, v.width, v.format, thumb.image))) report.cache.stored++;
      else {
        report.cache.failed++;
        all = false;
      }
    }
    if (all) report.cache.complete++;
    else report.cache.pending++;
  }

  // 4. limpeza: cópia de arquivo que saiu do site some do bucket (só com a lista completa:
  //    uma consulta que falhou não pode fazer a manutenção apagar cópia de foto ainda pública)
  if (reliable) {
    const publicIds = new Set(files.map((f) => f.id));
    for (const id of await listCachedFileIds(admin)) {
      if (!publicIds.has(id)) report.cache.purged += await purgeCachedFile(admin, id);
    }
  }

  logEvent("info", "maintenance.done", {
    database: report.database,
    drive: `${report.drive.mode}:${report.drive.ok ? "ok" : (report.drive.error ?? "off")}`,
    files: report.cache.publicFiles,
    complete: report.cache.complete,
    stored: report.cache.stored,
    pending: report.cache.pending,
    purged: report.cache.purged,
  });
  return report;
}
