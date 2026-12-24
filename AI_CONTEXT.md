# AI_CONTEXT: contexto para Claude, Codex e outras IAs

Leia este arquivo inteiro antes de alterar o projeto. Ele diz o que o sistema é,
o que não pode quebrar e onde está cada coisa. Detalhes: `docs/ARCHITECTURE.md`
(como funciona), `docs/PROJECT_STRUCTURE.md` (onde colocar cada coisa) e
`docs/CONVENTIONS.md` (como escrever).

## 1. O que é

Site público (PT/EN) + Portal interno do curso de **Engenharia Ferroviária e
Metroviária da UFSC Joinville**. Em produção em https://engferroviaria.vercel.app
(deploy automático do branch `main` na Vercel).

- **Site público** (`/pt/...`, `/en/...`): curso, fluxograma curricular, projetos,
  experiências (visitas técnicas), notícias, eventos, laboratórios, para empresas,
  sobre, privacidade.
- **Portal** (`/portal/...`, só PT): Minha mesa e Ações (compromissos privados da
  administração e da coordenação), Central da coordenação, projetos, equipes e missões, pessoas, empresas
  e desafios (CRM), conteúdos (redação → revisão → aprovação → publicação),
  arquivos (Google Drive), relatórios, configurações.

Stack: Next.js 16 (App Router, Turbopack; **não é o Next que você conhece**, ver
`AGENTS.md`), React 19, TypeScript estrito, Tailwind 4, Supabase (Auth + Postgres
com RLS), Google Drive (arquivos), Vercel. Sem ORM, sem biblioteca de UI, sem SDK
de terceiros além do Supabase.

## 2. O que NÃO pode quebrar

1. **Fluxograma curricular interativo** (página Curso, seção "A jornada técnica"):
   matrizes **2025, 2016 e 2012**, pré-requisitos, seleção, teclado, modal de
   disciplina, visão lista, "Meu progresso" (tocar marca como cursada: verde cursada,
   azul pode cursar, vermelho/amarelo trancada e o que falta; sugestão do próximo
   semestre; salvo só no navegador; no celular, fases empilhadas em duas colunas). Dados em `content/curriculum/<ano>.json`, **gerados**
   dos PDFs oficiais por `scripts/curriculum_from_pdf.py`; nunca editar à mão.
   `content/curriculum/legacy-prototype.ts` é insumo do gerador (categorias e as
   arestas da grade 2012, que o PDF não traz): não apagar.
2. **Autorização no servidor/banco.** RLS e triggers do Supabase são a autoridade;
   `lib/portal/authz.ts` só espelha regras para a UI. Esconder botão não é controle.
3. **Quarentena editorial.** Conteúdo herdado sem fonte só aparece com selo em modo
   `review`; em produção (`strict`) nem vai para o HTML. Nada institucional é
   inventado: lacunas ficam como `[CONTEÚDO PENDENTE]`.
4. **Sem dados pessoais/contatos publicados.** O site lê só projeções públicas
   aprovadas (`public_publication`, `public_project`, `public_site_image`...).
5. **PT e EN com conteúdo próprio.** EN nunca mostra PT como fallback silencioso;
   sem tradução, a seção aparece como pendente.
6. **Tema claro/escuro do Portal** (cookie + preferência no banco, sem flash).
7. **Google Drive**: OAuth serve SÓ para autorizar o Drive; login do Portal é do
   Supabase. Segredos nunca no código, logs, docs ou navegador.
8. **Service role** só no servidor (`lib/supabase/admin.ts`). Nunca em Client Component.
9. **Texto visível do site sem travessão "—"** (use dois-pontos, vírgula, parênteses,
   "·" ou "→"). Comentários de código podem usar.
