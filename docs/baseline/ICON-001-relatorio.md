# ICON-001: ícone do site com a logo do curso (2026-12-10)

## Pedido
No Google (e na aba do navegador) aparecia o ícone padrão do Next/Vercel: trocar pela logo do curso.

## O que mudou
- `src/app/favicon.ico` era o arquivo padrão criado com o projeto. Agora o ícone é o quadrado vermelho da
  logo oficial (`public/brand/efm-logo-lockup.png`), sem o texto, que some em tamanho pequeno.
- Arquivos no padrão do App Router (o Next gera os `<link>` sozinho, no site e no Portal):
  `favicon.ico` (16, 32 e 48 px), `icon.png` (256 px, transparente) e `apple-icon.png` (180 px, fundo
  branco, para a tela inicial do iPhone).
- Gerados por `scripts/gerar-icones.mjs` (sharp, que já vem com o Next): rodar de novo só se a logo mudar.

## Observação
O Google atualiza o ícone do resultado quando volta a rastrear o site: pode levar de alguns dias a
semanas. Pedir nova indexação da página inicial no Search Console acelera.

## Validação
`eslint` do script; no navegador (dev), a página traz os três `<link>` de ícone e os três arquivos
respondem 200 com o tipo certo; o `proxy.ts` não intercepta `.ico`/`.png`.
