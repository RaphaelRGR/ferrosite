/**
 * Por onde o curso passou no ano (RETRO-003): cidades e empresas tiradas só do que foi publicado nas
 * experiências (local do evento, título e resumo). Nada é inventado: empresa sem menção no texto
 * publicado não aparece; experiência sem local não vira parada.
 */

/** Empresas e instituições do setor já citadas em experiências publicadas. `match` procura no título e no resumo. */
export const KNOWN_ORGS: ReadonlyArray<{ key: string; name: string; full: string; match: RegExp }> = [
  { key: "rumo", name: "RUMO", full: "RUMO Logística", match: /\brumo\b/i },
  { key: "ftc", name: "FTC", full: "Ferrovia Tereza Cristina", match: /tereza cristina|\bFTC\b/ },
  { key: "vibtech", name: "VIBTECH", full: "VIBTECH", match: /\bvibtech\b/i },
  { key: "lanfranco", name: "Lanfranco", full: "Lanfranco AMSUD", match: /\blanfranco\b/i },
  { key: "metro-sp", name: "Metrô SP", full: "Metrô de São Paulo", match: /metr[ôo] de s[ãa]o paulo/i },
];

export interface PlaceSource {
  slug: string;
  title: string;
  summary: string;
  event_place: string;
  date: string;
}

export interface RetroOrg {
  key: string;
  name: string;
  full: string;
}

export interface RetroPlace {
  /** Nome da cidade/região como aparece no site ("Curitiba (PR)"). */
  name: string;
  /** Casa do curso (Joinville): as empresas que vieram até nós. */
  home: boolean;
  firstDate: string;
  orgs: RetroOrg[];
  slugs: string[];
}

const HOME = /\bjoinville\b/i;

/**
 * Cidade/região de um local publicado: o último trecho depois da vírgula ("RUMO Logística, Curitiba (PR)"
 * → "Curitiba (PR)"); qualquer local no campus vira "Joinville (SC)". Vazio → null.
 */
export function placeName(eventPlace: string): string | null {
  const text = eventPlace.trim();
  if (!text) return null;
  if (HOME.test(text)) return "Joinville (SC)";
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - 1] ?? null;
}

/** Empresas citadas no título ou no resumo, na ordem de KNOWN_ORGS. */
export function orgsIn(text: string): RetroOrg[] {
  return KNOWN_ORGS.filter((o) => o.match.test(text)).map(({ key, name, full }) => ({ key, name, full }));
}

/**
 * Paradas do ano em ordem da primeira visita, com a casa (Joinville) sempre primeiro quando aparece.
 * Cada parada junta as empresas encontradas ali, sem repetir.
 */
export function retroPlaces(items: PlaceSource[]): RetroPlace[] {
  const byName = new Map<string, RetroPlace>();
  for (const item of [...items].sort((a, b) => a.date.localeCompare(b.date))) {
    const name = placeName(item.event_place);
    if (!name) continue;
    const place = byName.get(name) ?? { name, home: HOME.test(name), firstDate: item.date, orgs: [], slugs: [] };
    for (const org of orgsIn(`${item.title}\n${item.summary}`)) if (!place.orgs.some((o) => o.key === org.key)) place.orgs.push(org);
    place.slugs.push(item.slug);
    byName.set(name, place);
  }
  const places = [...byName.values()];
  return [...places.filter((p) => p.home), ...places.filter((p) => !p.home)];
}

/** Todas as empresas do ano, sem repetir, na ordem em que apareceram nas paradas. */
export function retroOrgs(places: RetroPlace[]): RetroOrg[] {
  const seen = new Map<string, RetroOrg>();
  for (const p of places) for (const o of p.orgs) if (!seen.has(o.key)) seen.set(o.key, o);
  return [...seen.values()];
}