10. **Vídeos (Shorts): um por vez**, com "Outro vídeo"/"Ver no YouTube" abaixo do vídeo.
11. **Ações são privadas**: só admin e coordenação veem a Central, a lista e a Minha mesa;
    outra pessoa só enxerga o item em que é responsável ou aprovadora (RLS). Mencionar
    alguém não dá acesso.

## 3. Mapa rápido

| Preciso de... | Está em |
|---|---|
| Páginas do site público | `src/app/(public)/[locale]/**/page.tsx` |
| Páginas do Portal | `src/app/(portal)/portal/**/page.tsx` |
| Login | `src/app/(auth)/login` + `src/lib/auth` |
| APIs (callback, Drive OAuth, mídia, e-mail, saúde) | `src/app/api/**/route.ts` |
| Imagem de compartilhamento (OG) | `src/app/og/[locale]/route.tsx` |
| Roteamento por idioma + guard do Portal | `src/proxy.ts` (ex-middleware) |
| Componentes genéricos (botão, campo, diálogo) | `src/components/ui` |
| Shell do site (html, cabeçalho, rodapé) | `src/components/layout` |
| Selo de quarentena / "em validação" | `src/components/editorial` |
| Componentes do site por domínio | `src/components/public/<domínio>` |
| Componentes do Portal por domínio | `src/components/portal/<domínio>` |
| Server Actions do Portal (mutações) | `src/lib/portal/actions/*.ts` |
| Consultas do Portal (leituras) | `src/lib/portal/queries/*.ts` |
| Regras de papel e estados | `src/lib/portal/authz.ts` (espelho das migrations) |
| Progresso do aluno e sugestão de matrícula (fluxograma) | `src/lib/curriculum/progress.ts` (puro) + `progress-store.ts` (só localStorage) |
| Regras de alerta da Central da coordenação | `src/lib/portal/coordination.ts` (funções puras + limiares) |
| Ações (regras, Minha mesa, prazos) | `src/lib/portal/work-items.ts` (espelho puro) + `supabase/migrations/20260927000100_work_items.sql` |
| Leitura do conteúdo publicado no site | `src/lib/content/public.ts` |
| Aulas interativas (HTMLs de outro repositório) | `scripts/puxar-aulas.mjs` (prebuild) + `src/lib/content/lessons.ts` + `public/aulas/` (ignorado) |
| Google Drive | `src/lib/files/*` + `docs/GOOGLE_DRIVE_INTEGRATION.md` |
| Clientes Supabase | `src/lib/supabase/{server,middleware,public,admin,env}.ts` |
| Textos PT/EN | `src/i18n/dictionaries/{pt,en}.ts` |
| Datas e números | `src/i18n/format.ts` |
| Conteúdo estático tipado (currículo, labs, staging) | `src/content/*.ts` |
| Dados brutos (JSON gerados, inventário editorial) | `content/` (raiz) |
| Schema, RLS, triggers | `supabase/migrations/*.sql` (fonte única do banco) |
| Tipos do banco | `src/types/database.ts` (gerado; `npm run db:types:local`) |
| Tokens de cor e tema | `src/app/globals.css` |
| Testes | `tests/{unit,rls,e2e,integration}` |

## 4. Domínios

