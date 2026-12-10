# Decisões e conflitos encontrados

## Decisões firmes

1. Preservar App Router/TS strict/Tailwind/Supabase como direção inicial; Supabase só é confirmado após schema/RLS/prova vertical.
2. Não reescrever tudo; migrar incrementalmente.
3. Separar shells antes do redesign.
4. Segurança/RLS antes de dados reais/dashboard.
5. Site claro; Portal dual-theme; logo oficial.
6. Conteúdo público é projeção aprovada.
7. Fluxograma permanece interativo e com três matrizes.
8. “Atrasada” é condição derivada; “atividade” não é “missão”; auditoria não é diário.

## Conflitos factuais/editoriais

- `AboutHistory` diz fundação em 2014; `StoryJourney` diz 04/08/2009.
- “Único no Brasil”, “único de Santa Catarina” e “primeiro no Sul” aparecem como afirmações distintas.
- CREA: “dupla atribuição”, “sem restrições” e Art. 12 precisam validação jurídica/institucional.
- Investimentos R$ 600 bi/R$ 103 bi e 30 mil km não têm fonte no repositório.
- 15+ projetos, 48 visitas, 1,2 mil alunos e três países não têm fonte.
- Empresas aparecem como parceiras e destinos de egressos na mesma faixa; relações não equivalentes.
- Notícias/eventos/visitas 2022–2026 e pessoas dos mockups não são dados confirmados.
- **BASE-002 (2026-09-14):** todos os itens acima estão inventariados em `content/editorial-inventory.json` com status UNVERIFIED e marcados no site com o selo "Conteúdo em verificação"; a tabela de conflitos consolidada está em `docs/baseline/BASE-002-relatorio.md`.

## Conflitos de escopo

- Briefing exige site público integral PT/EN; guia diz “principais áreas do Portal” também. Decidir extensão do Portal no MVP, mantendo fundação traduzível.
- `/portal/questoes` e `/simuladores` existem como placeholders, mas não aparecem na IA central. Não remover sem decisão.
- Portfólio lista LABMCI/LASC/IDA Lab sem páginas; faltam dados.
- LabDSE e Robótica compartilham texto quase idêntico no PDF; diferenciar com responsáveis.
- Aplicações LDTPav são descritas como potencial; não divulgar como ensaio oferecido sem confirmação.
- Mockups só mostram Portal claro/desktop; dark/mobile precisam projeto próprio.

## Riscos técnicos explícitos

