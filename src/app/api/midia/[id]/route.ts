import { after } from "next/server";
import { MEDIA_WIDTHS } from "@/lib/content/media";
import { getDriveClient } from "@/lib/files/drive-connection";
import { fetchDriveThumb, readCachedThumb, storeCachedThumb, type CachedImage } from "@/lib/files/media-cache";
import { driveFailure, proxyDriveFile } from "@/lib/files/proxy";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// PERF-002: s-maxage põe a foto no cache da CDN da Vercel (sem isto, toda visita baixava
// do Drive de novo, ~2 s por foto). Fresca por 5 min; depois, até 1 h servida do cache
// enquanto revalida em segundo plano. Despublicar/revogar continua valendo em minutos.
const CACHE = "public, max-age=300, s-maxage=300, stale-while-revalidate=3600";

function image(img: CachedImage, source: "cache" | "drive"): Response {
  return new Response(img.bytes as BodyInit, {
    status: 200,
    headers: { "Content-Type": img.type, "X-Content-Type-Options": "nosniff", "Cache-Control": CACHE, "X-Media-Source": source },
  });
}

/**
 * Mídia pública (DRIVE-001, 17): só a capa ou a galeria de uma publicação viva,
 * de arquivo verificado, público, com consentimento e de tipo de galeria —
 * decidido pela função `public_file_info` (service role). Fora disso, 404 sem
 * distinguir o motivo. Cache público curto: despublicar/revogar some em minutos.
 *
 * `?w=<largura>` (22): entrega a miniatura nessa largura em vez do original —
 * listas e galerias nunca baixam o arquivo inteiro. A largura vem de uma lista
 * fixa para não virar um gerador aberto de variações. A miniatura sai em WebP;
 * `&f=jpg` pede JPEG (imagens de compartilhamento: nem todo robô lê WebP).
 *
 * MEDIA-002: a miniatura vem primeiro da cópia no Storage (`media-cache`); sem
 * cópia, vem do Drive e é guardada depois da resposta. Assim as fotos do site
 * continuam no ar quando a conexão com o Drive cai. O original (sem `w`) segue
 * só pelo Drive.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/midia/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return driveFailure(404);
  const url = new URL(req.url);
  const raw = url.searchParams.get("w");
  const width = raw ? Number(raw) : 0;
  if (raw && !(MEDIA_WIDTHS as readonly number[]).includes(width)) return driveFailure(400);
  const f = url.searchParams.get("f");
  if (f !== null && f !== "jpg") return driveFailure(400);
  const admin = createAdminClient();
  if (!admin) return driveFailure(404);
  // a autorização vem sempre do banco, antes de qualquer cópia
  const { data } = await admin.rpc("public_file_info", { p_file: id });
  const file = data?.[0];
  if (!file) return driveFailure(404);

  if (width) {
    const format = f === "jpg" ? "jpeg" : "webp";
    const cached = await readCachedThumb(admin, id, width, format);
    if (cached) return image(cached, "cache");
    const drive = (await getDriveClient())?.client ?? null;
    // sem cópia e com o Drive fora: 404 sem cache, para a foto voltar logo após reconectar
    if (!drive) return driveFailure(404);
    const fresh = await fetchDriveThumb(drive, file.external_id, width, format);
    if (!fresh.ok) return driveFailure(fresh.status, fresh.status === 502 ? { code: fresh.code } : undefined);
    after(() => storeCachedThumb(admin, id, width, format, fresh.image));
    return image(fresh.image, "drive");
  }

  const drive = (await getDriveClient())?.client ?? null;
  if (!drive) return driveFailure(404);
  return proxyDriveFile(drive, file, { range: req.headers.get("range"), disposition: "inline", cache: CACHE });
}
