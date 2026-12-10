import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { groupLessons, isSafeLessonUrl, parseLessonsIndex, readLessons } from "@/lib/content/lessons";
import { isLessonPath } from "../../scripts/puxar-aulas.mjs";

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
    expect(l.file).toBe("VIA PERMANENTE/aulas/aula-01.html");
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
    dir = mkdtempSync(join(tmpdir(), "aulas-"));
    mkdirSync(join(dir, "VIA PERMANENTE", "aulas"), { recursive: true });
    writeFileSync(join(dir, "VIA PERMANENTE", "aulas", "aula-01.html"), "<!doctype html>");
    writeFileSync(join(dir, "aulas.json"), JSON.stringify({ versao: 1, aulas: [aula(), aula({ numero: 2, url: "VIA%20PERMANENTE/aulas/aula-02.html" })] }));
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

describe("aulas: emblema por disciplina (AULAS-002)", () => {
  it("via permanente e locomotivas têm desenho próprio; o resto usa a placa com a sigla", async () => {
    const { emblemKind } = await import("@/components/public/lessons/DisciplineEmblem");
    expect(emblemKind("VP", "Via Permanente")).toBe("via");
    expect(emblemKind("", "Via permanente II")).toBe("via");
    expect(emblemKind("LOC", "Locomotivas")).toBe("locomotiva");
    expect(emblemKind("MR", "Material Rodante")).toBe("locomotiva");
    expect(emblemKind("CAL", "Cálculo I")).toBe("generico");
  });
});
