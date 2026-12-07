/**
 * Instagram do curso (@engferroviaria.ufsc), mantido pelo Comunica Ferro. Números copiados dos resumos
 * mensais do Instagram (capturas enviadas por Raphael em 2026-12-06), sem estimar o que falta:
 * mês sem resumo fica `null` e o gráfico mostra "sem dado".
 * - `views`: visualizações de reels e posts no mês (o resumo arredonda: "6,3 mil" = 6300).
 * - `nonFollowers`: % das visualizações vindas de quem não segue o perfil.
 * - `followers`: seguidores no fim do mês. Abril (577) e julho (586) saem da diferença informada no
 *   resumo do mês seguinte ("+12 em relação a abril", "+14 em relação a julho"); não são estimativa.
 */
export interface SocialMonth {
  month: number;
  views: number | null;
  nonFollowers: number | null;
  followers: number | null;
}

export interface SocialYear {
  handle: string;
  url: string;
  /** seguidores no fim do ano anterior (543 em janeiro, "+21 em relação a dezembro") */
  startFollowers: number;
  /** perfil no dia da captura */
  followers: number;
  posts: number;
  asOf: string;
  months: SocialMonth[];
}

export const INSTAGRAM: Readonly<Record<number, SocialYear>> = {
  2026: {
    handle: "engferroviaria.ufsc",
    url: "https://www.instagram.com/engferroviaria.ufsc/",
    startFollowers: 522,
    followers: 702,
    posts: 58,
    asOf: "2026-12-06",
    months: [
      { month: 1, views: 6300, nonFollowers: 64, followers: 543 },
      { month: 2, views: 3000, nonFollowers: 51, followers: 550 },
      { month: 3, views: 3200, nonFollowers: 55, followers: 559 },
      { month: 4, views: null, nonFollowers: null, followers: 577 },
      { month: 5, views: 7200, nonFollowers: 51, followers: 589 },
      { month: 6, views: null, nonFollowers: null, followers: null },
      { month: 7, views: null, nonFollowers: null, followers: 586 },
      { month: 8, views: 4200, nonFollowers: 46, followers: 600 },
      { month: 9, views: 12000, nonFollowers: 68, followers: 672 },
      { month: 10, views: 6100, nonFollowers: 81, followers: 690 },
      { month: 11, views: 3700, nonFollowers: 45, followers: 700 },
    ],
  },
};

/** Soma só os meses com resumo (o total é "pelo menos"). */
export function socialTotals(y: SocialYear) {
  const known = y.months.filter((m) => m.views !== null);
  const views = known.reduce((s, m) => s + (m.views ?? 0), 0);
  const peak = known.reduce<SocialMonth | null>((best, m) => (best === null || (m.views ?? 0) > (best.views ?? 0) ? m : best), null);
  const reach = y.months.reduce<SocialMonth | null>((best, m) => (m.nonFollowers !== null && (best === null || m.nonFollowers > (best.nonFollowers ?? 0)) ? m : best), null);
  return { views, peak, reach, gained: y.followers - y.startFollowers };
}
