# FLOW-004: fluxograma de toque direto, cores por estado e celular

Data: 2026-12-07 · Depende de FLOW-003 (progresso do aluno)

## Pedido

O usuário pediu que o marcador redondo no canto do card deixasse de ser o jeito de marcar.
Agora tocar na disciplina já marca. As cores pedidas:

- **verde**: cursada;
- **azul**: o que pode cursar (com destaque para o que acabou de ser liberado);
- **vermelho**: trancada que o aluno tocou;
- **amarelo**: o que falta para ela.

Também pediu um fluxograma bem distribuído no celular, para o aluno montar a grade, e uma
revisão geral do funcionamento.

## O que mudou

### Interação

- **Tocar no card marca ou desmarca** como cursada. Em todo card, o botão (i) abre os
  detalhes (ementa, pré-requisitos, dependentes).
- **Trancada tocada**: o card fica vermelho, e todo o caminho que falta (pré-requisitos
  transitivos ainda não cursados, inclusive alternativas) fica amarelo. No desktop, linhas
  amarelas ligam o caminho. A barra de aviso diz o que falta e oferece "Marcar com os
  pré-requisitos", "Ir para o que falta" (útil no celular) e "Detalhes". Tocar de novo limpa.
- **Marcou**: as disciplinas liberadas por ela ficam com anel azul e o rótulo "Liberada
  agora", com linhas azuis no desktop. A barra lista o que foi liberado e tem "Desfazer".
- **Desmarcou**: se havia disciplinas marcadas que dependiam dela, a barra avisa e oferece
  "Desmarcar também". Isso corrige uma falha da revisão: antes ficavam marcadas sem aviso.
- **Desfazer** vale para marcar, desmarcar, marcar em lote e "Zerar progresso".
- **Teclado**: setas movem; Enter ou Espaço marca; I ou Shift+Enter abre detalhes; Escape limpa.
- **Hover (só mouse)**: linhas para os pré-requisitos e os dependentes diretos. No toque, o
  "hover" emulado não prende mais linhas na tela (`pointerType`).

### Celular (< 640 px)

- As fases ficam **empilhadas**, com os cards em **duas colunas**. Antes, o grafo rolava
  para o lado e havia o aviso "use a lista".
- Cabeçalho de fase fixo com contador ("1/7"). A faixa de fases leva a cada uma, e a fase
  completa fica verde.
- A barra de aviso fica fixa no pé da tela só quando há algo a dizer, compacta, com botões
  que quebram linha.
- Sem rolagem lateral na página (verificado a 390 px). Zoom e linhas só aparecem a partir de 640 px.

### Painel e legenda

- A legenda de cores (pode cursar, cursada, falta pré-requisito, tocada sem pré-requisito,
  o que falta) fica logo acima do fluxograma.
- Categoria virou um ponto colorido ao lado do código, para não competir com as cores de estado.
- "Meu progresso": "Optativas fora da lista" e "Zerar progresso" foram para "Mais opções".

### Revisão geral (o que foi conferido)

- Liberação por pré-requisito, alternativas, carga mínima e códigos de outra matriz (testes unitários).
- Linhas: o cálculo de posição passou a somar os offsets até o quadro. Com o invólucro
  novo de cada card, as linhas saíam do lugar errado.
- Acessibilidade: sem esmaecer os outros cards (derrubaria o contraste). O status vai no
  nome acessível de cada card, a barra é `aria-live` e o axe não acusa violações sérias.
- O painel de progresso deixou de anunciar a cada toque (o aviso duplicava).

## Validação

- Unitários: 297 (2 novos: caminho amarelo `neededFor`, `unlockedBy` e `doneDependents`).
- `tests/e2e/flowchart.spec.ts` reescrito (10) + `dialog.spec.ts` (2): 12 passaram contra o
  `next dev` local. São specs só de leitura, porque o progresso fica no navegador. A suíte
  oficial (`npm run test:e2e`) não roda porque o `.env.test.local` está incompleto
  (pendência do projeto Supabase de testes).
- typecheck, eslint dos arquivos alterados, build.
