import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDriveClient } from "./drive-connection";
import { listCachedFileIds } from "./media-cache";

/** Há alguma credencial do Drive utilizável (OAuth conectado ou conta de serviço)? Sem chamadas ao Google. */
export async function isDriveAvailable(): Promise<boolean> {
  return (await getDriveClient()) !== null;
}

/**
 * O site consegue servir fotos públicas? Com o Drive conectado, sim; sem ele, só
 * se o cache de miniaturas (MEDIA-002) já tem cópias. Sem nenhum dos dois, as
 * páginas escondem as fotos em vez de mostrar imagem quebrada. Memorizado por
 * renderização (`cache`): uma página com várias fotos consulta uma vez só.
 */
export const isMediaServable = cache(async (): Promise<boolean> => {
  if (await isDriveAvailable()) return true;
  const admin = createAdminClient();
  if (!admin) return false;
  try {
    return (await listCachedFileIds(admin)).length > 0;
  } catch {
    return false;
  }
});
