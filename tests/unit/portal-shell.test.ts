import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n/dictionaries";
import { isActivePath, portalNavItems, visibleNavItems } from "@/lib/portal/navigation";
import { initialHtmlTheme, parseTheme } from "@/lib/portal/theme";

describe("navegação do Portal", () => {
  const items = portalNavItems(getDictionary("pt").portal);

  it("só lista rotas existentes e rotuladas pelo catálogo", () => {
    expect(items.map((i) => i.href)).toEqual(["/portal", "/portal/coordenacao", "/portal/acoes", "/portal/projetos", "/portal/pessoas", "/portal/empresas", "/portal/desafios", "/portal/experiencias", "/portal/calendario", "/portal/retrospectiva", "/portal/conteudos", "/portal/arquivos", "/portal/relatorios", "/portal/configuracoes"]);
    for (const i of items) expect(i.label.length).toBeGreaterThan(0);
  });

  it("filtra por papel quando o item exige e mostra todos a contas ativas sem exigência", () => {
    // Pessoas exige admin/coordenação (11); os demais itens valem para qualquer conta ativa.
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/pessoas");
    expect(visibleNavItems(items, { global_role: "coordination" }).map((i) => i.href)).toContain("/portal/pessoas");
    expect(visibleNavItems(items, { global_role: "admin" }).map((i) => i.href)).toContain("/portal/pessoas");
    expect(visibleNavItems(items, { global_role: "advisor" }).map((i) => i.href)).toEqual(["/portal", "/portal/projetos", "/portal/desafios", "/portal/conteudos", "/portal/arquivos", "/portal/configuracoes"]);
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/coordenacao");
    expect(visibleNavItems(items, { global_role: "coordination" }).map((i) => i.href)).toContain("/portal/coordenacao");
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/acoes");
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/experiencias");
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/calendario");
    expect(visibleNavItems(items, { global_role: "member" }).map((i) => i.href)).not.toContain("/portal/retrospectiva");
    expect(visibleNavItems(items, null)).toHaveLength(items.length - 9);
  });

  it("para administração e coordenação o Início se chama Minha mesa", () => {
    const dict = getDictionary("pt").portal;
    expect(portalNavItems(dict, { overseer: true })[0]).toMatchObject({ href: "/portal", label: "Minha mesa" });
    expect(portalNavItems(dict)[0]).toMatchObject({ href: "/portal", label: "Início" });
  });

  it("marca o item ativo pelo prefixo, exceto o início que é exato", () => {
    expect(isActivePath("/portal", "/portal")).toBe(true);
    expect(isActivePath("/portal/projetos", "/portal")).toBe(false);
    expect(isActivePath("/portal/projetos/abc", "/portal/projetos")).toBe(true);
    expect(isActivePath("/portal/projetosx", "/portal/projetos")).toBe(false);
  });
});

describe("tema do Portal", () => {
  it("aceita só light/dark/system e cai em system", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("weird")).toBe("system");
    expect(parseTheme(undefined)).toBe("system");
  });
  it("system e light começam claros no servidor; dark começa escuro", () => {
    expect(initialHtmlTheme("system")).toBe("light");
    expect(initialHtmlTheme("dark")).toBe("dark");
  });
});
