import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { groupLessons, isSafeLessonUrl, parseLessonsIndex, readLessons } from "@/lib/content/lessons";
import { isLessonPath, splitIndex } from "../../scripts/puxar-aulas.mjs";

const aula = (over: Record<string, unknown> = {}) => ({
  disciplina: "Via Permanente",
  codigo: "VP",
  bloco: "Bloco 1 · A via e suas peças",
  numero: 1,
  titulo: "O sistema ferroviário e a via permanente",
  arquivo: "VIA PERMANENTE/aulas/aula-01.html",
  url: "VIA%20PERMANENTE/aulas/aula-01.html",
  tamanho_mb: 5.8,
  atualizada: "2026-12-09",
  ...over,
});

describe("aulas: índice (AULAS-001)", () => {
  it("usa a url já codificada como está, sob /aulas", () => {
    const [l] = parseLessonsIndex({ versao: 1, aulas: [aula()] });
    expect(l.href).toBe("/aulas/VIA%20PERMANENTE/aulas/aula-01.html");
    expect(l.sizeMb).toBe(5.8);
    expect(l.updated).toBe("2026-12-09");
  });

  it("descarta url que sai de /aulas ou não é .html", () => {
    for (const url of ["../segredo.html", "/aulas/x.html", "https://x.com/a.html", "a/%2e%2e/b.html", "VIA PERMANENTE/aulas/a.html", "a/b.js", "", "a//b.html"]) {
      expect(isSafeLessonUrl(url), url).toBe(false);
    }
    expect(parseLessonsIndex({ aulas: [aula({ url: "../x.html" }), aula({ numero: 2 })] })).toHaveLength(1);
  });

  it("aguenta índice ausente ou malformado", () => {
    expect(parseLessonsIndex(null)).toEqual([]);
    expect(parseLessonsIndex({ aulas: "x" })).toEqual([]);
    expect(parseLessonsIndex({ aulas: [null, 3, { titulo: "sem nada" }] })).toEqual([]);
  });

  it("tira travessão do texto visível", () => {
    const [l] = parseLessonsIndex({ aulas: [aula({ titulo: "Trilho — perfis" })] });
    expect(l.title).toBe("Trilho: perfis");
  });

  it("agrupa por disciplina e bloco, aulas em ordem de número", () => {
    const lessons = parseLessonsIndex({
      aulas: [
        aula({ numero: 3, bloco: "Bloco 2", url: "VIA%20PERMANENTE/aulas/aula-03.html" }),
        aula({ numero: 2, url: "VIA%20PERMANENTE/aulas/aula-02.html" }),
        aula(),
        aula({ disciplina: "Cálculo I", codigo: "", bloco: "", url: "C%C3%81LCULO/aulas/aula-01.html" }),
      ],
    });
    const groups = groupLessons(lessons);
    expect(groups.map((g) => [g.name, g.slug, g.count])).toEqual([
      ["Via Permanente", "vp", 3],
      ["Cálculo I", "calculo-i", 1],
    ]);
    expect(groups[0].blocks.map((b) => [b.title, b.lessons.map((x) => x.number)])).toEqual([
      ["Bloco 1 · A via e suas peças", [1, 2]],
      ["Bloco 2", [3]],
    ]);
    expect(groups[1].blocks[0].title).toBe("Aulas");
  });
});

describe("aulas: leitura do disco", () => {
  let dir = "";
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  it("sem aulas.json devolve vazio (página mostra 'Aulas em breve')", () => {
    dir = mkdtempSync(join(tmpdir(), "aulas-"));
    expect(readLessons(dir)).toEqual([]);
    writeFileSync(join(dir, "aulas.json"), "{quebrado");
    expect(readLessons(dir)).toEqual([]);
  });

  it("aula sem o HTML baixado fica fora (sem link quebrado)", () => {
    const raw = { versao: 1, aulas: [aula(), aula({ numero: 2, arquivo: "x", url: "VIA%20PERMANENTE/aulas/aula-02.html" }), aula({ numero: 3, arquivo: "y", url: "%E0" })] };
    const { index, missing } = splitIndex(raw, new Set(["VIA PERMANENTE/aulas/aula-01.html"]));
    expect(index.aulas.map((a: { numero: number }) => a.numero)).toEqual([1]);
    expect(missing).toEqual(["x", "y"]);
  });

  it("lê o índice sem precisar dos HTMLs (no servidor eles não existem)", () => {
    dir = mkdtempSync(join(tmpdir(), "aulas-"));
    writeFileSync(join(dir, "aulas.json"), JSON.stringify({ versao: 1, aulas: [aula()] }));
    expect(readLessons(dir).map((l) => l.number)).toEqual([1]);
  });
});

