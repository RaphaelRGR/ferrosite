import { describe, expect, it } from "vitest";
import { distanceKm, GAZETTEER, orgsIn, placeCoords, placeName, retroOrgs, retroPlaces, roundTripKm, withTrips, type PlaceSource } from "@/lib/content/places";
import { monthActivity } from "@/lib/content/retrospective";

const item = (over: Partial<PlaceSource>): PlaceSource => ({ slug: "x", title: "", summary: "", event_place: "", date: "2026-05-15T03:00:00Z", ...over });

describe("por onde passamos (RETRO-003)", () => {
  it("cidade sai do fim do local publicado; campus vira Joinville; vazio não vira parada", () => {
    expect(placeName("RUMO Logística, Curitiba (PR)")).toBe("Curitiba (PR)");
    expect(placeName("Ferrovia Tereza Cristina, Sul de Santa Catarina")).toBe("Sul de Santa Catarina");
    expect(placeName("Sala de Cinema, Bloco U116, UFSC Joinville")).toBe("Joinville (SC)");
    expect(placeName("Araucária (PR)")).toBe("Araucária (PR)");
    expect(placeName("  ")).toBeNull();
  });

  it("empresa só aparece se o texto publicado a cita", () => {
    expect(orgsIn("Palestra promovida pela Lanfranco AMSUD Brasil").map((o) => o.key)).toEqual(["lanfranco"]);
    expect(orgsIn("Visita técnica: Ferrovia Tereza Cristina (FTC)").map((o) => o.key)).toEqual(["ftc"]);
    expect(orgsIn("Dia do Ferroviário 2026")).toEqual([]);
    // "rumo" só como palavra inteira
    expect(orgsIn("Os rumos do setor")).toEqual([]);
  });

  it("casa primeiro, depois as cidades na ordem da primeira visita, sem repetir empresa", () => {
    const places = retroPlaces([
      item({ slug: "araucaria", title: "Visita técnica: RUMO Logística (Araucária)", event_place: "Araucária (PR)", date: "2026-09-23T03:00:00Z" }),
      item({ slug: "ftc", title: "Visita técnica: Ferrovia Tereza Cristina (FTC)", event_place: "Ferrovia Tereza Cristina, Sul de Santa Catarina", date: "2026-05-15T03:00:00Z" }),
      item({ slug: "vib", title: "Palestra VIBTECH", event_place: "Sala de Cinema, Bloco U116, UFSC Joinville", date: "2026-06-24T03:00:00Z" }),
      item({ slug: "rumo-palestra", title: "Palestra RUMO Logística", event_place: "Sala de Cinema, Bloco U, UFSC Joinville", date: "2026-07-08T03:00:00Z" }),
      item({ slug: "dia", title: "Dia do Ferroviário 2026", event_place: "", date: "2026-04-30T03:00:00Z" }),
      item({ slug: "curitiba", title: "Visita técnica: RUMO Logística", event_place: "RUMO Logística, Curitiba (PR)", date: "2026-06-18T03:00:00Z" }),
    ]);
    expect(places.map((p) => p.name)).toEqual(["Joinville (SC)", "Sul de Santa Catarina", "Curitiba (PR)", "Araucária (PR)"]);
    expect(places[0]).toMatchObject({ home: true, slugs: ["vib", "rumo-palestra"] });
    expect(places[0].orgs.map((o) => o.key)).toEqual(["vibtech", "rumo"]);
    expect(retroOrgs(places).map((o) => o.key)).toEqual(["vibtech", "rumo", "ftc"]);
  });

  it("viagem da coordenação: cidade nova entra no mapa, cidade já visitada só ganha a marca", () => {
    const base = retroPlaces([item({ title: "Visita técnica: RUMO", event_place: "RUMO Logística, Curitiba (PR)" }), item({ title: "Palestra", event_place: "UFSC Joinville" })]);
    const places = withTrips(base, [{ text: "Viagens da coordenação Em 2026, a coordenação do curso viajou a Curitiba (PR) e a São Paulo (SP).", date: null }]);
    expect(places.map((p) => [p.name, Boolean(p.trip)])).toEqual([["Joinville (SC)", false], ["Curitiba (PR)", true], ["São Paulo (SP)", true]]);
    expect(placeCoords("São Paulo (SP)")).toEqual(GAZETTEER["sao paulo"]);
    // texto sem cidade conhecida não cria parada
    expect(withTrips(base, [{ text: "[CONTEÚDO PENDENTE]", date: null }])).toHaveLength(2);
    // eventos fora do Sul (RETRO-004): Brasília e Belo Horizonte entram com UF e coordenada
    const far = withTrips(base, [{ text: "X Brasil nos Trilhos, em Brasília (DF)", date: "2026-11-18" }, { text: "55ª Reunião do GPAA em Belo Horizonte (MG)", date: "2026-11-25" }]);
    expect(far.slice(2).map((p) => p.name)).toEqual(["Brasília (DF)", "Belo Horizonte (MG)"]);
    expect(far.slice(2).every((p) => placeCoords(p.name) !== null)).toBe(true);
  });

  it("distâncias em linha reta, ida e volta a partir de Joinville", () => {
    expect(Math.round(distanceKm(GAZETTEER.joinville, GAZETTEER.curitiba))).toBeGreaterThan(90);
    expect(Math.round(distanceKm(GAZETTEER.joinville, GAZETTEER.curitiba))).toBeLessThan(110);
    const km = roundTripKm([
      { name: "Joinville (SC)", home: true, firstDate: "", orgs: [], slugs: [] },
      { name: "Curitiba (PR)", home: false, firstDate: "", orgs: [], slugs: [] },
      { name: "Lugar sem coordenada", home: false, firstDate: "", orgs: [], slugs: [] },
    ]);
    expect(km % 10).toBe(0);
    expect(km).toBeGreaterThan(180);
    expect(km).toBeLessThan(220);
  });

  it("ritmo do ano: atividades pelo mês no fuso do curso; marco sem data fica fora", () => {
    const months = monthActivity([{ date: "2026-05-01T02:00:00Z" }, { date: "2026-06-18T03:00:00Z" }], [{ date: "2026-06-30" }, { date: null }]);
    expect(months).toHaveLength(12);
    expect(months[3]).toEqual({ month: 4, experiences: 1, highlights: 0 }); // 01/05 às 2h UTC ainda é 30/04 em Joinville
    expect(months[5]).toEqual({ month: 6, experiences: 1, highlights: 1 });
  });
});
