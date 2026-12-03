import { describe, expect, it } from "vitest";
import { declaredParticipants, experienceYear, retroStats, retroYears, shortTitle, type RetroChapter } from "@/lib/content/retrospective";
import type { PublicProject, PublishedItem } from "@/lib/content/public";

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
    expect(retroYears(items, 2026)).toEqual([2026, 2025]);
  });

  it("conta por tipo e soma participantes só das visitas que declaram", () => {
    const stats = retroStats(
      [chapter("visit", 31, 4), chapter("visit", null, 2), chapter("talk", 80, 1), chapter("event", null)],
      [{} as PublicProject, {} as PublicProject],
    );
    expect(stats).toEqual({ experiences: 4, visits: 2, talks: 1, events: 1, visitParticipants: 31, photos: 7, projects: 2 });
  });

  it("encurta o título tirando o tipo da frente", () => {
    expect(shortTitle("Visita técnica: Ferrovia Tereza Cristina (FTC)")).toBe("Ferrovia Tereza Cristina (FTC)");
    expect(shortTitle("Palestra RUMO Logística: manutenção")).toBe("RUMO Logística: manutenção");
    expect(shortTitle("Dia do Ferroviário 2026")).toBe("Dia do Ferroviário 2026");
    expect(shortTitle("Palestra")).toBe("Palestra");
  });
});
