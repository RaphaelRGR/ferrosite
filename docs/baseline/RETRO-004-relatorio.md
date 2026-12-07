# RETRO-004: Retrospectiva pronta para apresentar à banca (2026-12-05)

## Pedido
"Dá um grau nela com os dados, mostra uma retrospectiva legal no site para a gente poder apresentar."
Também: melhorar o trem, o "2026" cortado na Home e números que não fazem sentido para a banca
("8 experiências").

## O que mudou
- **Números para a banca**: saíram "experiências" e "fotos" soltos; entram visitas técnicas,
  palestras, participantes, empresas do setor envolvidas, cidades e regiões visitadas, marcos e
  projetos. Nota: "números contados a partir dos registros do curso em {ano}".
- **Ritmo do ano** (`RetroRhythm`): uma barra por mês, atividades (laranja) e marcos com data
  (amarelo); meses de pico em destaque. `monthActivity()` conta no fuso do curso.
- **Mapa** (`RetroMap`): Sul e Sudeste com litoral, divisas e rotas curvas a partir de Joinville,
  desenhadas na entrada. Coordenadas no `GAZETTEER` de `lib/content/places.ts`; viagens da
  coordenação (marcos do tipo `viagem`) entram por `withTrips()` (linha tracejada amarela).
  Quilometragem: estimativa em linha reta, ida e volta (`roundTripKm`).
- **Apresentação** em tela cheia (Esc sai, ✕ nos controles): capa com colunas de fotos, números
  grandes com foto, ritmo, mapa, marcos (4 por slide, sem cortar texto), capítulos em tela cheia,
  mural de fotos, projetos, vídeo e encerramento com o trem.
- **Trem** redesenhado: rodas com raios, bielas, passageiros, farol com facho, linhas de velocidade e
  fumaça. **"2026"** da Home e da página não corta mais (sem espaçamento negativo, tamanho limitado
  pela largura).
- Dados (nuvem): marco do Fundo Catarina reescrito (Cavalos de Ferro entre as poucas propostas da
  UFSC Joinville selecionadas após pitch; resultado pendente).

## Validação
typecheck, eslint (arquivos alterados), vitest (282 testes), build strict. Verificado no navegador
em 1280×800, 1024×768 e 375×812.

## Ajustes após o teste visual (2026-12-06)
- Trem maior na Home e nos encerramentos (página e apresentação), cruzando a tela inteira.
- Números da apresentação: blocos mais altos no telão; no celular, 2 por linha.
- Botão de tela cheia some no celular (a regra `.retro-btn` anulava o `hidden` do Tailwind e empurrava o ✕ para fora).
- Marco do Fundo Catarina ganhou capa (foto do robô da Cavalos de Ferro).
- Código SIGPEX tirado do texto publicado da palestra da Lanfranco (resumo e corpo).
- Retrospectiva 2025 escondida: `FIRST_RETRO_YEAR = 2026` vale também para marcos; /curso/retrospectiva/2025 dá 404 e o ano some dos links.

## Representação e revisão visual (2026-12-06)
- Novos marcos (tipo viagem): Reunião do IQF (data e local a confirmar), X Brasil nos Trilhos (Brasília, 18/11, ANTF) e 55ª Reunião do GPAA (Belo Horizonte, 25 a 27/11). "Viagens da coordenação" agora cita Curitiba, São Paulo, Brasília e Belo Horizonte. Fontes no `source_note`.
- Slide próprio "O curso pelo setor ferroviário" com esses marcos (saem das páginas de marcos).
- Mapa com recorte automático: amplia quando há parada fora do Sul; litoral até a Bahia, textos e traços escalados.
- Projetos com ícone próprio (`projects/ProjectIcon.tsx`, por slug; categoria como reserva), categoria e descrição, sem cartaz em degradê.
- Visual mais sóbrio: sem selo amarelo com estrela na capa, ícones dos marcos sem degradê (cor só no traço), capítulos com "Palestra · 1 de 8" no lugar de "Estação N".

## Adendo (06/12/2026): Feira de Cursos e Cavalos de Ferro 26.1

- Marcos publicados (tipo `evento`, com foto): "Cavalos de Ferro da turma 26.1" (junho; data exata não informada, `happened_on` vazio) e "O curso na 4ª Feira de Cursos da UFSC Joinville" (16/09/2026, CTJ; números da Notícias da UFSC).
- O marco de 02/12 passou a se chamar "Cavalos de Ferro da turma 26.2".
- Fotos enviadas por Raphael subiram para `conteudos/retrospectiva-2026` no Drive institucional e foram cadastradas como `file_asset` públicas e verificadas (alt sem nomes).

## Adendo (07/12/2026): revisão final, vídeo e Instagram

- Slide 2 da apresentação: vídeo "Retrospectiva 2026" do canal do curso (`RETRO_VIDEOS` em `src/content/videos.ts`), player só no clique (youtube-nocookie); nenhum slide foi retirado. O "Começar" da capa leva a ele.
- "O curso no Instagram" (slide e seção da página): números dos resumos mensais do Instagram em `src/content/social.ts` (capturas enviadas por Raphael). Abril, junho e julho sem resumo aparecem como "sem dado"; nada estimado. Teste em `tests/unit/social.test.ts`.
- Revisão: mural e capa só com fotos de acontecimento (marcos de ensino/projeto têm cartaz ou arte); cartões de projetos cabem acima da barra em telas de notebook; plural de "atividade/marco" no ritmo do ano.
- Banco: "Cavalos de Ferro da turma 26.2" voltou a rascunho (repetia a experiência do mesmo dia); local das palestras normalizado para "Sala de Cinema (U116), Bloco U".
- Pendente: imagens dos FerroCards e dos posts do Instagram (chegaram só como visualização no chat, não como arquivo); data exata do Cavalos de Ferro 26.1; erro "Ferroriária" na carta FC-000.

## Adendo 07/12: FerroCards

- Slide "FerroCards: o curso em cartas" (depois dos projetos, antes do Instagram) e seção equivalente na página da retrospectiva 2026: leque com as 5 cartas do primeiro lote (FC-000, FC-001, FC-002, FC-003, FC-2026) sobre o verso; no celular, fileira com rolagem lateral.
- Imagens estáticas em `public/ferrocards/` (600×1050, WebP, até 200 KB), tipadas em `src/content/ferrocards.ts`. A FC-000 entra como foi impressa ("Ferroriária"), por decisão da coordenação.
- Originais no Drive institucional em `projetos/ferrocards/cartas-lote-2026`, registrados como `file_asset` públicos e ligados ao projeto FerroCards como galeria (posições 1 a 6).
- Texto PT/EN: projeto de integração entre estudantes e empresas, dados técnicos reais em cada carta, jogos como próximo passo.
