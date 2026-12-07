/**
 * FerroCards: primeiro lote impresso em 2026 (cartas enviadas por Raphael em 2026-12-07). As imagens ficam em
 * `public/ferrocards/` (arte final, como foi impressa: a FC-000 sai com "Ferroriária" por decisão da coordenação,
 * já estava impressa) e os originais no Drive do curso em `projetos/ferrocards/cartas-lote-2026`.
 */
export interface FerroCard {
  code: string;
  src: string;
  alt: { pt: string; en: string };
}

/** Na ordem do baralho; o verso (capa padrão) fica por baixo do leque. */
export const FERROCARDS_BACK: FerroCard = { code: "verso", src: "/ferrocards/fc-verso.webp", alt: { pt: "Verso das cartas FerroCards", en: "Back of the FerroCards" } };

export const FERROCARDS: readonly FerroCard[] = [
  { code: "FC-000", src: "/ferrocards/fc-000.webp", alt: { pt: "Carta FC-000: o curso de Engenharia Ferroviária e Metroviária da UFSC Joinville", en: "Card FC-000: the Railway and Metro Engineering programme at UFSC Joinville" } },
  { code: "FC-001", src: "/ferrocards/fc-001.webp", alt: { pt: "Carta FC-001: locomotiva EMD GL12 da FTC", en: "Card FC-001: FTC EMD GL12 locomotive" } },
  { code: "FC-002", src: "/ferrocards/fc-002.webp", alt: { pt: "Carta FC-002: locomotiva GE C30-7 da Rumo", en: "Card FC-002: Rumo GE C30-7 locomotive" } },
  { code: "FC-003", src: "/ferrocards/fc-003.webp", alt: { pt: "Carta FC-003: vagão hopper HPT da Rumo", en: "Card FC-003: Rumo HPT hopper wagon" } },
  { code: "FC-2026", src: "/ferrocards/fc-2026.webp", alt: { pt: "Carta FC-2026: fotos do ano do curso", en: "Card FC-2026: photos from the programme year" } },
];

/** Ano do lote exibido na Retrospectiva. */
export const FERROCARDS_YEAR = 2026;
