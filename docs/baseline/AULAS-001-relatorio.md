# AULAS-001: aba "Aulas" com as aulas interativas do repositório aulas-ferroviaria (2026-12-10)

## Pedido
Uma aba "Aulas" no menu do site, com as disciplinas do curso (e, depois, as do ciclo básico).
Começa por Via Permanente. As aulas são HTMLs animados (3D, fotos, quiz) feitos em outro
repositório privado, `RaphaelRGR/aulas-ferroviaria`; o site só puxa e mostra. Aula nova ou
atualizada no GitHub aparece sozinha (deploy hook da Vercel).

## O que mudou
- **Prebuild** `scripts/puxar-aulas.mjs` (`"prebuild"` no `package.json`): baixa só `aulas.json`
  e `<DISCIPLINA>/aulas/*.html` para `public/aulas/`, pela API do GitHub (árvore + blobs), sem git
  nem shell: nomes com espaço e acento não passam por linha de comando. Baixa em `.aulas-download/`
  (fora de `public/`), confere o tamanho de cada arquivo e só então troca a pasta.
  - sem `AULAS_TOKEN` (prévias, build local, CI): avisa e segue; a página mostra "Aulas em breve";
  - com `AULAS_TOKEN` e falha no download: **o build falha de propósito**. Na Vercel isso mantém
    no ar o último deploy bom, com as aulas, em vez de publicar o site sem elas;
  - o token só vai no cabeçalho `Authorization`; o log mostra status e caminho, nunca o token.
- `public/aulas/` no `.gitignore`: as aulas nunca entram no repositório do site.
- **Página** `/pt/aulas` e `/en/aulas` (`src/app/(public)/[locale]/aulas/page.tsx`), estática,
  lida no build por `src/lib/content/lessons.ts`: agrupa por disciplina e bloco, um cartão por aula
  ("Aula 2" + título, tamanho e data de atualização). O cartão é `<a>` comum para
  `/aulas/<url>` **na mesma aba**; a `url` do índice é usada como vem (já codificada).
  - URL que sairia de `/aulas` (`..`, esquema, barra inicial, não `.html`) é descartada;
  - aula citada no índice cujo HTML não veio fica fora (sem link quebrado);
  - travessão do índice vira dois-pontos no texto visível (regra 9);
  - com mais de uma disciplina, aparecem atalhos para cada uma no topo;
  - EN: "Lessons", com aviso de que as aulas são em português; títulos originais com `lang="pt-BR"`
    (regra 5: nada de PT silencioso).
- **Menu**: "Aulas" logo depois de "Curso", no cabeçalho, no menu do celular e no rodapé. Sitemap.
- **Cabeçalhos** (`next.config.ts`): `/aulas/*` tem `Cache-Control: public, max-age=300,
  must-revalidate` e uma CSP própria. A CSP do site bloquearia as aulas: elas importam o Three.js
  como módulos `data:` (import map), usam WebAssembly (`'wasm-unsafe-eval'`), workers `blob:`,
  áudio/fotos embutidos e a fonte do Google Fonts. Fora de `/aulas/`, nada mudou.

## Decisões
- **API do GitHub em vez de `git clone`** (o exemplo do repositório das aulas): mesmo resultado,
  sem depender de git no build nem de aspas em nomes com espaço.
- **Falha com token = build falha.** Sem token o build segue (pedido). Com token, publicar o site
  sem aulas por causa de um erro passageiro do GitHub seria pior que manter o deploy anterior.
- **Sem sandbox nas aulas.** Uma CSP `sandbox` daria às aulas uma origem própria (isolando os
  cookies do Portal), mas o player guarda o progresso e o quiz em `localStorage`, que deixa de
  existir em origem isolada. As aulas vêm de repositório próprio e revisado; fica registrado como
  melhoria se o player passar a funcionar sem `localStorage` (ou se as aulas forem para um
  subdomínio próprio).

## Sugestões para o repositório das aulas (não feitas aqui)
- A aula não tem link de volta para `/aulas`; hoje o retorno é pelo Voltar do navegador
  (a página avisa). Um botão "← Aulas" apontando para `/pt/aulas` resolveria.
- A fonte vem do Google Fonts por `@import`: cada visitante faz uma requisição ao Google.
  Embutir a fonte como o resto deixaria a aula 100% autocontida (e offline).
- O `<title>` das aulas usa travessão; o texto do site evita.

## Validação
- `npm test`: 32 arquivos, 308 testes (novo `tests/unit/lessons.test.ts`: índice, URL segura,
  agrupamento, travessão, leitura do disco e filtro do prebuild).
- `npm run typecheck`, `eslint` nos arquivos alterados, `npm run build` (prebuild sem token: avisa e segue).
- Script com token inválido: sai com erro 1, mensagem sem o token, sem sobras em disco.
- Build de produção local com as aulas copiadas para `public/aulas/`:
  - `/aulas/aulas.json` e `/aulas/VIA%20PERMANENTE/aulas/aula-01.html` 200, com
    `Cache-Control: public, max-age=300, must-revalidate` e a CSP das aulas; `/pt` com a CSP de sempre;
  - Aula 1 e Aula 2 abertas pelo cartão: cena 3D, fontes, navegação por etapas e progresso em
    `localStorage` funcionando, sem nenhuma violação de CSP no console;
  - cabeçalho com 7 itens sem quebrar em 1024 e 1280 px (PT e EN); celular em uma coluna.
- e2e (só leitura, contra o build local, `.env.test.local` incompleto): smoke, axe e i18n de
  `/pt/aulas` e `/en/aulas`, 9/9.
- Produção (deploy de `aca78a6`, 2026-12-10): o prebuild baixou as aulas com o `AULAS_TOKEN`;
  `/aulas/aulas.json` e `/aulas/VIA%20PERMANENTE/aulas/aula-01.html` (e aula-02) respondem 200 com o
  cache de 5 min e a CSP das aulas; aula-01 idêntica byte a byte (md5) à do repositório das aulas;
  `/pt/aulas` lista as 2 aulas e a Aula 1 abre pelo cartão com a cena 3D, sem erro no console.