- reduced motion deixa manifesto invisível e parte da jornada esmaecida.
- EMB5512/2012 depende de EMB5107, presente apenas nas optativas hoje não renderizadas.
- `referencias_ferro/` está fora do Git; decidir LFS/acervo/documentação.
- HTMLs legados públicos duplicam dados e usam inline handlers; remoção pode quebrar links externos.
- instalação inicialmente travou sem saída; a segunda execução passou. TypeScript e build passam, mas lint falha com 11 erros/14 avisos.
- `npm audit --omit=dev` reporta 5 vulnerabilidades de produção, incluindo Next 16.2.4 como crítica; correção indicada em 16.3.5 deve ser aplicada antes de qualquer release.
- **Atualização BASE-001 (2026-09-14):** Next atualizado para 16.3.5; audit zerado; lint zerado; reduced motion do manifesto/jornada corrigido com teste. Ver `docs/baseline/BASE-001-relatorio.md`.
- Matriz 2012: `EMB5605` (fase 6) declara pré-requisito `EMB5116` (também fase 6). HTML legado repete o dado; PDF não conferido. `[CONTEÚDO PENDENTE]` para FLOW-001; registrado como exceção conhecida no teste de invariantes.
- Matriz 2016: slots `OPT-1..OPT-4` ("Optativa Obrigatória I–IV") estão entre as obrigatórias das fases 8–9; a contagem 61 os inclui. Decidir modelagem em FLOW-001.
- **FLOW-001 (2026-09-15):** os PDFs oficiais são a fonte canônica; os slots I–IV constam no PDF de 2016 (fases 8–9). O PDF de 2012 não traz pré-requisitos: as arestas de 2012 (incl. EMB5512→EMB5107 e EMB5605→EMB5116, ambas fase 6) são legadas e aguardam a coordenação. Ver `docs/baseline/FLOW-001-002-relatorio.md`.
- **LAB-001 (2026-09-15):** Robótica Avançada tem, no PDF, corpo idêntico ao LabDSE → nada publicado além de nome/responsável até validar o diferencial. Aplicações do LDTPav são 100% prospectivas → selo "Potencial de aplicação", nunca serviço. LABMCI/LASC/IDA Lab só no índice → páginas com pendência, sem responsável inventado. Contatos do PDF nunca copiados. Texto do portfólio verbatim (typo 'characterização' e bio no LAV) registrado no inventário para decisão do owner. Ver `docs/baseline/LAB-001-relatorio.md`.
- **PORTAL-002/003 (2026-09-15):** cadeia de estados fixada no servidor (10 'sugestão inicial'), com `draft` inicial e `cancelled` terminal; concorrência por `version` (conflito devolve mensagem, nunca sobrescreve); `supabase gen types` exige Docker → gerador próprio a partir do Postgres embutido (`scripts/db-types-local.mjs`). Convite/aceite ficam no Supabase Auth; Pessoas cobre ativação/papel/desativação. Ver `docs/baseline/AUTH-003-PORTAL-002-003-relatorio.md`.
- **CRM-001 (2026-09-15):** envio público de desafio via service role no servidor (função restrita) em vez de RPC anônimo, para que o hash de origem não seja forjável; sem anexos até FILE-001; retenção dos dados `[CONTEÚDO PENDENTE]`; sem notificação por e-mail (provedor não aprovado). Ver `docs/baseline/CRM-001-relatorio.md`.
- **FILE-001/PUB-001 (2026-09-15):** Drive continua sendo o storage (só metadados no Portal; sem credencial não há link assinado/miniatura — pendência declarada na UI); Markdown restrito próprio (HTML sempre escapado, links http(s)/mailto) em vez de biblioteca; agendamento sem job (publicação manual); tipos sem página pública ficam só na projeção. Ver `docs/baseline/FILE-001-PUB-001-relatorio.md`.
- **REPORT-001 (2026-09-15):** visitas/horas/captação sem entidade-fonte devolvem `null` ('sem dados'); 'aluno' = papel global member até existir vínculo institucional; exportação CSV (PDF depende de template aprovado); geração síncrona. Ver `docs/baseline/REPORT-001-relatorio.md`.
- **OPS-001 (2026-09-15):** CSP com `script-src 'unsafe-inline'` (nonce exigiria site inteiro dinâmico) compensada por object-src/base-uri/form-action/frame-ancestors estritos; sem sink de APM até decisão; SLOs e ensaio de restore `[CONTEÚDO PENDENTE]`. Ver `docs/baseline/OPS-001-relatorio.md` e `docs/ops/runbook.md`.
- **CLEAN-001 (2026-09-15):** removidos componentes/assets do protótipo sem consumidor (incl. `hero.mp4` de 35 MB e `hero-bg.png`, sem licença/crédito registrados — recuperáveis pelo Git se houver decisão de uso); mantidos grades legadas, `curriculums.legacy.ts`, logos sob quarentena e registros do inventário; `/portal/questoes` continua como placeholder honesto até a pergunta 6 ser respondida. Ver `docs/baseline/CLEAN-001-relatorio.md`.
- **Banco na nuvem (2026-09-15):** migrations aplicadas; logout com `scope: local` (revogação global = desativar conta em Pessoas); primeiras contas admin provisionadas por script (senha do usuário definida por ele mesmo, nunca pelo assistente); `db:types` na nuvem exige Docker — usar `db:types:local`. Ver addendum em `docs/baseline/ENTREGA-FINAL.md`.

## Perguntas realmente bloqueadoras

1. Quais alegações/números/datas/parcerias são oficiais e quem aprova?
2. Qual é a fonte curricular canônica e quem valida divergências?
3. Qual política de login, papéis, domínio UFSC e acesso externo?
4. Supabase e Google Drive estão aprovados? Quais ambientes/escopos/retensão?
5. Qual conteúdo do Portal precisa PT/EN no primeiro release?
6. `Questões` e `Simuladores` continuam?
7. Quais fotos/logos têm direitos e consentimento, e onde estão os originais?
8. Quem pode aprovar publicação, P&D, financeiro e dados pessoais?

