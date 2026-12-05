import { describe, expect, it } from "vitest";
import { orgsIn, placeName, retroOrgs, retroPlaces, type PlaceSource } from "@/lib/content/places";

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
});