| Domínio | Site público | Portal | Banco (principais tabelas) |
|---|---|---|---|
| Curso e currículo | `/curso` (fluxograma) | não | nenhum (JSON estático) |
| Laboratórios | `/laboratorios` | não | nenhum (`content/labs.json`, gerado do portfólio PDF) |
| Projetos, equipes, missões | `/projetos` | `/portal/projetos/**` | `project`, `project_membership`, `mission*` |
| Pessoas e papéis | não | `/portal/pessoas` | `profile` (`global_role`) |
| Empresas e desafios (CRM) | `/para-empresas` (+ formulário) | `/portal/empresas`, `/portal/desafios` | `organization`, `research_challenge`, `relationship_activity` |
| Conteúdo e publicação | `/noticias`, `/eventos`, `/experiencias` | `/portal/conteudos/**` | `content_item`, `content_revision`, `approval_request`, `publication` |
| Arquivos (Drive) | fotos via `/api/midia/[id]` | `/portal/arquivos/**` | `file_asset`, `content_file`, `project_file`, `drive_*`, `site_image` |
| Relatórios | não | `/portal/relatorios` | `report_snapshot`, `compute_indicators()` |
| Coordenação | não | `/portal/coordenacao` (admin/coordenação) | só leitura: missões, projetos, conteúdos, desafios, empresas |
| Experiências (atalho) | `/experiencias` | `/portal/experiencias/**` (admin/coordenação; publica direto por `publish_experience`) | `content_item` (`type = experience`, `photo_folder_id`), `content_file` |
| Aulas | `/aulas` (lista) e `/aulas/<DISCIPLINA>/aulas/*.html` (a aula) | não | nenhum (repositório `aulas-ferroviaria`, baixado no build) |
| Calendário ferroviário | `/calendario` (ano corrente) | `/portal/calendario` (ano atual e próximo editáveis) | `rail_event`, view `public_rail_event` |
| Retrospectiva do ano | `/curso/retrospectiva` (índice), `/curso/retrospectiva/<ano>` (página) e `/<ano>/apresentacao` (slides); seção no Curso | `/portal/retrospectiva` (marcos do ano, admin/coordenação) | experiências e projetos publicados + `year_highlight` (view `public_year_highlight`) (`lib/content/retrospective.ts`) |
| Ações (compromissos) | não | `/portal` (Minha mesa), `/portal/acoes/**`, "+ Criar" | `work_item`, `work_item_event`, `work_item_comment`, `work_item_file` |
| E-mail | não | Configurações | `mail_outbox` (fila por trigger) |
| Auditoria | não | não (append-only) | `audit_event`, `activity_event`, `crm_event` |

## 5. Site público

- Rotas sempre com prefixo de idioma; o `proxy.ts` redireciona `/curso` → `/pt/curso`
  (cookie > Accept-Language > pt).
- Conteúdo vem de três fontes, nesta ordem de confiança:
  1. **Publicado** pelo Portal (Supabase, projeção pública) → sempre exibido;
  2. **Verificado** (`content/editorial-inventory.json` com fonte/responsável/data);
  3. **Staging** herdado do protótipo (`src/content/staging.ts`) → só em `review`,
     com selo "Conteúdo em verificação".
- Modo editorial: `NEXT_PUBLIC_CONTENT_MODE` (`next.config.ts`): `strict` na
  produção da Vercel, `review` em preview/local/CI. Decisão por seção em
  `src/content/quarantine.ts` (`isSectionVisible`, `sectionStatus`).
- Imagens do acervo passam pelo proxy `/api/midia/[id]?w=<largura>` (larguras em
  `src/lib/content/media.ts`); nunca link direto do Drive. A miniatura sai em **WebP**;
  og:image usa `shareImageUrl()` (`&f=jpg`, porque nem todo robô lê WebP). Orçamento: 300 KB por imagem.
