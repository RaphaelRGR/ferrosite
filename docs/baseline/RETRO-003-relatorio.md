# RETRO-003: Retrospectiva no topo do site, trem novo e "Por onde passamos"

Data: 2026-12-05. Pedido: retrospectiva "muito bacana", com o logo do curso, os lugares e as empresas do ano,
um trem mais bonito e laranja, transições animadas e a Retrospectiva 2026 em primeiro lugar no site.

## O que mudou

- **Home**: a primeira dobra agora é a Retrospectiva do ano (`components/public/home/HomeRetroBanner.tsx`):
  faixa escura com o logo, o ano grande, fotos do ano em leque, números (experiências, visitas, marcos,
  empresas), as paradas do ano e o trem passando. Só aparece se o ano tem retrospectiva publicada; em
  janeiro mostra a do ano que acabou. O título "Engenharia Ferroviária & Metroviária" segue logo abaixo.
- **Trem do curso** (`components/public/motion/Locomotive.tsx` + `locomotive.css`): locomotiva laranja com a
  faixa e o farol amarelos do logo, vagões opcionais (`cars`), rodas girando, balanço leve e farol pulsando.
  Cores próprias, iguais em fundo claro e escuro. Vale para o site inteiro (rodapé, easter egg, cartões sem foto).
- **Por onde passamos** (`retrospective/RetroRoute.tsx`, `lib/content/places.ts`): cidades do ano como estações
  de metrô (Joinville como casa do curso), empresas de cada parada, o trem andando pela linha com a rolagem e
  a parede das empresas rolando. Também virou slide da apresentação.
  Regra: cidade = último trecho do local publicado; empresa = citada no título ou no resumo publicado
  (lista em `KNOWN_ORGS`). Nada inventado; experiência sem local não vira parada.
- **Logo do curso** na capa, na faixa das paradas e no encerramento da página (`BrandLogo onDark` para faixa escura).
- **Movimento**: cortina laranja de abertura com o ano e o trem; na apresentação, cada troca de slide passa
  uma faixa laranja com o trem e o slide novo se abre atrás dela (no sentido contrário ao voltar).
  Tudo desliga com `prefers-reduced-motion`.

## Dados (produção)

- Experiência "Cavalos de Ferro 2026: competição dos calouros" publicada pelo Portal com 36 fotos (autorização
  dada no chat em 02/12) e capa `20261202_094947.jpg`.
- Marcos de 2026 publicados: Fundo Catarina (selecionado, resultado final pendente), Mais empresas perto do
  curso, Portfólio dos laboratórios, FerroCards, Site no ar, Cavalos de Ferro com os calouros (com capa).
- Continuam rascunho: "Viagens da coordenação" (`[CONTEÚDO PENDENTE]`) e "Proposta do Ferrovia nas Escolas 2027".

## Pendências

- Logos oficiais das empresas não estão no repositório: as empresas aparecem como letreiros com o nome.
  Usar os logos de verdade depende de autorização de cada empresa.
- Destinos e datas das viagens da coordenação; datas da seleção do Fundo Catarina e do lançamento do site.

## Validação

`npm run typecheck`, `npm test` (279 testes, inclui `tests/unit/places.test.ts`), eslint nos arquivos alterados,
`next build` em modo strict; conferência visual no desktop e no celular (Home, página e apresentação).
