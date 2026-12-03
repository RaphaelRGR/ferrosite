# RETRO-002: Retrospectiva dentro do Curso, por ano, com marcos cadastrados no Portal

Data: 2026-12-02 · Pedido do usuário:
- a Retrospectiva "pode ficar muito mais bonita";
- sair do menu principal e morar dentro do Curso, uma por ano (2026, 2027, 2028...);
- mostrar tudo o que o curso fez no ano, inclusive o que não é visita nem palestra: a seleção no Fundo Catarina (Cavalos de Ferro, ainda não aprovada), a rede de empresas, as viagens da coordenação.

Escolhas do usuário: **página animada** (com botão "Apresentar" para os slides), marcos **cadastrados pelo Portal**, e **procurar no Drive** para deixar os marcos de 2026 como rascunho.

## Entregue

| Parte | Onde | Como |
|---|---|---|
| Marcos do ano (banco) | `supabase/migrations/20261203000100_year_highlight.sql` | Tabela `year_highlight`: ano, data opcional (dentro do ano), título e texto PT/EN, tipo (conquista, parceria, projeto, evento, viagem, ensino, outro), foto do acervo, link, ordem, nota de fonte interna, rascunho/publicado. RLS: só administração/coordenação leem e escrevem. Publicar, voltar a rascunho e remover ficam na auditoria. View pública `public_year_highlight`: só publicados, sem nota nem autoria, e com foto só se o arquivo for verificado, público e com consentimento. `public_file_info` passa a aceitar a foto de um marco publicado. |
| Portal | `/portal/retrospectiva` (menu "Retrospectiva", admin/coordenação) | Uma aba por ano, sempre com o ano atual, mais "Outro ano". Cadastrar, editar (`?editar=`), publicar ou voltar a rascunho, e remover. A foto vem do acervo já liberado. Texto com `[CONTEÚDO PENDENTE]` não publica. Sem título em inglês, o marco não aparece no site em inglês. |
| Site: página do ano | `/[locale]/curso/retrospectiva/<ano>` | Página clara, no visual do site, revelada pela rolagem: <br>1. capa com o ano grande (algarismos que sobem), colagem de fotos e o trem que atravessa o trilho; <br>2. o ano em números (contagem animada, faixa escura); <br>3. marcos do ano (o principal em destaque); <br>4. a linha do ano mês a mês, que junta experiências e marcos datados, com o trilho que se pinta de laranja conforme a rolagem; <br>5. fotos; <br>6. projetos; <br>7. vídeo (um por vez); <br>8. encerramento com os outros anos. |
| Site: apresentação | `/[locale]/curso/retrospectiva/<ano>/apresentacao` | Os slides da RETRO-001, agora com o slide "Marcos de <ano>". `noindex`: o canônico é a página. |
| Site: índice e Curso | `/[locale]/curso/retrospectiva` e a seção "Retrospectivas" na página do Curso | Um cartão por ano, com a foto, o número de experiências e marcos e o link. |
| Menu | cabeçalho e rodapé | "Retrospectiva" saiu. Os endereços antigos (`/retrospectiva`, `/retrospectiva/<ano>`) redirecionam (308) para os novos. |
| Rascunhos de 2026 | `supabase/imports/RETRO-002-marcos-2026-rascunhos.sql` | Oito marcos tirados do Drive, todos **rascunho** e sem nomes de pessoas: <br>- Fundo Catarina (resultado pendente); <br>- empresas (Lanfranco, FTC, RUMO, VIBTECH); <br>- viagens da coordenação (`[CONTEÚDO PENDENTE]`, sem fonte no Drive); <br>- portfólio dos laboratórios; <br>- FerroCards; <br>- site no ar; <br>- Cavalos de Ferro com os calouros; <br>- Ferrovia nas Escolas 2027. <br>O script roda uma vez e não duplica. |
| Testes | `tests/rls/year-highlight.test.ts`, `tests/unit/retrospective.test.ts`, `tests/unit/portal-shell.test.ts` | RLS (acesso, view pública, foto, auditoria, importação dos rascunhos), ordem dos marcos, EN sem cair no PT, linha do ano por mês, data dentro do ano, lacuna marcada. |

Nada é inventado: os marcos só aparecem depois que a coordenação publica, e as viagens ficam com `[CONTEÚDO PENDENTE]` até alguém informar destinos e datas.

## Ordem de implantação

1. `npm run db:push`: aplica a migration. Se o código for antes, o site continua funcionando só com as experiências (a leitura dos marcos tolera a tabela ausente).
2. Rodar `supabase/imports/RETRO-002-marcos-2026-rascunhos.sql` no SQL Editor do Supabase.
3. Revisar e publicar em Portal → Retrospectiva.

## Verificação

- `npm run typecheck`, `npm test` (unit), `npm run test:rls` (17 arquivos, 110 testes), `npm run lint`, `npm run build`.
- Conferência visual no `next dev` em 1366 × 860 e 375 × 812: índice, página do ano (com marcos de exemplo injetados só localmente), apresentação (slide dos marcos e links da linha para os capítulos) e a seção no Curso.