- **Fotos sem depender do Drive ao vivo (MEDIA-002):** as miniaturas públicas ficam em cache privado no Supabase Storage (`lib/files/media-cache.ts`, bucket `media-cache`), sempre depois da autorização (`public_file_info`). O cron diário `/api/cron/manutencao` (`vercel.json`) consulta o banco (o Supabase gratuito não pausa), testa o Drive, completa o cache e apaga o que deixou de ser público. Leitura pública com erro lança fora do build (`PublicDataUnavailable`): o ISR mantém a última página boa.
- **Aulas (AULAS-001):** HTMLs prontos do repositório privado `RaphaelRGR/aulas-ferroviaria`, baixados no `prebuild` (`AULAS_TOKEN`, só Production) para `public/aulas/` e servidos como estão (nunca reprocessar). `/aulas/*` tem CSP própria (módulos `data:`, WebAssembly; fontes embutidas nas aulas) e cache de 5 min; o deploy hook das aulas reconstrói o site. Sem token o build segue ("Aulas em breve"); com token e erro, falha (fica o último deploy bom). Os HTMLs ficam fora das funções (`outputFileTracingExcludes`, limite de 250 MB da Vercel): no servidor só existe o `aulas.json` (AULAS-006). Os cartões vêm do catálogo `src/content/lesson-catalog.ts` (nomes das grades pelo código; ciclo básico no topo; sem aula = "Aulas em breve"); emblemas em `components/public/lessons/DisciplineEmblem.tsx` (AULAS-003).
- Animações leves em `src/components/public/motion` (respeitam reduced motion).
- **Identidade do site (DESIGN-D)**: fonte Archivo (`src/fonts`, `next/font/local`; o "&" vem da Barlow por `unicode-range`) e tokens só sob
  `data-site="public"` (`layout/public-theme.css`, testado por `public-theme-scope.test.ts`): o Portal não
  muda. Títulos em largura 80; escala fluida (`t-display/t-title/t-section/t-subsection/t-lead`) e ritmo
  de seção (`section-compact/regular/generous`). Rótulo acima do título (`.eyebrow`) só quando informa;
  datas e locais em `.meta`; sem MAIÚSCULAS espaçadas. Superfície por tom (cards só com borda quando
  clicáveis); raio 12–16 px; projeto sem foto vira cartaz da categoria (`ProjectPoster`).

## 6. Portal

- Guard em camadas: `proxy.ts` (sem sessão → `/login`; sem Supabase → 503) →
  `src/app/(portal)/layout.tsx` + `AccessGate` (perfil **ativo**) → RLS.
- Papéis globais (`global_role`): `admin`, `coordination` (juntos = "overseer"),
  `advisor`, `member`, `external`, `viewer`. Papéis por projeto: `leader`,
  `member`, `viewer`, `external`. Menu por papel em `src/lib/portal/navigation.ts`.
- Pasta nova do Portal com subpáginas ganha `loading.tsx` (reexporta `PageSkeleton`):
  sem isso, navegar entre páginas irmãs fica sem resposta até a página chegar.
- Mutação = Server Action em `lib/portal/actions/<domínio>.ts`, que devolve
  `ActionState` (`lib/portal/action-state.ts`) exibido por `ActionFeedback`.
- Publicação: rascunho → revisão → aprovação (por outra pessoa com papel de
  aprovação) → publicado (`publish_content()` gera o snapshot público). Estados
  guardados por trigger; o espelho está em `lib/portal/content-constants.ts`.
- **Ações** (ACT-001): unidade pequena de compromisso (ação, aprovação, decisão,
  follow-up) com um único responsável, prazo, status, "aguardando quem", aprovador,
  comentários, histórico automático (trigger) e arquivos do Drive. Criadas pelo
  "+ Criar" do cabeçalho. Para admin/coordenação o Início (`/portal`) é a **Minha
  mesa**. Aprovar ou pedir alteração só o aprovador; item com aprovador só conclui
  pela aprovação. Missões continuam sendo o trabalho estruturado dentro dos projetos.
  Abas de `/portal/acoes`: Entrada (sem responsável; organizar = responsável + prazo),
  Abertas, Bloqueios (por quem esperamos), Aprovações, Adiadas ("lembrar depois") e
  Concluídas. Decisão pode ter opções (até 8). Checklist por ação; menções só para
  quem já participa (aparecem na Minha mesa até a pessoa responder); bloco "Ações"
  no projeto e na missão. Qualquer conta ativa pode ser responsável: quem não é da
  coordenação vê só o próprio item. Nomes de participantes vêm de
  `work_item_participants()` (a RLS de `profile` não mostra perfis de fora dos projetos).
  Processos: modelos em `src/content/work-templates.ts` (visita técnica) geram todas
  as ações de uma vez (`create_work_process()`); resumo do dia na Minha mesa e da
  semana na Central (com "Copiar" para o WhatsApp). E-mails só de eventos
  importantes, pela fila `mail_outbox`; lembretes de prazo pelo cron de
  `/api/mail/dispatch`.
