import { describe, expect, it } from "vitest";
import { INSTAGRAM, socialTotals } from "@/content/social";

describe("Instagram do curso (Retrospectiva)", () => {
  const y = INSTAGRAM[2026];

  it("soma só os meses com resumo e acha pico e alcance", () => {
    const t = socialTotals(y);
    expect(t.views).toBe(45_700);
    expect(t.peak?.month).toBe(9);
    expect(t.reach).toMatchObject({ month: 10, nonFollowers: 81 });
    expect(t.gained).toBe(180);
  });

  it("não inventa mês: sem resumo fica null", () => {
    expect(y.months.filter((m) => m.views === null).map((m) => m.month)).toEqual([4, 6, 7]);
  });

  it("seguidores nunca passam do número atual do perfil", () => {
    for (const m of y.months) if (m.followers !== null) expect(m.followers).toBeLessThanOrEqual(y.followers);
  });
});
