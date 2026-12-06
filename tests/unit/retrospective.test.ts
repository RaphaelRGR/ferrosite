import { describe, expect, it } from "vitest";
import { declaredParticipants, experienceYear, localizeHighlights, retroStats, retroYears, shortTitle, yearTimeline, type RetroChapter } from "@/lib/content/retrospective";
import type { PublicProject, PublicYearHighlightRow, PublishedItem } from "@/lib/content/public";
import { compareHighlights, dateFitsYear, hasPendingMarker } from "@/lib/portal/highlights";

const item = (over: Partial<PublishedItem> = {}): PublishedItem => ({
  id: "x",
  type: "experience",
  locale: "pt",
  slug: "x",
  title: "Visita técnica: Rumo",
  summary: "",
  body_md: "",
  event_at: null,
  event_place: "",
  cover_alt: "",
  cover_credit: "",
  published_at: "2026-05-01T12:00:00Z",
  cover_file_id: null,
  gallery_file_ids: [],
  ...over,
});

const chapter = (kind: RetroChapter["kind"], participants: number | null, photos = 0): RetroChapter => ({
  item: item(),
  kind,
  date: "2026-05-01T12:00:00Z",
  participants,
  coverId: null,
  photos: Array.from({ length: photos }, (_, i) => ({ fileId: `f${i}`, alt: "", credit: "", caption: "" })),
});

describe("retrospectiva (RETRO-001)", () => {
  it("lê participantes só quando o texto publicado declara um número", () => {
    expect(declaredParticipants("Visita com 31 participantes: oficinas e pátio.")).toBe(31);
    expect(declaredParticipants("30 participantes (27 alunos e 3 professores)")).toBe(30);
    expect(declaredParticipants("Visit with 28 participants")).toBe(28);
    expect(declaredParticipants("Turma do 5º semestre visitou o pátio.")).toBeNull();
    expect(declaredParticipants("0 participantes")).toBeNull();
  });

  it("usa o ano do acontecimento no fuso do curso (UTC da virada não muda o ano)", () => {
    // 1º de janeiro, 01:00 UTC = 31 de dezembro, 22:00 em Joinville
    expect(experienceYear(item({ event_at: "2026-01-01T01:00:00Z" }))).toBe(2025);
    expect(experienceYear(item({ event_at: null, published_at: "2026-03-10T15:00:00Z" }))).toBe(2026);
  });

  it("lista anos com experiência publicada, do mais recente, sem futuros nem antes do Portal", () => {
    const items = [
      item({ event_at: "2026-04-29T15:00:00Z" }),
      item({ event_at: "2026-09-23T15:00:00Z" }),
      item({ event_at: "2025-10-10T15:00:00Z" }),
      item({ event_at: "2024-06-01T15:00:00Z" }),
      item({ event_at: "2027-03-01T15:00:00Z" }),
    ];
    expect(retroYears(items, 2026)).toEqual([2026]);
    expect(retroYears(items, 2027)).toEqual([2027, 2026]);
    // marco de ano anterior à primeira retrospectiva também fica de fora
    expect(retroYears([], 2026, [2025, 2026])).toEqual([2026]);
  });

  it("conta por tipo e soma participantes só das visitas que declaram", () => {
    const stats = retroStats(
      [chapter("visit", 31, 4), chapter("visit", null, 2), chapter("talk", 80, 1), chapter("event", null)],
      [{} as PublicProject, {} as PublicProject],
    );
    expect(stats).toEqual({ experiences: 4, visits: 2, talks: 1, events: 1, visitParticipants: 31, photos: 7, projects: 2, highlights: 0, companies: 0, cities: 0 });
  });

  it("encurta o título tirando o tipo da frente", () => {
    expect(shortTitle("Visita técnica: Ferrovia Tereza Cristina (FTC)")).toBe("Ferrovia Tereza Cristina (FTC)");
    expect(shortTitle("Palestra RUMO Logística: manutenção")).toBe("RUMO Logística: manutenção");
    expect(shortTitle("Dia do Ferroviário 2026")).toBe("Dia do Ferroviário 2026");
    expect(shortTitle("Palestra")).toBe("Palestra");
  });
});

const row = (over: Partial<PublicYearHighlightRow> = {}): PublicYearHighlightRow => ({
  id: "h",
  year: 2026,
  happened_on: null,
  title: "Marco",
  title_en: "",
  summary: "",
  summary_en: "",
  kind: "conquista",
  url: "",
  position: 100,
  cover_file_id: null,
  ...over,
});

describe("marcos do ano (RETRO-002)", () => {
  it("ano com marco publicado entra na lista, mesmo sem experiência; futuro não", () => {
    expect(retroYears([item({ event_at: "2026-04-29T15:00:00Z" })], 2027, [2027, 2024, 2028])).toEqual([2027, 2026]);
  });

  it("EN só mostra marco com título em inglês, sem cair no PT", () => {
    const rows = [row({ id: "a", title: "Selecionados", title_en: "Selected", summary: "Texto", summary_en: "" }), row({ id: "b", title: "Só PT" })];
    expect(localizeHighlights(rows, "pt").map((h) => h.title)).toEqual(["Selecionados", "Só PT"]);
    const en = localizeHighlights(rows, "en");
    expect(en.map((h) => [h.title, h.summary])).toEqual([["Selected", ""]]);
  });

  it("ordena por posição, depois data (sem data no fim), depois título; tipo desconhecido vira outro", () => {
    const rows = [
      row({ id: "1", title: "Sem data", position: 50 }),
      row({ id: "2", title: "Novembro", happened_on: "2026-11-10", position: 50 }),
      row({ id: "3", title: "Principal", position: 10 }),
      row({ id: "4", title: "Abril", happened_on: "2026-04-01", position: 50, kind: "inexistente" }),
    ];
    const out = localizeHighlights(rows, "pt");
    expect(out.map((h) => h.title)).toEqual(["Principal", "Abril", "Novembro", "Sem data"]);
    expect(out[1].kind).toBe("outro");
    expect(compareHighlights({ position: 1, happened_on: null, title: "b" }, { position: 1, happened_on: null, title: "a" })).toBeGreaterThan(0);
  });

  it("monta a linha do ano por mês, juntando experiências e marcos datados", () => {
    const chapters = [{ date: "2026-05-15T15:00:00Z" }, { date: "2026-04-29T15:00:00Z" }, { date: "2026-12-02T12:00:00Z" }];
    const highlights = localizeHighlights([row({ id: "fc", happened_on: "2026-12-02" }), row({ id: "sem", happened_on: null })], "pt");
    const line = yearTimeline(chapters, highlights);
    expect(line.map((g) => g.month)).toEqual([4, 5, 12]);
    // no mesmo dia, o marco vem antes da experiência; marco sem data fica de fora
    expect(line[2].entries.map((e) => e.type)).toEqual(["highlight", "experience"]);
    expect(line.flatMap((g) => g.entries).filter((e) => e.type === "highlight")).toHaveLength(1);
    expect(line[0].entries[0]).toMatchObject({ type: "experience", chapter: 1 });
  });

  it("valida a data no próprio ano e reconhece lacuna marcada", () => {
    expect(dateFitsYear("2026-12-31", 2026)).toBe(true);
    expect(dateFitsYear("2025-12-31", 2026)).toBe(false);
    expect(dateFitsYear("31/12/2026", 2026)).toBe(false);
    expect(hasPendingMarker("Viagens da coordenação", "[CONTEÚDO PENDENTE] destinos")).toBe(true);
    expect(hasPendingMarker("Tudo certo")).toBe(false);
  });
});