- **Central da coordenação** (`/portal/coordenacao`): o que depende de mim
  (aprovações/decisões), carga da equipe, atrasos e próximos prazos; abaixo, os
  sinais automáticos por regra
  explícitas (regra + evidência + próxima ação), panorama, agenda e indicadores.
  Limiares em `ALERT_RULES` (`lib/portal/coordination.ts`); leitura em
  `lib/portal/queries/coordination.ts`. Sem migration: só lê dados existentes.
- **Experiências** (EXP-001): `/portal/experiencias` cria, importa a pasta de fotos do Drive
  (descrição a partir do nome do arquivo), escolhe capa/oculta fotos e publica direto. O tipo é o
  começo do título (`lib/portal/experiences.ts` ↔ `experienceKind`). Mexer em fotos/capa/texto volta
  a rascunho até "Atualizar no site".
- **Retrospectiva** (RETRO-002): fora do menu, dentro do Curso. Marcos do ano (conquistas, parcerias, viagens, editais) nascem rascunho em `/portal/retrospectiva` e só vão ao site publicados; regras puras em `lib/portal/highlights.ts`. Texto com `[CONTEÚDO PENDENTE]` não publica. EN só com título EN.
- **Retrospectiva na Home** (RETRO-003): a do ano abre o site (`HomeRetroBanner`); "Por onde passamos" sai de `lib/content/places.ts` (cidade = fim do local publicado; empresa só se citada no texto, lista `KNOWN_ORGS`). O trem do site é `motion/Locomotive.tsx` (cores próprias, `cars` para vagões).
- **Retrospectiva para a banca** (RETRO-004): mapa `RetroMap` (coordenadas no `GAZETTEER` de `places.ts`; cidade sem coordenada fica fora; viagens da coordenação via `withTrips`), ritmo por mês `RetroRhythm` (`monthActivity`) e apresentação em tela cheia (Esc sai). Números mostrados: visitas, palestras, empresas, cidades (não "experiências").
- **Calendário** (CAL-001): `lib/calendar/rail.ts` (puro) + `guard_rail_event_window` (janela de anos).
  País em código ISO (nome traduzido por `Intl.DisplayNames`).
- **Excluir conta** (ACC-001): só admin, só conta desativada, nunca a própria. `erase_profile()` remove o perfil ou, se houver histórico, anonimiza ("Conta excluída", sem e-mail); depois o servidor apaga o login no Auth (service role). `profile` não tem mais FK para `auth.users`.
- **Projetos são permanentes** (PROJ-002): sem datas de início/fim; criar é link discreto só para admin.
- `/portal/questoes` é placeholder por decisão pendente; `/portal/acervo` redireciona
  para Arquivos (links antigos). Não remover sem decisão.

## 7. Supabase

- Clientes: `server.ts` (sessão do usuário, Server Components/Actions),
  `middleware.ts` (renova sessão no proxy), `public.ts` (anônimo, só projeções
  públicas), `admin.ts` (service role, só servidor), `env.ts` (config pública).
- **Migrations são a fonte da verdade**: nova regra de acesso = nova migration +
  teste em `tests/rls`. Não alterar migrations já aplicadas; criar outra.
- `npm run test:rls` aplica as migrations reais num Postgres embutido (sem nuvem).
- `npm run db:push` aplica na nuvem (usa `SUPABASE_DB_URL`, pooler IPv4).
- **Região:** Supabase em `sa-east-1`; as funções da Vercel ficam em `gru1` (`vercel.json`).
  Cada consulta conta: em outra região, cada ida e volta ao banco custa ~130 ms.
