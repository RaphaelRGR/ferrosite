# AULAS-003: catálogo de disciplinas, emblemas novos e trem do topo (2026-12-10)

## Pedido
Melhorar o emblema da Via Permanente e deixá-lo mais animado; criar o de Locomotivas ao lado "para a gente
ver"; usar as grades 2025 e 2016 para criar os cartões das disciplinas próprias do curso; pôr no topo as
básicas (Cálculo 1 e 2, Física 1, 2 e 3); refazer o trem que anda no topo da página ("muito tosquinho").
Do chat das aulas: as fontes agora vêm embutidas nas aulas, então sair do Google Fonts na CSP de `/aulas/`.

## O que mudou
- **Catálogo** (`src/content/lesson-catalog.ts`): 17 disciplinas em dois grupos.
  - Ciclo básico: Cálculo Diferencial e Integral I e II, Física I, II e III.
  - Disciplinas do curso: Introdução, Via Permanente, Locomotivas, Vagões, Dinâmica, Roda e Suspensão,
    Comunicação e Sinalização, Operação, Tração Elétrica, Manutenção I e II, Investigação e Prevenção de Acidentes.
  - Os nomes **não** são escritos à mão: vêm das grades oficiais pelo código (2025 primeiro, 2016 quando
    o código muda). O cartão mostra o código e a fase ("5ª fase", ou "6ª fase (2025) · 7ª fase (2016)").
  - Disciplina sem aula publicada aparece como "Aulas em breve" (anima, mas não abre). As com aula vêm
    primeiro. A disciplina do `aulas.json` casa com o catálogo pelo nome (sem acento ou caixa) ou pela
    sigla igual à chave (`VP` → `vp`, mantendo o link `#vp`); sem par, entra no fim do grupo do curso
    com a placa genérica.
  - Gestão de Empreendimentos Ferroviários (só na grade 2016, sem par na 2025) ficou fora para fechar a
    grade em 3 linhas de 4; o emblema dela já existe (`gestao`) e volta com uma linha no catálogo.
- **Emblemas** (`DisciplineEmblem.tsx`), 18 desenhos em camadas, fundo tingido por família (matemática
  azul, física roxa, via terra, material rodante laranja, sistemas verde, manutenção e operação amarelo):
  - Via Permanente refeita em perspectiva: plataforma, lastro com pedras, **seis dormentes caindo um a
    um**, trilhos e fixações; na explosão as camadas se afastam de baixo para cima.
  - Locomotivas: diesel com rodeiros, chassi, capô com venezianas, cabine, teto e farol aceso.
  - Cálculo I (curva, tangente e f′(x)), Cálculo II (somas de Riemann e ∫), Física I (plano inclinado,
    forças, F=ma), Física II (mola, massa, onda e termômetro), Física III (ímã, campo e faísca), e um
    para cada disciplina do curso.
  - O momento da explosão é calculado por emblema (logo depois da última camada cair), 70 ms entre camadas.
- **Trem do topo** (`HeroTrain.tsx` + `hero-train.css`): composição de carga com locomotiva nas duas
  pontas e três vagões plataforma com contêineres. Atravessa para a direita, para fora da tela, e volta
  para a esquerda (a locomotiva de trás passa a liderar), com aceleração e frenagem suaves; rodas girando
  no sentido do movimento, farol aceso só na ponta que lidera e um leve balanço da caixa. Via com trilho,
  dormentes e lastro. Movimento reduzido: o trem fica parado. Substitui o `Locomotive` só nesta página.
- **CSP de `/aulas/`** (`next.config.ts`): saíram `fonts.googleapis.com` e `fonts.gstatic.com`
  (`style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`). Conferido antes que as duas aulas em
  produção não citam mais esses endereços.

## Para uma disciplina nova
Aula de disciplina do catálogo: entra sozinha e o cartão passa de "Aulas em breve" a abrir as aulas.
Disciplina fora do catálogo: aparece com a placa genérica; para dar desenho e grupo, uma linha em
`LESSON_CATALOG` (código da grade) e, se for um desenho novo, uma função em `DisciplineEmblem.tsx`.

## Validação
- `tsc`, `eslint` (arquivos alterados), `npm test` (312, com testes do catálogo: nomes das grades, limpeza
  de marcas do PDF, casamento por nome/sigla, tom de todo emblema), `npm run build`.
- No navegador (dev): os dois grupos em 1280 px (básico numa linha de 5, curso em 3 linhas de 4) e no
  celular; quadros da Via Permanente congelados em 330 ms (dormentes caindo) e 1060 ms (explosão); `#vp`
  abre as duas aulas; EN com "Foundation courses" e "Semester 5"; sem erros no console; trem conferido
  parado no meio da tela (as duas locomotivas, vagões e rodas sobre o trilho).
- e2e só leitura contra o build local (`next start`): smoke, axe e i18n de `/pt/aulas` e `/en/aulas`, 9/9;
  cabeçalho de `/aulas/aulas.json` com a CSP sem Google Fonts.

## Ajuste: disciplinas do curso pela fase da grade 2025
Pedido do usuário depois da entrega: as disciplinas do curso seguem a fase da grade 2025, da 1ª em diante
(Introdução, Via Permanente, Locomotivas, Vagões... até Investigação de Acidentes), sem pôr na frente as que
já têm aula. O ciclo básico ficou como estava. Ordem feita em `resolveCatalog` e coberta por teste.

## Ajuste (2026-12-23): Cálculo 1 no cartão certo
O repositório das aulas publicou "Cálculo 1" (sigla C1), e a grade chama a disciplina de "Cálculo
Diferencial e Integral I": o site não casava os nomes e mostrava um cartão genérico no fim da página.
`findCatalogEntry` agora aceita também o nome curto igual à chave do catálogo ("Cálculo 1" → `calculo-1`),
o que já cobre Cálculo 2 e Física 1, 2 e 3. O "Como funciona" passou a dizer 3 a 8 MB por aula.

## Conferência e ajuste (2026-12-23): 26 aulas no ar
Site igual ao repositório: Cálculo 1 (12), Física 1 (6) e Via Permanente (8), cada uma no seu cartão; as 26
abertas uma a uma em produção, com 3D e sem erro. A Introdução, ainda não enviada, usa o nome "Introdução à
Engenharia Ferroviária" (sem "e Metroviária"): `findCatalogEntry` passou a aceitar o começo do nome oficial
quando só uma disciplina começa assim, para ela já entrar no cartão certo.
No painel, disciplina com 3 blocos (Cálculo 1) usa 3 colunas em telas largas, sem buraco ao lado do último.
