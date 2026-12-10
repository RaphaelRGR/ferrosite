# AULAS-002: página Aulas com emblemas animados por disciplina (2026-12-10)

## Pedido
"Tá muito simples": um emblema por curso (Via Permanente, depois Locomotivas e outros), organizado,
bonito e animado. Ao passar o mouse, o ícone da via se monta peça por peça, "explode" rápido e volta ao
tamanho original; ao clicar, as aulas aparecem embaixo, em ordem, com o título de cada uma.

## O que mudou
- **Topo**: título grande, rótulo "Aprender ferrovia, peça por peça", contagem de disciplinas e aulas,
  quadro "Como funciona" em 3 passos e uma faixa de trilho com o trem do curso atravessando.
  O passo 3 cita o botão "← Aulas" que o repositório das aulas pôs dentro da aula (pedido daquele chat).
- **Cartões das disciplinas** (`components/public/lessons/LessonsExplorer.tsx`): emblema sobre fundo
  tingido com malha de "papel de projeto", sigla, número de aulas, blocos e "Ver as aulas".
- **Emblemas** (`DisciplineEmblem.tsx`), desenhados em camadas:
  - Via Permanente: seção transversal com subleito, sublastro, lastro, dormente, trilhos, fixações e
    rodeiro;
  - Locomotivas (também "material rodante" e "tração"): trilho, rodeiros, chassi, caixa, cabine, teto e farol;
  - qualquer outra disciplina: placa de estação com a sigla sobre um trecho de via.
  Ao passar o mouse ou focar pelo teclado (e ao tocar, no celular), as camadas caem de baixo para cima
  (75 ms entre elas), afastam-se do centro num estalo com o emblema crescendo 14 % e voltam: cerca de 1,1 s.
- **Painel das aulas**: o clique abre, logo abaixo da linha do cartão, os blocos com as aulas em ordem
  como estações de uma linha (trilho com dormentes, número da aula, título, tamanho e data, "Abrir aula →").
  A grade usa `grid-flow-row-dense`, então o painel fica sob o cartão clicado em qualquer largura.
  Esc ou ✕ fecham e devolvem o foco ao cartão; `#vp` no endereço abre a disciplina direto.
- Sem JavaScript, uma lista simples das aulas vai no `<noscript>`. Movimento reduzido: nada anima.

## Para uma disciplina nova
Entra sozinha pelo `aulas.json` com o emblema genérico (a sigla). Para um desenho próprio, acrescentar a
função em `DisciplineEmblem.tsx` e a regra em `emblemKind`.

## Validação
- `npm test` (309 com o novo teste de `emblemKind`), `tsc`, `eslint` dos arquivos alterados, `npm run build`.
- No navegador (dev, com um `aulas.json` local de teste com 4 disciplinas, depois restaurado): quadros da
  animação congelados em 300 ms (montando), 830 ms (explosão) e no fim (tamanho original); painel sob o
  cartão em 3 colunas (1280 px) e em 1 coluna (celular); clique, Tab, Esc e `#vp`.
- e2e só leitura contra o build local: smoke, axe e i18n de `/pt/aulas` e `/en/aulas`, 9/9.
