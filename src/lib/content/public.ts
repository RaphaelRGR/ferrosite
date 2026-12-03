import { isMediaServable } from "@/lib/files/drive-availability";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Locale } from "@/i18n/config";
import { logEvent } from "@/lib/observability/log";
import { createPublicClient } from "@/lib/supabase/public";
import type { RailEvent } from "@/lib/calendar/rail";
import type { Database } from "@/types/database";

/**
 * Leitura da projeção pública (PUB-001). Nunca consulta tabelas internas: só a
 * view `public_publication`, que já filtra despublicados e agendados futuros.
 *
 * Falha ao ler o banco (MEDIA-002): fora do build, LANÇA. Numa revalidação (ISR)
 * isso faz a Vercel continuar servindo a última versão boa da página, em vez de
 * gravar uma página vazia por 5 minutos (foi o que aconteceu com o Supabase
 * pausado: experiências e projetos sumiram do site). No build (CI, deploy sem
 * rede) a leitura devolve vazio, como antes.
 */
export type ContentType = Database["public"]["Enums"]["content_type"];
export interface PublishedItem {
  id: string;
  type: ContentType;
  locale: Locale;
  slug: string;
  title: string;
  summary: string;
  body_md: string;
  event_at: string | null;
  event_place: string;
  cover_alt: string;
  cover_credit: string;
  published_at: string;
  cover_file_id: string | null;
  gallery_file_ids: string[];
}

export interface PublicGalleryItem {
  fileId: string;
  alt: string;
  credit: string;
  caption: string;
}

const FIELDS = "id, type, locale, slug, title, summary, body_md, event_at, event_place, cover_alt, cover_credit, published_at, cover_file_id, gallery_file_ids";

/** Erro de leitura pública fora do build: a página não é regravada (fica a última boa). */
export class PublicDataUnavailable extends Error {
  constructor(where: string) {
    super(`dados públicos indisponíveis (${where})`);
    this.name = "PublicDataUnavailable";
  }
}

const building = () => process.env.NEXT_PHASE === "phase-production-build";

function failed<T>(where: string, fallback: T, error: unknown): T {
  const message = error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : String(error);
  logEvent("error", "public.read_failed", { where, message: message.slice(0, 200) });
  if (building()) return fallback;
  throw new PublicDataUnavailable(where);
}

type Result<T> = { data: T | null; error: { message: string } | null };

/** Executa uma leitura pública; vazio legítimo volta `fallback`, falha segue a regra acima. */
async function read<T>(where: string, fallback: T, run: () => PromiseLike<Result<T>>): Promise<T> {
  let res: Result<T>;
  try {
    res = await run();
  } catch (e) {
    return failed(where, fallback, e);
  }
  if (res.error) return failed(where, fallback, res.error);
  return res.data ?? fallback;
}

export interface PublicProject {
  id: string;
  slug: string;
  name: string;
  name_en: string;
  summary: string;
  summary_en: string;
  description_md: string;
  description_md_en: string;
  category: string;
  status: string;
  starts_on: string | null;
  ends_on: string | null;
  updated_at: string;
  cover_file_id: string | null;
}

type PublicProjectRow = Database["public"]["Views"]["public_project"]["Row"];
const toProject = (r: PublicProjectRow): PublicProject | null =>
  r.id && r.slug && r.name
    ? { id: r.id, slug: r.slug, name: r.name, name_en: r.name_en ?? "", summary: r.summary ?? "", summary_en: r.summary_en ?? "", description_md: r.description_md ?? "", description_md_en: r.description_md_en ?? "", category: r.category ?? "other", status: r.status ?? "active", starts_on: r.starts_on, ends_on: r.ends_on, updated_at: r.updated_at ?? "", cover_file_id: r.cover_file_id }
    : null;

/** Projetos públicos (projeção `public_project`), na ordem de cadastro (a relação informada pela coordenação). */
export async function listPublicProjects(): Promise<PublicProject[]> {
  const client = createPublicClient();
  if (!client) return [];
  const rows = await read("public_project", [] as PublicProjectRow[], () => client.from("public_project").select("*").order("created_at", { ascending: true }));
  return rows.map(toProject).filter((p): p is PublicProject => p !== null);
}

export async function getPublicProject(slug: string): Promise<PublicProject | null> {
  const client = createPublicClient();
  if (!client) return null;
  const row = await read<PublicProjectRow | null>("public_project/slug", null, () => client.from("public_project").select("*").eq("slug", slug).maybeSingle());
  return row ? toProject(row) : null;
}

/**
 * Galeria pública do projeto (capa primeiro), só o que o banco libera. Fotos só
 * quando o site consegue servi-las (Drive conectado ou cache de miniaturas).
 */
export async function publicProjectGallery(slug: string, locale: Locale): Promise<PublicGalleryItem[]> {
  if (!(await isMediaServable())) return [];
  const client = createPublicClient();
  if (!client) return [];
  const data = await read("public_project_gallery", [] as Database["public"]["Functions"]["public_project_gallery"]["Returns"], () => client.rpc("public_project_gallery", { p_slug: slug }));
  return data.map((g) => ({ fileId: g.file_id, alt: (locale === "en" && g.alt_text_en) || g.alt_text, credit: g.credit, caption: "" }));
}

export interface PublicSiteImage {
  fileId: string;
  alt: string;
  credit: string;
}

