import { describe, expect, it } from "vitest";
import { allSubjects, CURRICULUMS } from "@/content/curriculums";
import { buildGraph } from "@/lib/curriculum/graph";
import {
  completedHours, doneDependents, isSlot, mandatorySubjects, missingFor, neededFor, recommend, requiredOptativeHours,
  slotFilled, statusOf, unlockedBy, withPrerequisites, type ProgressState,
} from "@/lib/curriculum/progress";
import { parseProgress } from "@/lib/curriculum/progress-store";

const c2025 = CURRICULUMS.find((c) => c.year === 2025)!;
const c2016 = CURRICULUMS.find((c) => c.year === 2016)!;
const c2012 = CURRICULUMS.find((c) => c.year === 2012)!;
const g2025 = buildGraph(c2025);
const g2016 = buildGraph(c2016);

const state = (done: string[] = [], extraOptativeHours = 0): ProgressState => ({ done: new Set(done), extraOptativeHours });
const upTo = (phase: number, c = c2025) =>
  c.phases.filter((p) => p.phase <= phase).flatMap((p) => p.subjects).filter((s) => !isSlot(s)).map((s) => s.id);

describe("progresso do aluno (FLOW-003)", () => {
  it("dados do PDF: horas de optativas e carga mínima (Pré CH)", () => {
    expect(c2025.optativeHours).toBe(108);
    expect(c2016.optativeHours).toBe(180);
    expect(c2012.optativeHours).toBeNull();
    expect(g2025.byId.get("EMB5599")).toMatchObject({ minHours: 3942, minHoursScope: "mandatory" });
    // Nenhum nome ficou com a carga mínima colada ("1458 hs").
    for (const c of CURRICULUMS) for (const s of allSubjects(c)) expect(s.name).not.toMatch(/\d+ hs/);
  });

  it("sem nada marcado, só fica liberado o que não tem pré-requisito", () => {
    const s = state();
    expect(statusOf(g2025, c2025, "EMB5001", s)).toBe("available"); // Cálculo I
    expect(statusOf(g2025, c2025, "EMB5029", s)).toBe("locked"); // Cálculo II
    expect(missingFor(g2025, c2025, "EMB5029", s).pre).toEqual(["EMB5001"]);
  });

  it("marcar o pré-requisito libera a dependente; marcada vira 'done'", () => {
    const s = state(["EMB5001"]);
    expect(statusOf(g2025, c2025, "EMB5001", s)).toBe("done");
    expect(statusOf(g2025, c2025, "EMB5029", s)).toBe("available");
    expect(statusOf(g2025, c2025, "EMB5022", s)).toBe("locked"); // exige EMB5001 e EMB5036
  });

  it("carga mínima bloqueia mesmo com pré-requisitos cumpridos (Pré CH só de obrigatórias)", () => {
    const s = state(upTo(4));
    const m = missingFor(g2025, c2025, "EMB5120", s); // Gestão e Organização: 1400 h
    expect(completedHours(c2025, s, "mandatory")).toBeGreaterThanOrEqual(1400);
    expect(m.hours).toBe(0);
    const early = missingFor(g2025, c2025, "EMB5120", state(upTo(2)));
    expect(early.hours).toBe(1400 - completedHours(c2025, state(upTo(2)), "mandatory"));
    expect(statusOf(g2025, c2025, "EMB5599", state(upTo(8)))).toBe("locked"); // estágio: 3942 h
  });

  it("marcar com pré-requisitos traz toda a cadeia que falta", () => {
    const ids = withPrerequisites(g2025, "EMB5544", state(["EMB5001"]));
    expect(ids).toEqual(expect.arrayContaining(["EMB5544", "EMB5535", "EMB5011", "EMB5048"]));
    expect(ids).not.toContain("EMB5001");
    const after = state(["EMB5001", ...ids]);
    for (const id of ids) expect(statusOf(g2025, c2025, id, state(["EMB5001", ...ids.filter((x) => x !== id)]))).toBe("available");
    expect(statusOf(g2025, c2025, "EMB5544", after)).toBe("done");
  });

  it("trancada tocada: o que falta (amarelo) é o caminho inteiro ainda não cursado", () => {
    const need = neededFor(g2025, "EMB5544", state(["EMB5001"]));
    expect(need).toEqual(new Set(withPrerequisites(g2025, "EMB5544", state(["EMB5001"])).filter((id) => id !== "EMB5544")));
    expect(need.has("EMB5001")).toBe(false); // já cursada não fica amarela
    expect(neededFor(g2025, "EMB5029", state(["EMB5001"])).size).toBe(0);
  });

  it("marcar mostra o que acabou de liberar (azul); desmarcar avisa quem dependia", () => {
    expect(unlockedBy(g2025, c2025, state(), ["EMB5001"])).toEqual(expect.arrayContaining(["EMB5029"]));
    expect(unlockedBy(g2025, c2025, state(), ["EMB5001"])).not.toContain("EMB5022"); // ainda falta EMB5036
    expect(unlockedBy(g2025, c2025, state(["EMB5036"]), ["EMB5001"])).toContain("EMB5022");
    expect(doneDependents(g2025, "EMB5001", state(["EMB5001", "EMB5029", "EMB5009"])).sort()).toEqual(["EMB5009", "EMB5029"]);
    expect(doneDependents(g2025, "EMB5001", state(["EMB5001"]))).toEqual([]);
  });

  it("slots de optativa (2016) enchem pelas horas de optativas, não por clique", () => {
    expect(requiredOptativeHours(c2016)).toBe(180);
    expect(slotFilled(c2016, state(), "OPT-1")).toBe(false);
    expect(slotFilled(c2016, state([], 45), "OPT-1")).toBe(true);
    expect(slotFilled(c2016, state([], 45), "OPT-2")).toBe(false);
    expect(statusOf(g2016, c2016, "OPT-4", state([], 180))).toBe("done");
  });

  describe("sugestão para o próximo semestre", () => {
    it("calouro: a sugestão começa pela 1ª fase inteira, dentro da carga escolhida", () => {
      const r = recommend(g2025, c2025, state(), { maxClasses: 28 });
      const first = c2025.phases[0].subjects.map((s) => s.id);
      expect(r.suggestions.slice(0, first.length).map((s) => s.id).sort()).toEqual([...first].sort());
      expect(r.totalClasses).toBeLessThanOrEqual(28);
      expect(r.nextPhase).toBe(1);
    });

    it("nunca sugere disciplina trancada, já cursada ou acima da carga", () => {
      for (const phase of [0, 2, 4, 6, 8]) {
        const s = state(upTo(phase));
        for (const max of [16, 24]) {
          const r = recommend(g2025, c2025, s, { maxClasses: max });
          expect(r.totalClasses).toBeLessThanOrEqual(max);
          for (const sug of r.suggestions) {
            expect(s.done.has(sug.id)).toBe(false);
            expect(statusOf(g2025, c2025, sug.id, s)).toBe("available");
          }
        }
      }
    });

    it("prioriza pendência de fase anterior", () => {
      const done = upTo(3).filter((id) => id !== "EMB5001" && id !== "EMB5029" && id !== "EMB5039");
      const r = recommend(g2025, c2025, state(done), { maxClasses: 24 });
      expect(r.suggestions[0].id).toBe("EMB5001");
      expect(r.suggestions[0].reasons[0]).toEqual({ type: "behind", phase: 1 });
    });

    it("inclui optativa quando faltam horas e já é hora (2025 a partir da 6ª fase)", () => {
      const r = recommend(g2025, c2025, state(upTo(7)), { maxClasses: 28 });
      expect(r.optativeRemaining).toBe(108);
      expect(r.suggestions.some((s) => s.kind === "optative")).toBe(true);
      const done = recommend(g2025, c2025, state(upTo(7), 108), { maxClasses: 28 });
      expect(done.suggestions.some((s) => s.kind === "optative")).toBe(false);
    });

    it("mostra o que destrava e quem espera carga mínima", () => {
      const r = recommend(g2025, c2025, state(upTo(1)), { maxClasses: 28 });
      expect(r.unlocksNext.length).toBeGreaterThan(0);
      const late = recommend(g2025, c2025, state(upTo(9).filter((id) => id !== "EMB5100")), { maxClasses: 28 });
      expect(late.waitingHours.map((w) => w.id)).toContain("EMB5599");
    });

    it("tudo cursado: sem pendências", () => {
      const all = mandatorySubjects(c2025).map((s) => s.id);
      const r = recommend(g2025, c2025, state(all, 108), { maxClasses: 28 });
      expect(r.currentPhase).toBeNull();
      expect(r.suggestions).toEqual([]);
    });
  });

  it("armazenamento: ignora lixo e valores fora da faixa", () => {
    expect(parseProgress(null).done).toEqual([]);
    expect(parseProgress("{nope").done).toEqual([]);
    const p = parseProgress(JSON.stringify({ done: ["EMB5001", "EMB5001", "<script>", 3], extraOptativeHours: -5, maxClasses: 99 }));
    expect(p).toEqual({ done: ["EMB5001"], extraOptativeHours: 0, maxClasses: 24 });
  });
});
