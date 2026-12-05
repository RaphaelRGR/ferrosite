# FLOW-003: progresso do aluno e sugestão de matrícula no fluxograma

Data: 2026-12-05 · Depende de FLOW-001/002 (fonte canônica e explorador)

## Pedido

Deixar o fluxograma da página Curso útil para o aluno acompanhar o próprio curso:
marcar as disciplinas já cursadas, ver o que fica liberado, entender o que falta
nas trancadas, abrir a disciplina para ver o que ela ensina e receber uma sugestão
de matrícula para o próximo semestre, incluindo optativas.
Referência citada pelo usuário: fluxograma.servercontrol.dev.br (cursada / liberada /
pré-requisito / dependente, "Zerar progresso").

## O que mudou

### Dados (gerados do PDF, nunca à mão)

`scripts/curriculum_from_pdf.py` passou a extrair:

- **Pré CH** (carga mínima cursada para matricular): `minHours` e `minHoursScope`
  (`"mandatory"` quando o PDF marca "Ob"). Ex.: 2025 Estágio 3942 h/a, PFC 2592 h/a,
  Gestão e Organização 1400 h/a; 2016 Estágio 3456 h/a; 2012 várias com 1458/1746 h/a.
- **Horas de optativas exigidas** (`optativeHours`): 2025 = 108 h/a; 2016 = 180 h/a;
  2012 = `null` (o PDF não informa).

Correções de extração que apareceram no caminho (só texto; cargas, fases e
pré-requisitos idênticos aos de antes, conferido campo a campo):

- 18 nomes tinham o "Pré CH" colado ("Processo de Fabricação 1458 hs");
- 12 nomes estavam cortados na quebra de linha ("Introdução à Engenharia Ferroviária e");
- 6 ementas terminavam com resto de pré-requisito ("... ehEMB5535 ehEMB5542").

### Lógica (pura, testada)

`src/lib/curriculum/progress.ts`:

- `statusOf`: cursada / liberada / falta pré-requisito, considerando `pre`, grupos
  `preAny` (basta uma), carga mínima e códigos de outra matriz (não bloqueiam; viram aviso);
- `missingFor`: o que falta, para mostrar ao aluno;
- `withPrerequisites`: "Marcar com os pré-requisitos" (a cadeia inteira que falta);
- slots "Optativa Obrigatória N" (2016) não se marcam: enchem com as horas de optativas;
- `recommend`: sugestão do próximo semestre dentro de um teto de aulas semanais
  (16/20/24/28; o PDF admite de 16 a 28). Ordem: pendências de fases anteriores,
  depois a fase em curso, depois caminho crítico (cadeia de dependentes mais longa)
  e quantas destrava. Atividades Complementares/de Extensão ficam fora (são
  acumuladas). Optativas entram quando faltam horas e já é hora (fase do 1º slot
  em 2016; 6ª fase em diante nas demais) ou quando sobra espaço. Mostra também o que
  fica liberado se o aluno passar em tudo e quem só espera carga mínima.

`src/lib/curriculum/progress-store.ts`: progresso salvo **só no navegador**
(`localStorage`, uma chave por matriz, valores validados ao ler). Nada vai para o
servidor: o site público continua sem coletar dados pessoais.
`useSyncExternalStore`, então o HTML do servidor é sempre "vazio" e não há erro de hidratação.

### Interface

- **Meu progresso** (`ProgressPanel`): barra e contagens (obrigatórias, h/a, optativas,
  liberadas), "Já cursei tudo até a Nª fase → Marcar", horas de optativas fora do rol,
  "Zerar progresso" com confirmação.
- **Cards**: marcador redondo no canto (vazio = liberada, check verde = cursada,
  cadeado = falta pré-requisito). Clicar no cadeado seleciona a disciplina, desenha os
  pré-requisitos e mostra "Para liberar, falta: ..." com o botão "Marcar com os
  pré-requisitos". Espaço marca pelo teclado. Clicar no card continua selecionando
  (2º clique abre detalhes).
- **Lista**: o mesmo marcador e o status por linha (melhor no celular).
- **Detalhes da disciplina**: status e ação no topo, "O que você vai aprender (ementa
  oficial)", pré-requisitos já cursados com ✓, carga mínima e códigos de outra matriz.
- **Sugestão para o próximo semestre** (`NextSemester`): cards com o motivo
  ("Pendente da 3ª fase", "Libera 4 disciplinas", "Optativa · faltam 72 h/a"), totais,
  "Se for aprovado em todas, libera:", avisos de carga mínima e de optativas, e o
  lembrete de conferir turmas no CAGR e falar com a coordenação.

Textos PT e EN com chaves próprias; nenhum travessão no texto visível.

## Validação

- `tests/unit/curriculum-progress.test.ts` (13): dados do PDF, liberação, carga mínima,
  marcar com pré-requisitos, slots de optativa, sugestão (calouro, nunca trancada ou acima
  da carga, prioridade de pendência, optativas, o que destrava, tudo cursado) e
  armazenamento robusto a lixo.
- `npm test` (273), `npm run typecheck`, eslint nos arquivos alterados, `npm run build`.
- Navegador (Playwright contra `next dev`, só leitura): marcar Cálculo I libera Cálculo II;
  cadeado mostra o que falta; "até a 4ª fase" marca 26 obrigatórias e estima a 5ª fase;
  progresso sobrevive ao recarregar; sem erros de console/hidratação; lista no celular (390 px).

## Limites conhecidos

- A sugestão não conhece a oferta real de turmas nem choques de horário (não há fonte pública).
- 2016: a regra de distribuir as optativas entre os blocos I a IV não é verificada (só o total de 180 h/a).
- 2025: a exigência de 450 h/a de extensão não entra no cálculo.
- 2025 EMB5557: o PDF cita EMB5044 numa linha que o extrator não lê como pré-requisito;
  como EMB5044 não é da grade 2025, o efeito prático é nenhum (a carga mínima de 2592 h/a vale).
- 2012 continua com pré-requisitos legados sem fonte (aviso já exibido).
