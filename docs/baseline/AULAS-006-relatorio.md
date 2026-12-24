# AULAS-006: aulas fora da função do servidor (2026-12-24)

## Problema
O deploy de f3694be falhou na Vercel: a função `[locale]/aulas` chegou a 260,92 MB (limite de 250 MB).
A página lê `public/aulas/aulas.json` do disco, e o rastreamento de arquivos do Next incluía junto todos
os HTMLs das aulas (55 aulas, 214 MB). Cada aula nova aumentava a função.

## Correção
- `next.config.ts`: `outputFileTracingExcludes` tira `public/aulas/**/*.html` de todas as funções. As
  aulas continuam publicadas como arquivos estáticos, nas mesmas URLs.
- A conferência "o HTML desta aula existe?" saiu da página (`readLessons`) e foi para o prebuild
  (`splitIndex` em `scripts/puxar-aulas.mjs`). Na função os HTMLs não existem mais: se a página fosse
  refeita no servidor, a conferência antiga esvaziaria a lista sem dar erro.

## Verificação
- Build local com as 55 aulas reais: a função `/aulas` ficou com 2,6 MB (`aulas.json` incluído), nenhum
  HTML de aula em nenhuma função, e a página gerada lista as 55 aulas. A maior função é a `/og`, 7,2 MB.
- 313 testes unitários, ESLint dos arquivos alterados e o TypeScript do build sem erros.