/** Imagem institucional do site por chave (`home_hero`), só se o acervo a libera (verificada/pública/consentimento). */
export async function publicSiteImage(key: string, locale: Locale): Promise<PublicSiteImage | null> {
  if (!(await isMediaServable())) return null;
  const client = createPublicClient();
  if (!client) return null;
  const data = await read("public_site_image", [] as Database["public"]["Functions"]["public_site_image"]["Returns"], () => client.rpc("public_site_image", { p_key: key }));
  const r = data[0];
  if (!r) return null;
  return { fileId: r.file_id, alt: (locale === "en" && r.alt_text_en) || r.alt_text, credit: r.credit };
}

/** O banco libera este arquivo como público? (capa verificada, pública, com consentimento, de publicação viva) */
async function isPublicFile(fileId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;
  const data = await read("public_file_info", [] as Database["public"]["Functions"]["public_file_info"]["Returns"], () => admin.rpc("public_file_info", { p_file: fileId }));
  return data.length > 0;
}

/** Capa pública de várias publicações de uma vez (listas): id do item → id do arquivo. */
export async function publicCoverIds(items: Array<Pick<PublishedItem, "id" | "cover_file_id">>): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!items.some((i) => i.cover_file_id) || !(await isMediaServable())) return out;
  await Promise.all(items.filter((i) => i.cover_file_id).map(async (i) => {
    if (await isPublicFile(i.cover_file_id!)) out.set(i.id, i.cover_file_id!);
  }));
  return out;
}

/**
 * Galeria de uma publicação viva (DRIVE-004): só os arquivos que o site pode
 * servir (função `public_gallery` já filtra verificado/público/consentimento).
 */
export async function publicGallery(item: Pick<PublishedItem, "id" | "gallery_file_ids" | "locale">): Promise<PublicGalleryItem[]> {
  if (!item.gallery_file_ids?.length || !(await isMediaServable())) return [];
  const client = createPublicClient();
  if (!client) return [];
  const data = await read("public_gallery", [] as Database["public"]["Functions"]["public_gallery"]["Returns"], () => client.rpc("public_gallery", { p_publication: item.id }));
  return data.map((g) => ({ fileId: g.file_id, alt: (item.locale === "en" && g.alt_text_en) || g.alt_text, credit: g.credit, caption: g.caption }));
}

/**
 * Id público da capa (DRIVE-001) ou `null`: só quando o banco confirma (arquivo
 * verificado, público, com consentimento, capa de publicação viva). Assim a
 * página nunca renderiza uma URL do Drive nem a capa de algo despublicado.
 */
export async function publicCoverId(item: Pick<PublishedItem, "cover_file_id">): Promise<string | null> {
  if (!item.cover_file_id || !(await isMediaServable())) return null;
  return (await isPublicFile(item.cover_file_id)) ? item.cover_file_id : null;
}

export async function listPublished(type: ContentType, locale: Locale, limit = 50): Promise<PublishedItem[]> {
  const client = createPublicClient();
  if (!client) return [];
  return read(`public_publication/${type}`, [] as PublishedItem[], () =>
    client
      .from("public_publication")
      .select(FIELDS)
      .eq("type", type)
      .eq("locale", locale)
      .order(type === "event" ? "event_at" : "published_at", { ascending: type === "event" })
      .limit(limit) as unknown as PromiseLike<Result<PublishedItem[]>>,
  );
}

export async function getPublished(type: ContentType, locale: Locale, slug: string): Promise<PublishedItem | null> {
  const client = createPublicClient();
  if (!client) return null;
  return read<PublishedItem | null>(`public_publication/${type}/slug`, null, () =>
    client.from("public_publication").select(FIELDS).eq("type", type).eq("locale", locale).eq("slug", slug).maybeSingle() as unknown as PromiseLike<Result<PublishedItem | null>>,
  );
}

/** Calendário ferroviário do ano corrente (CAL-001): a view já filtra o ano no fuso do curso. */
export async function listPublicRailEvents(): Promise<RailEvent[]> {
  const client = createPublicClient();
  if (!client) return [];
  return read("public_rail_event", [] as RailEvent[], () => client.from("public_rail_event").select("*").order("starts_on").order("name") as unknown as PromiseLike<Result<RailEvent[]>>);
}

/** Marco do ano publicado (RETRO-002), como a view pública entrega. */
export interface PublicYearHighlightRow {
  id: string;
  year: number;
  happened_on: string | null;
  title: string;
  title_en: string;
  summary: string;
  summary_en: string;
  kind: string;
  url: string;
  position: number;
  cover_file_id: string | null;
}

/**
 * Marcos publicados de todos os anos (poucas linhas). A view já esconde rascunho, nota de fonte e
 * foto que não pode ser pública; sem Drive e sem cache, a foto também sai.
 */
export async function listPublicYearHighlights(): Promise<PublicYearHighlightRow[]> {
  const client = createPublicClient();
  if (!client) return [];
  const [rows, servable] = await Promise.all([
    read("public_year_highlight", [] as PublicYearHighlightRow[], async () => {
      const res = await (client.from("public_year_highlight").select("id, year, happened_on, title, title_en, summary, summary_en, kind, url, position, cover_file_id").limit(1000) as unknown as PromiseLike<Result<PublicYearHighlightRow[]> & { error: { message: string; code?: string } | null }>);
      // banco ainda sem a migration dos marcos (deploy antes do db:push): a retrospectiva segue só com experiências
      if (res.error && (res.error.code === "PGRST205" || res.error.code === "42P01")) {
        logEvent("warn", "public.year_highlight_missing", { code: res.error.code });
        return { data: [], error: null };
      }
      return res;
    }),
    isMediaServable(),
  ]);
  return servable ? rows : rows.map((r) => ({ ...r, cover_file_id: null }));
}