Não bloqueiam BASE-001, shells, tokens, testes ou protótipo com fixtures isoladas. Bloqueiam publicação de fatos, políticas finais e ingestão de dados reais.

## Addendum MAIL-001 (2026-09-17)

- Provedor de e-mail escolhido pelo usuário: **Resend** (API HTTP, sem SDK). Fica pendente do usuário: conta, domínio verificado do remetente institucional e as variáveis `RESEND_API_KEY`/`MAIL_FROM`/`MAIL_REPLY_TO`/`MAIL_DISPATCH_SECRET`. Até lá a fila acumula sem perda.
- O e-mail à empresa leva só protocolo e título (a descrição pode ser confidencial; e-mail não é canal seguro). Retenção de `mail_outbox` (destinatário + payload mínimo) entra na mesma decisão de retenção dos desafios (pergunta 4).
- Conexão de migração: o host direto `db.<ref>.supabase.co` resolve só em IPv6; em redes IPv4 usar o session pooler (`postgres.<ref>@aws-<n>-<região>.pooler.supabase.com:5432`).

## Addendum DRIVE-001 (2026-09-21)

- Modelo de acesso ao Drive: **conta de serviço somente leitura** sobre uma pasta institucional compartilhada; sem OAuth de usuários. Pendente do usuário (pergunta 4): projeto Google Cloud, conta de serviço, pasta e variáveis `GOOGLE_*`.
- Bytes sempre por proxy do próprio site (Portal autenticado; público só capa de publicação viva, verificada, pública e com consentimento). Nunca link do Drive, nunca URL permanente.
- Capa pública exige `classification = public` além do consentimento — duas decisões distintas da coordenação.
- Otimização/redimensionamento de imagens para o site fica para a decisão de hospedagem/CDN.

## Addendum OPS-002 (2026-09-21)

- Sink de erros implementado como **contrato de webhook genérico** (JSON + Bearer), sem SDK de provedor: a escolha do provedor (Better Stack, Axiom, coletor da UFSC…) continua institucional e não exige código novo — só `ERROR_SINK_URL`/`ERROR_SINK_TOKEN`.
- Eventos encaminhados já saem redigidos (mesma redação do log); limite de 60/min por processo evita inundação por laço de erro. Relatos do navegador são aceitos sem sessão (páginas públicas quebram sem login), por isso o contrato é rígido, sem eco, e limitado por origem hasheada.
- SLOs continuam `[CONTEÚDO PENDENTE]` (pergunta institucional).

## Addendum DRIVE-002 (2026-09-21)

- Google OAuth **só autoriza o Drive**; identidade e acesso ao Portal seguem no Supabase Auth (decisão firme, pedida pelo usuário). Quem configura: admin/coordenação, validado no servidor e no banco.
- Escopo `drive.readonly` (restrito): `drive.file` não enxerga a pasta institucional pré-existente sem Google Picker; leitura de bytes exige `readonly`. Implica app em modo Teste (usuários de teste) até verificação do Google. Sem escrita nesta fase.
- Tokens cifrados (AES-256-GCM) com `DRIVE_TOKEN_KEY` (fallback derivado da service role) em tabela sem policy para `authenticated`. Mudar a chave exige reconectar.
- O client secret não pôde ser gravado em `.env.local` pelo assistente (política de credenciais); `npm run google:env` faz isso a partir de `secrets/client_secret*.json`, que está ignorado pelo git.
- Pendências: domínio de produção (`GOOGLE_REDIRECT_URI` https), verificação do app no Google ou permanência em Teste, e a estrutura de pastas institucional (só a raiz é configurada agora).

## Addendum DRIVE-003 (2026-09-21)