describe("aulas: o que o prebuild baixa", () => {
  it("só aulas.json e <pasta>/aulas/*.html", () => {
    expect(isLessonPath("aulas.json")).toBe(true);
    expect(isLessonPath("VIA PERMANENTE/aulas/aula-01.html")).toBe(true);
    for (const p of ["VIA PERMANENTE/fonte/aula-01.fonte.html", "DESIGN_GERAL/index.html", "x/aulas/sub/a.html", "x/aulas/a.md", "PUBLICACAO.md", "x/aulas.json"]) {
      expect(isLessonPath(p), p).toBe(false);
    }
  });
});

describe("aulas: catálogo das disciplinas (AULAS-003)", () => {
  it("nomes vêm das grades oficiais; ciclo básico com Cálculo I e II e Física I, II e III", async () => {
    const { resolveCatalog } = await import("@/content/lesson-catalog");
    const catalog = resolveCatalog();
    const basic = catalog.filter((e) => e.group === "basico").map((e) => e.name);
    expect(basic).toEqual(["Cálculo Diferencial e Integral I", "Cálculo Diferencial e Integral II", "Física I", "Física II", "Física III"]);
    const vp = catalog.find((e) => e.key === "vp");
    expect(vp?.name).toBe("Via Permanente");
    expect(vp?.placements.map((p) => p.phase)).toEqual([5, 5]);
    // Vagões mudou de código e de fase entre as grades
    expect(catalog.find((e) => e.key === "vagoes")?.placements).toEqual([
      { year: 2025, code: "EMB5543", phase: 6 },
      { year: 2016, code: "EMB5510", phase: 7 },
    ]);
    expect(catalog.filter((e) => e.group === "curso")).toHaveLength(12);
    // disciplinas do curso na ordem das fases da grade 2025, sem pôr na frente quem já tem aula
    const phases = catalog.filter((e) => e.group === "curso").map((e) => e.placements.find((p) => p.year === 2025)?.phase ?? 99);
    expect(phases).toEqual([...phases].sort((a, b) => a - b));
    for (const e of catalog) expect(e.name, e.key).not.toMatch(/[—–]|\(EXT|eh\(/);
  });

  it("limpa marcas do PDF e nunca inventa: disciplina fora das grades some", async () => {
    const { cleanSubjectName, resolveCatalog } = await import("@/content/lesson-catalog");
    expect(cleanSubjectName("Física II eh(EMB5009 ou EMB5048)")).toBe("Física II");
    expect(cleanSubjectName("Projeto Integrador (EXT 36h-a)")).toBe("Projeto Integrador");
    expect(cleanSubjectName("Via — Permanente")).toBe("Via: Permanente");
    expect(resolveCatalog([])).toEqual([]);
  });

  it("casa a disciplina do aulas.json pelo nome (sem acento ou caixa) ou pela sigla", async () => {
    const { findCatalogEntry, resolveCatalog } = await import("@/content/lesson-catalog");
    const catalog = resolveCatalog();
    expect(findCatalogEntry(catalog, { name: "VIA PERMANENTE", code: "" })?.key).toBe("vp");
    expect(findCatalogEntry(catalog, { name: "Outro nome", code: "VP" })?.key).toBe("vp");
    // nomes curtos que o repositório das aulas usa
    const short = ["Cálculo 1", "Cálculo 2", "Física 1", "Física 2", "Física 3"];
    expect(short.map((name) => findCatalogEntry(catalog, { name, code: "" })?.key)).toEqual(["calculo-1", "calculo-2", "fisica-1", "fisica-2", "fisica-3"]);
    // começo do nome oficial, só quando não há dúvida
    expect(findCatalogEntry(catalog, { name: "Introdução à Engenharia Ferroviária", code: "IF" })?.key).toBe("introducao");
    expect(findCatalogEntry(catalog, { name: "Manutenção Ferroviária e Metroviária", code: "" })).toBeUndefined();
    expect(findCatalogEntry(catalog, { name: "", code: "" })).toBeUndefined();
    expect(findCatalogEntry(catalog, { name: "Calculo Diferencial e Integral I", code: "" })?.emblem).toBe("calculo1");
    expect(findCatalogEntry(catalog, { name: "Vagões Ferroviários e Carros Metroviários", code: "" })?.key).toBe("vagoes");
    expect(findCatalogEntry(catalog, { name: "Disciplina nova", code: "XYZ" })).toBeUndefined();
  });

  it("todo emblema do catálogo tem desenho e tom de fundo", async () => {
    const { LESSON_CATALOG } = await import("@/content/lesson-catalog");
    const { EMBLEM_TONE } = await import("@/components/public/lessons/DisciplineEmblem");
    for (const e of LESSON_CATALOG) expect(EMBLEM_TONE[e.emblem], e.key).toBeTruthy();
  });
});
