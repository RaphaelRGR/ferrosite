/** Caminhos da Retrospectiva, que mora dentro do Curso (RETRO-002). Sem prefixo de idioma. */
export const retroPaths = {
  hub: "/curso/retrospectiva",
  year: (y: number) => `/curso/retrospectiva/${y}`,
  deck: (y: number) => `/curso/retrospectiva/${y}/apresentacao`,
};
