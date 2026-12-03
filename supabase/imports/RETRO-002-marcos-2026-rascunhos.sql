-- RETRO-002: marcos de 2026 encontrados no Drive do curso, como RASCUNHO (nada aparece no site).
-- Rodar UMA vez no SQL Editor do Supabase, depois do `npm run db:push` (migration 20261203000100).
-- Pode rodar de novo sem duplicar: cada título só entra se ainda não existir em 2026.
-- Revisar, completar e publicar em Portal → Retrospectiva. Sem nomes de pessoas.
-- Fontes (nota interna, não aparece no site): "Relacao_Atividades_Estagio_EFM_UFSC_2026" (abr–out/2026),
-- "EditalProjetos2027FundoCatarina.pdf", "Cavalos_de_Ferro_Cronograma_Fundo_Catarina" e o pedido no chat de 02/12/2026.

with author as (
  select id from public.profile where global_role = 'admin' and status = 'active' order by created_at limit 1
), drafts (position, kind, happened_on, title, summary, title_en, summary_en, source_note) as (
  values
    (10, 'conquista'::public.year_highlight_kind, null::date,
     'Cavalos de Ferro selecionado no Fundo Catarina',
     'A proposta da equipe de competição Cavalos de Ferro foi selecionada no edital de projetos 2027 do Fundo Catarina. O resultado final ainda não saiu. O plano prevê a primeira competição regional piloto em Joinville.',
     'Cavalos de Ferro selected by the Fundo Catarina',
     'The Cavalos de Ferro competition team''s proposal was selected in the Fundo Catarina 2027 projects call. The final result is still pending. The plan includes the first regional pilot competition in Joinville.',
     'Chat 02/12/2026 (selecionados, ainda não aprovados); Drive: EditalProjetos2027FundoCatarina.pdf (inscrições 23/09 a 23/10/2026) e Cavalos_de_Ferro_Cronograma_Fundo_Catarina (6 meses, R$ 16 mil pedidos). Conferir a data da seleção.'),
    (20, 'parceria', null,
     'Mais empresas perto do curso',
     'Visitas técnicas e palestras com Lanfranco, Ferrovia Tereza Cristina (FTC), RUMO e VIBTECH aproximaram o curso das empresas do setor ao longo do ano.',
     'More companies close to the programme',
     'Technical visits and talks with Lanfranco, Ferrovia Tereza Cristina (FTC), RUMO and VIBTECH brought the programme closer to rail companies throughout the year.',
     'Drive: Relacao_Atividades_Estagio_EFM_UFSC_2026 (Lanfranco 29/04, FTC 15/05, RUMO 18/06, VIBTECH 24/06, palestra RUMO 08/07, RUMO Araucária 23/09). Acrescentar outras empresas da rede, se houver.'),
    (30, 'viagem', null,
     'Viagens da coordenação',
     '[CONTEÚDO PENDENTE] destinos, datas e objetivo de cada viagem da coordenação em 2026.',
     '', '',
     'Pedido no chat de 02/12/2026. Nenhuma fonte no Drive: completar com a coordenação antes de publicar.'),
    (40, 'projeto', '2026-08-05',
     'Portfólio dos laboratórios para empresas',
     'Doze laboratórios do campus reunidos num portfólio para empresas, organizado por capacidade e aplicação no setor ferroviário.',
     'Laboratory portfolio for companies',
     'Twelve campus laboratories gathered in a portfolio for companies, organised by capability and railway application.',
     'Drive: Relacao_Atividades_Estagio_EFM_UFSC_2026 (portfólio entregue em 05/08/2026).'),
    (50, 'projeto', null,
     'Primeiro lote dos FerroCards',
     'O primeiro lote das cartas FerroCards foi impresso, com a carta da Ferrovia Tereza Cristina conferida junto à empresa.',
     'First batch of FerroCards',
     'The first batch of FerroCards was printed, with the Ferrovia Tereza Cristina card checked with the company.',
     'Drive: Relacao_Atividades_Estagio_EFM_UFSC_2026 (lote impresso em julho; dia não informado).'),
    (60, 'projeto', null,
     'Site do curso no ar',
     'O site público do curso entrou no ar, com experiências, projetos, calendário ferroviário e o fluxograma curricular interativo.',
     'Programme website launched',
     'The programme''s public website went live, with experiences, projects, a railway calendar and the interactive curriculum flowchart.',
     'Drive: Relacao_Atividades_Estagio_EFM_UFSC_2026 (versão pública do FerroSite). Conferir a data de lançamento.'),
    (70, 'evento', '2026-12-02',
     'Cavalos de Ferro com os calouros',
     'Competição Cavalos de Ferro com as maquetes construídas pelos calouros.',
     'Cavalos de Ferro with first-year students',
     'Cavalos de Ferro competition with models built by first-year students.',
     'Chat 02/12/2026; fotos na pasta do Drive do dia (importar como experiência pelo Portal).'),
    (80, 'projeto', null,
     'Proposta do Ferrovia nas Escolas 2027',
     'O curso preparou a proposta do Ferrovia nas Escolas para 2027, para levar o setor ferroviário às escolas da região.',
     '', '',
     'Drive: Relacao_Atividades_Estagio_EFM_UFSC_2026 (proposta). Publicar só se a coordenação quiser divulgar uma proposta.')
)
insert into public.year_highlight (year, happened_on, position, kind, title, summary, title_en, summary_en, source_note, status, created_by, updated_by)
select 2026, d.happened_on, d.position, d.kind, d.title, d.summary, d.title_en, d.summary_en, d.source_note, 'draft', a.id, a.id
  from drafts d cross join author a
 where not exists (select 1 from public.year_highlight h where h.year = 2026 and h.title = d.title);
