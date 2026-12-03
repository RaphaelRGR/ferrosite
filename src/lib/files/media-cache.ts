import type { SupabaseClient } from "@supabase/supabase-js";
import { logEvent } from "@/lib/observability/log";
import type { Database } from "@/types/database";
import type { DriveClient } from "./drive";

/**
 * Cache das miniaturas públicas (MEDIA-002): cópia de cada largura servida por
 * `/api/midia` num bucket PRIVADO do Supabase Storage. Com isso as fotos do site
 * não dependem do Drive estar conectado: se a conexão cair (token revogado,
 * app do Google em modo Teste), o site continua servindo do cache.
 *
 * O bucket é privado e lido só pelo servidor (service role) DEPOIS da checagem
 * `public_file_info` no banco: despublicar ou revogar consentimento continua
 * valendo na hora, mesmo com a cópia guardada. A manutenção diária apaga as
 * cópias de arquivos que deixaram de ser públicos.
 */
export const MEDIA_CACHE_BUCKET = "media-cache";
/** Miniaturas do Drive passam de 1 MB só em casos extremos; o teto protege o bucket. */
const MAX_CACHED_BYTES = 5 * 1024 * 1024;

type Admin = SupabaseClient<Database>;
export type ThumbFormat = "webp" | "jpeg";
export interface CachedImage {
  bytes: Uint8Array;
  type: string;
}

export function cacheKey(fileId: string, width: number, format: ThumbFormat): string {
  return `${fileId}/${width}.${format === "jpeg" ? "jpg" : "webp"}`;
}

const IMAGE_TYPE = /^image\/(jpeg|png|webp|gif)$/;

/** Cópia guardada desta largura, ou null (sem cópia, bucket ainda não criado ou Storage fora). */
export async function readCachedThumb(admin: Admin, fileId: string, width: number, format: ThumbFormat): Promise<CachedImage | null> {
  try {
    const { data, error } = await admin.storage.from(MEDIA_CACHE_BUCKET).download(cacheKey(fileId, width, format));
    if (error || !data) return null;
    const type = data.type && IMAGE_TYPE.test(data.type) ? data.type : format === "jpeg" ? "image/jpeg" : "image/webp";
    return { bytes: new Uint8Array(await data.arrayBuffer()), type };
  } catch {
    return null;
  }
}

let bucketReady = false;

/** Cria o bucket privado na primeira gravação (sem migration: o Storage não existe no Postgres dos testes de RLS). */
async function ensureBucket(admin: Admin): Promise<boolean> {
  if (bucketReady) return true;
  const { data } = await admin.storage.getBucket(MEDIA_CACHE_BUCKET);
  if (!data) {
    const { error } = await admin.storage.createBucket(MEDIA_CACHE_BUCKET, {
      public: false,
      fileSizeLimit: MAX_CACHED_BYTES,
      allowedMimeTypes: ["image/webp", "image/jpeg", "image/png", "image/gif"],
    });
    // corrida entre duas instâncias: "already exists" também serve
    if (error && !/exist/i.test(error.message)) {
      logEvent("warn", "media_cache.bucket_failed", { message: error.message });
      return false;
    }
  }
  bucketReady = true;
  return true;
}

/** Guarda a cópia (nunca propaga erro: é para `after()`, depois da resposta). */
export async function storeCachedThumb(admin: Admin, fileId: string, width: number, format: ThumbFormat, image: CachedImage): Promise<boolean> {
  if (image.bytes.byteLength === 0 || image.bytes.byteLength > MAX_CACHED_BYTES || !IMAGE_TYPE.test(image.type)) return false;
  const put = () =>
    admin.storage.from(MEDIA_CACHE_BUCKET).upload(cacheKey(fileId, width, format), image.bytes, { contentType: image.type, upsert: true, cacheControl: "31536000" });
  try {
    if (!(await ensureBucket(admin))) return false;
    let { error } = await put();
    // bucket apagado depois que esta instância o viu: recria e tenta uma vez
    if (error && /bucket not found/i.test(error.message)) {
      bucketReady = false;
      if (!(await ensureBucket(admin))) return false;
      ({ error } = await put());
    }
    if (error) {
      logEvent("warn", "media_cache.store_failed", { message: error.message });
      return false;
    }
    return true;
  } catch (e) {
    logEvent("warn", "media_cache.store_failed", { message: (e as Error)?.message ?? "unknown" });
    return false;
  }
}

export type DriveThumbResult = { ok: true; image: CachedImage } | { ok: false; status: 404 | 502; code: string };

/** Miniatura direto do Drive, já em memória (são pequenas) para servir e guardar a mesma cópia. */
export async function fetchDriveThumb(drive: DriveClient, externalId: string, width: number, format: ThumbFormat): Promise<DriveThumbResult> {
  let upstream: Response | null;
  try {
    upstream = await drive.thumbnail(externalId, width, format);
  } catch (e) {
    const code = e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : "error";
    return { ok: false, status: 502, code };
  }
  if (!upstream || !upstream.ok) return { ok: false, status: 404, code: upstream ? `upstream_${upstream.status}` : "no_thumbnail" };
  const type = upstream.headers.get("Content-Type") ?? "";
  if (!IMAGE_TYPE.test(type)) return { ok: false, status: 404, code: "not_image" };
  const bytes = new Uint8Array(await upstream.arrayBuffer());
  return { ok: true, image: { bytes, type } };
}

/** Pastas (ids de arquivo) com cópia no bucket. */
export async function listCachedFileIds(admin: Admin): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(MEDIA_CACHE_BUCKET).list("", { limit: 1000, offset });
    if (error || !data) break;
    // pasta = item sem id; arquivos soltos na raiz não são do cache
    out.push(...data.filter((o) => !o.id && /^[0-9a-f-]{36}$/.test(o.name)).map((o) => o.name));
    if (data.length < 1000) break;
  }
  return out;
}

/** Larguras já guardadas de um arquivo (ex.: "640.webp"). */
export async function listCachedVariants(admin: Admin, fileId: string): Promise<Set<string>> {
  const { data } = await admin.storage.from(MEDIA_CACHE_BUCKET).list(fileId, { limit: 100 });
  return new Set((data ?? []).filter((o) => o.id).map((o) => o.name));
}

/** Apaga todas as cópias de um arquivo (deixou de ser público). */
export async function purgeCachedFile(admin: Admin, fileId: string): Promise<number> {
  const names = [...(await listCachedVariants(admin, fileId))];
  if (names.length === 0) return 0;
  const { error } = await admin.storage.from(MEDIA_CACHE_BUCKET).remove(names.map((n) => `${fileId}/${n}`));
  return error ? 0 : names.length;
}