- Usuário decidiu: estrutura do acervo por entidade dentro da pasta raiz (aprovada) e tipos de upload **sem antivírus** = imagens, PDF, CAD (STL/DXF/DWG/SLDPRT) e Office; **ZIP e vídeo ficam de fora** até haver varredura (só registro de link). Reavaliar quando houver provedor de antimalware.
- Escopo ampliado de `drive.readonly` para `+ drive.file`, justificado: criar subpastas e arquivos dentro da raiz; nada além do que o app cria.
- A pasta `02/Comunica Ferro/SENHAS` e `04/…/LIXEIRA` do Drive humano **não** devem ser copiadas para a raiz do Portal (credenciais não são acervo; o Portal serve bytes a quem tem acesso).
- Levantamento do Drive (só leitura): 87 pastas / 513 arquivos até 3 níveis (292 JPEG, 147 STL, 22 ZIP, 10 PDF, 9 MP4…). Migração para o acervo é por cópia item a item pelo Portal, com metadados (crédito, consentimento, classificação).

## Addendum DRIVE-004 (2026-09-21)

- Experiências reais nascem dos **relatórios de evento** do Drive (fontes com data/local/programação) e das pastas de fotos; sem relatório, só o que a pasta prova (data das fotos) e `[CONTEÚDO PENDENTE]` no resto. Nenhum nome de pessoa (participantes ou palestrantes) vai ao site; os relatórios (com listas nominais) ficam internos em `relatorios/2026`.
- Fotos com pessoas identificáveis exigem **consentimento registrado** para ir ao site: importadas com `consent = pending`, classificação interna. O snapshot da publicação só leva a galeria com consentimento; capas escolhidas entre fotos sem pessoas identificáveis (`not_required`). A coordenação decide foto a foto na Galeria do conteúdo (pergunta 7 de 33 continua aberta).
- Vídeos (MOV/MP4) e ZIP das pastas ficam no Drive humano (fora do acervo do Portal) até haver antivírus.
- O staging de "Experiências" do protótipo continua sob quarentena abaixo das publicações reais; o item "RUMO Logística — 18 jun 2026" do staging corresponde à visita real publicada e pode ser removido do staging quando a coordenação confirmar.

## Addendum DRIVE-004 / PROJ-001 — publicação e projetos reais (2026-09-21)

- **Consentimento das fotos**: a coordenação autorizou pelo chat o uso no site das fotos das visitas/palestras (inclusive com pessoas) e escolheu a capa da Home. Registrado por foto (`consent_note` com data e origem). Isso responde à pergunta 7 para o acervo atual; fotos novas continuam entrando como pendentes.
- **Projetos reais**: a coordenação enviou a relação oficial (9 projetos). Cadastrados com os textos dela, público/ativo, líder = coordenador. Categorias atribuídas pelo que o texto diz (comunicação, competição, extensão, P&D, outro) — ajustáveis no Portal. Sem parceiros, números ou datas inventados; capas/galerias vazias até haver fotos específicas.
- **Staging de projetos** (`ferro-lab`, `extensao`) removido: o primeiro duplicava o FerroLab real; o segundo era placeholder. `comunica-ferro` e `cavalos-de-ferro` do staging são cobertos pelos slugs reais iguais (o hub esconde staging já coberto).
- **Ordem do hub de projetos**: ordem de cadastro (= ordem da relação enviada). Sem campo de prioridade — se a coordenação quiser outra ordem, criar `sort_order` no projeto.
- **Fixtures E2E no banco real**: cada rodada E2E cria projetos/empresas/desafios/conteúdos de teste no projeto Supabase de produção (limpos hoje por script auditado). Decisão pendente: criar um projeto Supabase separado para testes (recomendado) ou aceitar a limpeza periódica.
- **Senha do coordenador**: redefinida por pedido explícito no chat via API admin; recomendação: trocar pela tela de recuperação e não enviar senhas pelo chat.

## Addendum UX-MOTION / produção (2026-09-22)