- Identidade no servidor: `getClaims()` (JWT ES256 verificado localmente), nunca
  `getUser()` por request. O proxy só toca na sessão em `/portal`, `/login` e `/api/auth/*`.

## 8. Google Drive

- Conexão institucional por OAuth (Configurações → Integrações), guardada cifrada
  em `drive_integration` (linha única). Fallback opcional: conta de serviço
  somente leitura. Tudo em `src/lib/files`; guia completo em
  `docs/GOOGLE_DRIVE_INTEGRATION.md`.
- O Portal guarda **metadados**; os bytes ficam no Drive e são servidos por proxy
  autenticado (Portal) ou por `/api/midia` (só arquivos públicos, verificados e
  com consentimento).
- Upload: tipo provado por magic bytes (`sniff.ts`), subpasta por entidade.
- Nunca importar as pastas `SENHAS` e `LIXEIRA` do Drive humano.

## 9. PT/EN e tema

- Dicionários tipados `src/i18n/dictionaries/{pt,en}.ts` (EN deve ter as mesmas
  chaves; `tests/unit/i18n.test.ts` verifica). Config em `src/i18n/config.ts`,
  metadata/canonical/hreflang em `src/i18n/metadata.ts`.
- Portal usa `getDictionary("pt")`: EN do Portal é decisão pendente.
- Tokens de cor em `src/app/globals.css` (`:root`/`[data-theme]`), contraste AA
  verificado por `tests/unit/tokens-contrast.test.ts`. Site público é claro; o
  Portal alterna por `data-theme` no `<html>` (`lib/portal/theme.ts`,
  `components/portal/shell/ThemeToggle.tsx`). Nunca duplicar componente por tema.
- Turbopack pode manter um `globals.css` antigo em cache: token novo de um
  componente vai num CSS próprio importado por ele (ex.:
  `components/public/projects/project-categories.css`).

## 10. Pastas que não são código

- `referencias_ferro/`: **fonte de referência** (mockups, identidade, portfólio de
  laboratórios em PDF, guia de redesign). Não apagar nem reorganizar.
- `PLANO_DESENVOLVIMENTO_CLAUDE/`: plano do produto e decisões. `33_DECISOES_...md`
  registra conflitos e pendências institucionais; `01_AUDITORIA...md` recebe
  adendos a cada etapa. Preservar.
- `docs/baseline/`: um relatório por etapa entregue (histórico; não reescrever).

## 11. Como validar

```bash
npm run lint        # ~5 min no Windows; --max-warnings 0
npm run typecheck
npm test            # unit (Vitest)
npm run test:rls    # RLS em Postgres embutido
npm run build
npm run test:e2e    # build próprio (.next-e2e) + Playwright em next start :3100
```

- O e2e e os testes de integração rodam contra o **projeto Supabase de testes**
  (`.env.test.local`, montado com `npm run test:db:setup`), nunca contra a produção: os scripts
  recusam um arquivo ausente ou que aponte para o projeto do `.env.local`. Detalhes em `docs/TESTING.md`.
- O formulário de desafio tem limite de 5 envios/h por origem (falha legítima se repetir muito).
- A suíte e2e inteira em paralelo satura o servidor local; antes de culpar o código por um
  timeout, rode o arquivo com `--workers=1`.
- `next dev` recria o bloco do `AGENTS.md`; isso é esperado.
- Arquivos com CRLF e LF misturados: preserve o final de linha ao editar por script.

## 12. Fluxo de trabalho esperado

Cada entrega: código + testes + `docs/baseline/<ID>-relatorio.md` + adendos em
`PLANO_DESENVOLVIMENTO_CLAUDE/01_*.md` e `33_*.md` quando houver decisão, commit
descritivo e push para `main` (que publica na Vercel). Itens incertos da limpeza
estão em `docs/CLEANUP_PENDING.md`.
