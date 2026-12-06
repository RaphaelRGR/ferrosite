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
  /** Também foi destino de viagem da coordenação (marco do tipo viagem). */
  trip?: boolean;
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

/**
 * Coordenadas (graus decimais) das cidades que já apareceram no que o curso publicou, para o mapa da
 * Retrospectiva. "Sul de Santa Catarina" fica em Tubarão, sede da Ferrovia Tereza Cristina.
 * Cidade nova: acrescentar aqui (sem coordenada, a parada aparece na lista mas não no mapa).
 */
export const GAZETTEER: Readonly<Record<string, readonly [number, number]>> = {
  joinville: [-26.304, -48.846],
  curitiba: [-25.429, -49.271],
  araucaria: [-25.593, -49.41],
  "sul de santa catarina": [-28.467, -49.007],
  tubarao: [-28.467, -49.007],
  "sao paulo": [-23.55, -46.633],
  "sao francisco do sul": [-26.243, -48.638],
  florianopolis: [-27.595, -48.548],
  "rio de janeiro": [-22.907, -43.173],
  "porto alegre": [-30.035, -51.218],
  "belo horizonte": [-19.917, -43.934],
  brasilia: [-15.794, -47.882],
};

/** Nome sem acento, minúsculo e sem a UF ("Araucária (PR)" → "araucaria"). */
export function placeKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s*\([a-z]{2}\)\s*$/i, "")
    .trim()
    .toLowerCase();
}

export function placeCoords(name: string): readonly [number, number] | null {
  return GAZETTEER[placeKey(name)] ?? null;
}

/** UF de cada cidade com viagem citada só em texto (marcos do tipo viagem). */
const TRIP_UF: Record<string, string> = { curitiba: "PR", araucaria: "PR", "sao paulo": "SP", florianopolis: "SC", "rio de janeiro": "RJ", "porto alegre": "RS", "sao francisco do sul": "SC", brasilia: "DF", "belo horizonte": "MG" };

/**
 * Acrescenta às paradas as cidades citadas nos marcos de viagem publicados ("viajou a Curitiba (PR) e a
 * São Paulo (SP)"). Cidade que já é parada só ganha a marca de viagem; cidade nova entra no fim.
 */
export function withTrips(places: RetroPlace[], trips: Array<{ text: string; date: string | null }>): RetroPlace[] {
  const out = places.map((p) => ({ ...p }));
  for (const trip of trips) {
    const text = placeKey(trip.text.replace(/\([A-Z]{2}\)/g, ""));
    for (const key of Object.keys(TRIP_UF)) {
      if (!new RegExp(`(^|[^a-z])${key}($|[^a-z])`).test(text)) continue;
      const found = out.find((p) => placeKey(p.name) === key);
      if (found) {
        found.trip = true;
        continue;
      }
      const name = `${key.replace(/\b\w/g, (c) => c.toUpperCase())}`;
      out.push({ name: `${PRETTY[key] ?? name} (${TRIP_UF[key]})`, home: false, firstDate: trip.date ?? "", orgs: [], slugs: [], trip: true });
    }
  }
  return out;
}

const PRETTY: Record<string, string> = { "sao paulo": "São Paulo", araucaria: "Araucária", florianopolis: "Florianópolis", "sao francisco do sul": "São Francisco do Sul", brasilia: "Brasília" };

/** Distância em linha reta (km) entre dois pontos, pela fórmula de haversine. */
export function distanceKm(a: readonly [number, number], b: readonly [number, number]): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Soma das idas e voltas de Joinville até cada parada (linha reta), arredondada à dezena. */
export function roundTripKm(places: RetroPlace[]): number {
  const home = GAZETTEER.joinville;
  const total = places.filter((p) => !p.home).reduce((sum, p) => {
    const c = placeCoords(p.name);
    return c ? sum + 2 * distanceKm(home, c) : sum;
  }, 0);
  return Math.round(total / 10) * 10;
}
