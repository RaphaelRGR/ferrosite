/**
 * Shorts institucionais do curso no YouTube (links enviados pela coordenação em
 * 2026-09-22). Só o id do vídeo fica aqui; título e canal vêm do oEmbed do
 * YouTube em tempo de renderização (nada inventado). Ordem sem significado:
 * o site sorteia a cada visita.
 */
export const COURSE_SHORTS: readonly string[] = [
  "EoQuHTN9h1s",
  "PuzAmrVGh0g",
  "6JvypmSFZGU",
  "N_ijI8yyBSw",
  "dswCbuMM-oQ",
  "3SI-y_v-O7w",
  "5-_OWnIVwc4",
  "pWpGRzNzHWg",
  "VwSLYdPWg3U",
  "KZbAQdSiAZ8",
  // visita à RUMO em Araucária (23/09/2026), link do relatório oficial da visita; canal do curso (oEmbed)
  "gkah4waIi-Q",
];

/**
 * Vídeo da retrospectiva de cada ano (canal do curso no YouTube), aberto logo depois da capa da apresentação.
 * 2026: enviado por Raphael em 2026-12-07 ("Retrospectiva 2026 - Engenharia Ferroviaria e Metroviaria UFSC").
 */
export const RETRO_VIDEOS: Readonly<Record<number, string>> = {
  2026: "jaREWsJQrLQ",
};