- **Hospedagem**: a coordenação publicou o site na Vercel (`engferroviaria.vercel.app`). Variáveis de produção pedidas: `GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_REDIRECT_URI` (callback no domínio da Vercel), `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `NEXT_PUBLIC_SITE_URL`; o redirect precisa constar no cliente OAuth do Google. Sem elas o proxy de mídia respondia 502 (corrigido para aceitar token válido) e canonical/robots apontavam para localhost (fallback para o domínio da Vercel).
- **Indexação**: `robots.txt` permite indexar tudo enquanto ainda há seções em quarentena. Decisão da coordenação: manter ou bloquear até validar (`Disallow: /` condicionado a variável).
- **Travessões**: pedido explícito da coordenação de não usar "—" em texto visível. Convenção adotada: dois-pontos para aposto, vírgula para conjunção, parênteses para siglas/incisos, "·" para separadores de meta, "→" para intervalos de datas.
- **Easter eggs e movimento**: decorativos, sem som, desligados com `prefers-reduced-motion`; nada é escondido sem JS.
- **Incidente e2e**: com a fixture de upload purgada, o teste enviou 2 PNGs de teste para `projetos/cavalos-de-ferro/documentos` no Drive real. O teste agora cria o próprio projeto `projeto-e2e-…`; limpeza dos 2 arquivos pendente (script de sessão em modo Manual). Reforça a necessidade de um projeto Supabase/Drive separado para testes.
- **Vídeos do YouTube (Shorts)**: embutidos por fachada (miniatura; player `youtube-nocookie` só após clique) para não carregar terceiros sem ação do visitante; títulos vêm do oEmbed, não são escritos à mão. Se a coordenação quiser autoplay ou player direto, é decisão de privacidade (LGPD) a registrar aqui.

## Addendum PRIV-001 (2026-09-22)

- Publicada a página `/pt/privacidade` descrevendo o tratamento real (relatório `docs/baseline/PRIV-001-relatorio.md`). Três decisões seguem pendentes e estão marcadas na própria página: **encarregado de dados e canal de atendimento ao titular**, **prazos de retenção** (desafios, mensagens, auditoria, acervo) e a **lista oficial de operadores/subcontratados**.
- Enquanto não houver canal publicado, o pedido de remoção de foto não tem endereço no site: hoje depende de contato direto com a coordenação.
- A página assume que o controlador é a UFSC, pelo curso no Campus Joinville. Se a universidade indicar outra forma de identificar o controlador, o texto muda.

## Addendum EDIT-001 (2026-09-26)

- A coordenação confirmou como verificados fluxograma, grades (PDFs oficiais) e laboratórios (Portfólio EFM/UFSC), incluindo os responsáveis de cada laboratório tal como publicados no portfólio.
- Produção passa a esconder todo conteúdo não verificado (`strict`). Para revisar o que ainda está em quarentena, usar um deploy de preview da Vercel (fica em `review`, com selos) ou o ambiente local.
- Pendentes de fonte: indicadores da Home, notícias, parceiros/logos (tipo de vínculo e autorização), "Sobre o curso", dados básicos (duração, turno, vagas, ingresso), pilares, história, missão/visão e pesquisa.

## CLEAN-002: limpeza e reorganização (2026-09-26)

- Nada foi apagado sem prova de não uso; o que ficou em dúvida está em `docs/CLEANUP_PENDING.md` para decisão (logo antigo `public/logo-icon.png`, fluxogramas HTML de `public/grades/`, páginas `questoes`, `acervo` e `simuladores`, fallback por conta de serviço do Google, scripts locais de sessão).
- Decisão do usuário (2026-09-26): removidos `public/logo-icon.png` e os fluxogramas HTML do protótipo (`public/grades/fluxo*.html`); o fluxograma interativo e os PDFs oficiais seguem como referência.
- O insumo do gerador curricular (`content/curriculum/legacy-prototype.ts`) continua necessário: guarda categorias, nomes curtos e as arestas da grade 2012, que o PDF não traz.
- Estrutura e regras de organização passam a ser as de `docs/PROJECT_STRUCTURE.md` e `docs/CONVENTIONS.md`.

## COORD-001: Central da coordenação (2026-09-26)

- Limiares padrão (em `ALERT_RULES`, visíveis na página): projeto sem atualização 30 dias; desafio sem triagem 3 dias; revisão parada 3 dias; aprovado sem publicar 7 dias; empresa sem retorno 30 dias. **A coordenação pode pedir outros valores.**
- Pendente: editar limiares pelo Portal com histórico (doc 12); regras "visita sem relatório" e "oportunidades/editais" aguardam os módulos correspondentes.

## ACT-001: Ações e Minha mesa (2026-09-26)

- Decisões do usuário: Minha mesa substitui o Início para admin/coordenação; a Central do COORD-001 evolui para a visão da coordenação (alertas por regra viram "Sinais do Portal"); primeira entrega = MVP das seções 44/45.
- Ações são privadas (admin e coordenação); outra pessoa só vê o item em que é responsável ou aprovadora. No MVP a lista de responsáveis mostra só admin/coordenação.
- **Pendente do usuário:** convidar a conta da coordenadora (Andrea) no Portal com papel coordenação.
- Próximas etapas: Entrada/triagem, Bloqueios, Lembrar depois e decisões com opções (2); checklist, menções, ações no projeto/missão (3); templates, resumo semanal, e-mails (4).

## ACT-002: Entrada e lembrar depois (2026-09-26)

- Entrada é um estado do item (não lista separada): a triagem preserva o histórico. Adiar não muda o estado, só esconde até a data (08:00, fuso do curso).
- Correção: item da Entrada pode ser arquivado sem responsável; reaberto, volta para a Entrada.

## ACT-003: colaboração nas ações (2026-09-26)

- Menção não dá acesso: só dá para mencionar quem já participa da ação. Sem estado de "lido": responder na ação tira o aviso.
- Qualquer conta ativa pode ser responsável ou aprovadora; o nome dos participantes vem de uma função do banco que expõe só o nome de exibição, e só para quem pode ver a ação.
- Desmarcar passo do checklist não vai para o histórico (evita ruído); concluir vai.

## ACT-004: processos, resumos e e-mails (2026-09-26)

- Modelos de processo em código (versionados), não em tabela: editar pelo Portal fica para quando houver demanda. Processo não é missão (missão exige projeto).
- E-mails só para eventos que pedem ação de alguém; nunca para quem fez a mudança; um aviso por processo.
- **Pendente do usuário:** Resend (`RESEND_API_KEY`, `MAIL_FROM`), `MAIL_DISPATCH_SECRET` e um cron chamando `POST /api/mail/dispatch` (sugestão: a cada hora).
- Próximos modelos: FerroCard, Evento, Projeto de extensão, P&D, Missão internacional, Edital, Documento da coordenação, Portfólio de laboratório.

## PERF-002: desempenho (2026-10-09)

- Região das funções fixada em `gru1` no `vercel.json`: o banco está em `sa-east-1`. Mudar o Supabase de região exige mudar este arquivo junto.
- `getClaims()` no lugar de `getUser()`: a identidade vem do JWT verificado localmente (ES256). Um token roubado/encerrado em outro lugar continua válido até expirar (até 1 h), como em qualquer JWT; conta desativada é barrada na hora pelo `profile.status` no layout. Se o projeto voltar a uma chave simétrica (HS256), `getClaims` cai sozinho para `getUser` (mais lento, igualmente seguro).
- Cache da CDN para fotos públicas: 5 min frescas + até 1 h servidas enquanto revalida. Despublicar ou revogar consentimento continua valendo em minutos.

## TEST-001: projeto Supabase de testes (2026-10-09)

- Resolvida a pendência "projeto Supabase separado para testes": mesma conta do site, criado pelo usuário; o banco de testes recebe cópia só do conteúdo público.
- Fixtures nunca mais na produção: os scripts recusam `.env.test.local` ausente ou com o ref da produção.
- **Pendente do usuário:** criar o projeto e preencher `.env.test.local`; depois, remover as contas e2e antigas do Auth da produção.

## EXP-001, CAL-001, PROJ-002 (2026-10-15)

- **Experiências:** admin/coordenação publicam direto (decisão do usuário). Notícias seguem com aprovação por outra pessoa. A autorização das fotos é uma confirmação por experiência, registrada na nota de consentimento de cada arquivo.
- **Calendário:**
  - só o ano corrente e o próximo são editáveis, e anos anteriores ficam como registro;
  - o site mostra só o ano corrente;
  - o país é guardado por código ISO, para EN não mostrar nome em PT.
- **Projetos:** são permanentes. Sem datas; criar fica discreto e só para admin. Situação e alerta de 30 dias mantidos por decisão do usuário.
- **Pendente da coordenação:**
  - confirmar e cadastrar o Conexão ANPTrilhos 2026 e o Latin Rieles 2026 (só há fonte de imprensa);
  - decidir se os "Encontros 2026" do curso entram no calendário.
- **Pendente do usuário (de novo):** publicar o app OAuth do Google (modo Teste faz a conexão do Drive cair a cada 7 dias; caiu de novo antes de 15/10).

## DESIGN-D (2026-10-16)

- **Uso das skills:** a taste-skill e a impeccable entram como referência de qualidade, não como checklist (decisão do usuário). Padrões existentes ficam quando ajudam hierarquia, navegação, clareza ou identidade.
- **Tipografia:** fica a **Archivo** (escolhida pelo usuário depois do teste comparativo com Barlow e Geist em `/design-system/tipografia`). Vale só no site público; o Portal segue com a Geist. O "&" vem da Barlow (títulos: Barlow Condensed; texto: Barlow), por preferência do usuário pelo desenho clássico.
- **Logo:** o lockup vertical enviado em 16/10 (`public/brand/efm-logo-lockup.png`, 1122 × 1402, fundo transparente) é o **logo oficial**. Há duas versões oficiais, usadas sem alteração e **sem moldura branca**: `efm-logo-lockup.png` (letra preta, fundos claros: o site público e o Portal claro) e `efm-logo-lockup-white.png` (letra branca: Portal escuro e imagem de compartilhamento). A troca é por tema, só com CSS.
- **Menu:** Notícias continua no menu principal; Início passa a ser o logo no desktop.
- **Conteúdo:** nada inventado. Modalidades de cooperação seguem pendentes, e indicadores/parceiros do protótipo seguem em quarentena.
- **Pendente:**
  - fotos de projetos (capa pelo Portal) e de laboratórios (portfólio oficial, se a coordenação autorizar, ou Drive);
  - aprovação do usuário para o merge no `main`.

## MEDIA-002 e RETRO-001 (2026-12-02)

- **Incidente:** em 02/12 o site estava sem fotos e sem conteúdo. Duas causas juntas: o Supabase gratuito pausou por inatividade (o usuário restaurou) e o Drive estava revogado (app OAuth em modo Teste). Para não repetir:
  - cron diário, que consulta o banco e testa o Drive;
  - cache das miniaturas públicas no Storage;
  - ISR mantém a última página boa quando o banco falha.
- **Cache de fotos:** só miniaturas, nunca o original, e só de arquivo público, verificado e com consentimento. A autorização é conferida antes do cache a cada pedido. O cron apaga o que deixou de ser público.
- **Retrospectiva:**
  - sem conteúdo próprio, só experiências publicadas e projetos públicos;
  - números contados do site, e participantes só quando o texto publicado declara;
  - EN sem experiência EN fica pendente;
  - fica no menu principal o ano todo (a página mostra o ano mais recente com experiência publicada).
- **Atualizações:** Next 16.5.0, vitest 5.1.2 e `npm audit fix` (sharp e source-map-js). Versões principais novas (TypeScript 7, ESLint 10, `@supabase/ssr` 0.12, React 19.3) ficam para uma etapa própria.
- **Pendente do usuário:**
  - publicar o app OAuth do Google e reconectar o Drive;
  - depois, "Preparar fotos do site" e importar a experiência Cavalos de Ferro 2026 (02/12);
  - `CRON_SECRET` na Vercel (recomendado);
  - Resend e `MAIL_DISPATCH_SECRET`;
  - `.env.test.local`;
  - convite da Andrea.

## RETRO-002 (2026-12-02)

- **Lugar:** a Retrospectiva sai do menu principal e fica dentro do Curso, uma por ano (pedido do usuário). Links antigos redirecionam.
- **Formato:** página clara e animada como padrão; slides só pelo botão "Apresentar" (escolha do usuário).
- **Marcos do ano:** cadastrados pela administração/coordenação no Portal (escolha do usuário), sempre como rascunho primeiro. Lacuna `[CONTEÚDO PENDENTE]` impede a publicação.
- **Fontes de 2026:** rascunhos montados a partir do Drive (relação de atividades do estágio, edital e cronograma do Fundo Catarina) e do que o usuário disse no chat. O Fundo Catarina aparece como "selecionado, resultado final pendente".
- **Pendente:**
  - viagens da coordenação: destinos, datas e objetivos (não há fonte no Drive);
  - data exata da seleção no Fundo Catarina e do lançamento do site;
  - revisão e publicação dos rascunhos pela coordenação;
  - títulos em inglês dos marcos que ainda não têm.

## FLOW-003 (2026-12-05)

- **Progresso só no navegador:** as marcações do aluno ficam em `localStorage`, sem conta e sem envio ao servidor (o site público não coleta dados pessoais).
- **Trancada não se marca direto:** o cadeado mostra o que falta; "Marcar com os pré-requisitos" marca a cadeia inteira (cobre quem tem quebra de pré-requisito ou equivalência). Desmarcar não desmarca as dependentes.
- **Sugestão:** teto de aulas semanais escolhido pelo aluno (16 a 28, faixa do PDF); prioridade para pendências de fases anteriores e caminho crítico; optativas a partir do 1º slot (2016) ou da 6ª fase (demais). Não conhece oferta de turmas nem horários: o texto manda conferir no CAGR e com a coordenação.
- **Pendente da coordenação:** 2012 não informa horas de optativas no PDF (a barra mostra só o que foi cursado); confirmar a regra dos blocos I a IV de 2016 e se as 450 h/a de extensão de 2025 devem entrar no acompanhamento.

## FLOW-004 (2026-12-07)

- **Toque direto (decisão do usuário):** tocar no card marca/desmarca; detalhes pelo botão (i). Cores: verde cursada, azul pode cursar, vermelho trancada tocada, amarelo o que falta.
- **Sem esmaecer o resto** quando uma trancada é tocada: reduziria o contraste abaixo do AA.
- **Desmarcar não desmarca dependentes sozinho:** a barra avisa e oferece "Desmarcar também".

## AULAS-001 (2026-12-10)

- **Aulas fora do repositório do site (decisão do usuário):** as aulas são feitas e versionadas em `RaphaelRGR/aulas-ferroviaria`; o site só baixa `aulas.json` e `*/aulas/*.html` no build. Aba "Aulas" logo depois de "Curso".
- **Build com token e erro falha** (mantém o último deploy bom); sem token segue sem aulas.
- **Sem sandbox nas aulas:** o player usa `localStorage` (progresso e quiz), que não existe em origem isolada. Aulas rodam na origem do site, com CSP própria. Revisitar se forem para um subdomínio.
- **EN:** a página existe e avisa que as aulas são em português.
- **Pendente (repositório das aulas):** botão de volta para `/pt/aulas` dentro da aula; fonte embutida em vez do Google Fonts.

## AULAS-002 (2026-12-10)

- **Emblema por disciplina (pedido do usuário):** desenho próprio para Via Permanente e Locomotivas; as demais usam a placa com a sigla até ganharem o seu.
- **Aulas abrem embaixo do cartão** (não em outra página): a lista inteira continua numa só URL, com `#sigla` para abrir direto.
- **Pendente (repositório das aulas):** embutir as fontes (o chat das aulas propôs, ~150 KB por aula); decisão do usuário.

## AULAS-003 (2026-12-10)

- **Catálogo sem nome escrito à mão:** os nomes das disciplinas vêm das grades oficiais pelo código; disciplina que sair das duas grades some do catálogo.
- **Disciplinas sem aula aparecem** como "Aulas em breve" (pedido do usuário: "para a gente ver como fica"). Revisitar se a lista ficar longa demais sem aulas.
- **Gestão de Empreendimentos Ferroviários** (só grade 2016) ficou fora do catálogo; o emblema existe e volta com uma linha.
- **Fontes embutidas nas aulas:** Google Fonts saiu da CSP de `/aulas/` (pendência do AULAS-001/002 resolvida pelo repositório das aulas).
