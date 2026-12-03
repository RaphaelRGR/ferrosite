import { describe, expect, it, vi } from "vitest";
import type { DriveClient } from "@/lib/files/drive";
import { cacheKey, fetchDriveThumb, listCachedFileIds, readCachedThumb, storeCachedThumb } from "@/lib/files/media-cache";
import { wantedVariants } from "@/lib/files/maintenance";
import { MEDIA_PRESETS, shareImageUrl } from "@/lib/content/media";

const ID = "c1d54a13-a719-405f-9166-7bdc49683b45";

/** Storage falso em memória, com a mesma forma de resposta do supabase-js. */
function fakeAdmin(opts: { bucket?: boolean } = {}) {
  const objects = new Map<string, { bytes: Uint8Array; type: string }>();
  let bucket = opts.bucket ?? true;
  const createBucket = vi.fn(async () => {
    bucket = true;
    return { data: { name: "media-cache" }, error: null };
  });
  const from = () => ({
    download: async (path: string) => {
      const o = objects.get(path);
      return o ? { data: new Blob([o.bytes as BlobPart], { type: o.type }), error: null } : { data: null, error: { message: "Object not found" } };
    },
    upload: async (path: string, bytes: Uint8Array, o: { contentType: string }) => {
      if (!bucket) return { data: null, error: { message: "Bucket not found" } };
      objects.set(path, { bytes, type: o.contentType });
      return { data: { path }, error: null };
    },
    list: async (prefix: string) => {
      const names = new Set<string>();
      const files: Array<{ name: string; id: string | null }> = [];
      for (const k of objects.keys()) {
        const [folder, name] = k.split("/");
        if (prefix === "") names.add(folder);
        else if (folder === prefix) files.push({ name, id: `id-${name}` });
      }
      return { data: prefix === "" ? [...names].map((name) => ({ name, id: null })) : files, error: null };
    },
    remove: async () => ({ data: [], error: null }),
  });
  const admin = {
    storage: { from, getBucket: async () => ({ data: bucket ? { name: "media-cache" } : null, error: null }), createBucket },
  };
  return { admin: admin as never, objects, createBucket };
}

describe("cache de miniaturas públicas (MEDIA-002)", () => {
  it("chave por arquivo e largura, com extensão do formato", () => {
    expect(cacheKey(ID, 640, "webp")).toBe(`${ID}/640.webp`);
    expect(cacheKey(ID, 1280, "jpeg")).toBe(`${ID}/1280.jpg`);
  });

  it("guarda e lê a mesma cópia; sem cópia volta null", async () => {
    const { admin } = fakeAdmin();
    expect(await readCachedThumb(admin, ID, 640, "webp")).toBeNull();
    const bytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3]);
    expect(await storeCachedThumb(admin, ID, 640, "webp", { bytes, type: "image/webp" })).toBe(true);
    const back = await readCachedThumb(admin, ID, 640, "webp");
    expect(back?.type).toBe("image/webp");
    expect([...(back?.bytes ?? [])]).toEqual([...bytes]);
    expect(await listCachedFileIds(admin)).toEqual([ID]);
  });

  it("cria o bucket privado na primeira gravação", async () => {
    const { admin, createBucket } = fakeAdmin({ bucket: false });
    expect(await storeCachedThumb(admin, ID, 320, "webp", { bytes: new Uint8Array([1]), type: "image/webp" })).toBe(true);
    expect(createBucket).toHaveBeenCalledWith("media-cache", expect.objectContaining({ public: false }));
  });

  it("recusa guardar o que não é imagem ou está vazio", async () => {
    const { admin, objects } = fakeAdmin();
    expect(await storeCachedThumb(admin, ID, 320, "webp", { bytes: new Uint8Array([1]), type: "text/html" })).toBe(false);
    expect(await storeCachedThumb(admin, ID, 320, "webp", { bytes: new Uint8Array(), type: "image/webp" })).toBe(false);
    expect(objects.size).toBe(0);
  });

  it("miniatura do Drive: imagem vira cópia; erro de token vira 502; sem miniatura, 404", async () => {
    const ok = { thumbnail: async () => new Response(new Uint8Array([9, 9]), { headers: { "Content-Type": "image/webp" } }) } as unknown as DriveClient;
    const r = await fetchDriveThumb(ok, "ext", 640, "webp");
    expect(r.ok && r.image.type).toBe("image/webp");
    const revoked = { thumbnail: async () => { throw Object.assign(new Error("x"), { code: "revoked" }); } } as unknown as DriveClient;
    expect(await fetchDriveThumb(revoked, "ext", 640, "webp")).toEqual({ ok: false, status: 502, code: "revoked" });
    const none = { thumbnail: async () => null } as unknown as DriveClient;
    expect((await fetchDriveThumb(none, "ext", 640, "webp")).ok).toBe(false);
    const html = { thumbnail: async () => new Response("<html>", { headers: { "Content-Type": "text/html" } }) } as unknown as DriveClient;
    expect(await fetchDriveThumb(html, "ext", 640, "webp")).toMatchObject({ ok: false, status: 404 });
  });

  it("a manutenção prepara exatamente as larguras que o site pede (WebP) e a de compartilhamento (JPEG)", () => {
    const v = wantedVariants();
    const widths = new Set(Object.values(MEDIA_PRESETS).flatMap((p) => [...p.widths]));
    expect(v.filter((x) => x.format === "webp").map((x) => x.width)).toEqual([...widths].sort((a, b) => a - b));
    const share = new URL(shareImageUrl(ID), "https://x").searchParams;
    expect(v).toContainEqual({ width: Number(share.get("w")), format: "jpeg" });
  });
});
