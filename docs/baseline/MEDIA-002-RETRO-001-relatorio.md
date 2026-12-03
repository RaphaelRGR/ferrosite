# MEDIA-002 e RETRO-001: fotos que não somem e Retrospectiva 2026

Data: 2026-12-02 · Pedido:
- auditoria completa do que ficou pendente e das atualizações;
- o site "perdendo as fotos com o tempo": o Google Drive tem que ficar ativo o tempo todo;
- análise visual;
- novas experiências do Drive (Cavalos de Ferro de hoje, com as maquetes dos calouros);
- uma aba "Retrospectiva" com a Retrospectiva 2026, uma apresentação animada para alunos, direção e coordenação.

## Diagnóstico: por que as fotos sumiam

As fotos sumiam por três causas independentes, que se somavam:

| Causa | Efeito no site | Correção |
|---|---|---|
| **App OAuth do Google em modo Teste.** O Google expira o refresh token a cada 7 dias (`invalid_grant`). | A integração fica "revogada" e `/api/midia` deixa de buscar as fotos no Drive. Já tinha acontecido antes de 15/10. | Ação do usuário: publicar o app (Google Auth Platform → Público-alvo → Publicar app) e reconectar uma vez. Agora o Portal mostra a dica no próprio card da integração. |
| **Supabase gratuito pausa após ~7 dias sem atividade.** O DNS passa a responder NXDOMAIN. | Toda leitura do site falhava. O ISR guardava a página **vazia** (sem experiências, projetos 404) por 5 min, e de novo a cada revalidação. | O cron diário (`/api/cron/manutencao`) consulta o banco todo dia, então o projeto não pausa mais. Leituras públicas com erro agora **lançam** fora do build, e o Next mantém a última página boa (stale-if-error). |
| **Foto pública dependia do Drive ao vivo.** | Com o Drive fora do ar, toda capa e galeria some. | Cache de miniaturas no Supabase Storage (abaixo). |

## Entregue: MEDIA-002 (fotos independentes do Drive)

| Parte | Onde | Como |
|---|---|---|
| Cache de miniaturas | `src/lib/files/media-cache.ts` | Bucket **privado** `media-cache` (criado sozinho, 5 MB por arquivo, só imagens), com caminho `<arquivo>/<largura>.webp` (ou `.jpg` para compartilhamento). Lido só pelo servidor (service role). |
| Rota de mídia | `src/app/api/midia/[id]/route.ts` | A autorização vem primeiro (`public_file_info`: público, verificado, com consentimento). Depois o cache; se faltar, o Drive, e a cópia é guardada em segundo plano (`after`). O original (sem `w`) continua só pelo Drive. Despublicar ou revogar o consentimento continua valendo: a autorização é conferida a cada pedido, antes do cache. |
| Leituras públicas | `src/lib/content/public.ts` | `read()` registra a falha e, fora do build, lança `PublicDataUnavailable`, para o ISR manter a última versão boa. Fotos aparecem se o Drive está conectado **ou** se há cache (`isMediaServable`). |
| Manutenção diária | `src/lib/files/maintenance.ts`, `src/app/api/cron/manutencao/route.ts`, `vercel.json` (09:00 UTC = 06:00 em Brasília) | Faz quatro coisas, nesta ordem: 1. consulta o banco (evita a pausa); 2. testa o Drive e registra o estado; 3. completa o cache de todas as fotos públicas (capas primeiro, em todas as larguras do site, mais o JPG de compartilhamento); 4. apaga do cache o que deixou de ser público, só se todas as consultas deram certo. Com `CRON_SECRET`, só a Vercel roda a versão completa. Sem a variável, roda uma versão curta, que não faz nada além do que uma visita já faria. Com `CRON_SECRET` e o e-mail configurados, também enfileira os lembretes de prazo das ações e entrega a fila de e-mails (o cron que faltava para `/api/mail/dispatch`). |
| Portal | Configurações → Integrações; aviso no layout | Card "Fotos do site" com o número de fotos guardadas e o botão "Preparar fotos do site" (roda a manutenção na hora, com auditoria `media.warm`). Para admin/coordenação, faixa no topo do Portal quando o Drive não está conectado, com link para reconectar. |
| Testes | `tests/unit/media-cache.test.ts` | Seis testes, incluindo o bucket recriado depois de apagado. |

**Limite conhecido:** foto que nunca foi vista nem preparada **enquanto o Drive estava conectado** não tem cópia. Por isso, depois de reconectar, vale clicar uma vez em "Preparar fotos do site".

## Entregue: RETRO-001 (Retrospectiva)

| Parte | Onde | Como |
|---|---|---|
| Rotas | `/[locale]/retrospectiva` (ano mais recente) e `/[locale]/retrospectiva/<ano>` | ISR de 5 min. Ano sem experiência publicada: 404 no PT; no EN, página de pendência (sem cair no PT). Imagem de compartilhamento: a primeira capa do ano. |
| Dados | `src/lib/content/retrospective.ts` | Nada próprio: só experiências publicadas (fotos autorizadas) e projetos públicos. Os números são contados do que está no site. Participantes só quando o texto publicado declara ("31 participantes"); nada é estimado. Ano pelo fuso do curso. |
| Apresentação | `src/components/public/retrospective/*` | Palco escuro, um slide por vez. Sequência: capa (logo branco oficial, 2026 grande, mosaico das fotos), o ano em números (contagem animada), a linha do ano (estações em ordem, clicáveis), um capítulo por experiência (foto com zoom lento, estação, tipo, data, local, resumo, participantes, tira de fotos), projetos, vídeo (um Short por vez, como no resto do site) e encerramento. |
| Navegação | `RetroDeck.tsx` | Setas, espaço, Home/End, deslizar no celular, endereço por slide (`#s-5`), trilho de progresso com a locomotiva, tela cheia (F) e reprodução automática (9 s por slide, para telão). Sem JS, os slides viram uma página longa. Slides fora de cena ficam `inert`, e só o atual e os vizinhos baixam fotos. Movimento reduzido desliga as animações. |
| Menu | cabeçalho e rodapé | "Retrospectiva" depois de "Experiências". |
| Testes | `tests/unit/retrospective.test.ts` | Participantes declarados (PT/EN), ano no fuso, anos válidos, contagem e título curto. |

Texto visível sem travessão. Nenhum nome de pessoa: os capítulos usam só o que já foi publicado.

## Atualizações e segurança

O `npm audit` apontou **Next.js 16.3.5 com falhas críticas**, entre elas execução remota de código no `next/og` (usado nas imagens de compartilhamento) e SSRF no otimizador de imagens (usado pelas miniaturas dos Shorts). Também havia falhas altas no `sharp` e no `source-map-js`.

Atualizados, com versão fixa:
- `next` e `eslint-config-next` 16.5.0;
- `vitest` 5.1.2;
- `sharp` 0.35.6 e `source-map-js` 1.3.0, por `npm audit fix`.

Resultado: `npm audit` com 0 vulnerabilidades.

Atualizações maiores ficaram de fora de propósito, porque trocam de versão principal e merecem etapa própria:
- TypeScript 7;
- ESLint 10;
- `@supabase/ssr` 0.12;
- React 19.3.

## Pendências (consolidado da auditoria)

**Do usuário (bloqueiam funcionalidades):**

1. **Publicar o app OAuth do Google e reconectar o Drive.** Sem isso, a conexão cai a cada 7 dias. Depois de reconectar:
   - clicar em "Preparar fotos do site";
   - importar a experiência **Cavalos de Ferro 2026**, de 02/12. A pasta está no Drive; a importação pelo Portal precisa do Drive conectado.
2. **`CRON_SECRET` na Vercel**, opcional mas recomendado. Libera a manutenção completa e os e-mails pelo cron.
3. **Resend**: `RESEND_API_KEY`, `MAIL_FROM` e `MAIL_DISPATCH_SECRET`. Até lá a fila de e-mails acumula sem perda.
4. **`.env.test.local`** do projeto Supabase de testes (TEST-001). Sem ele, o e2e não roda.
5. Convidar a conta da coordenadora (Andrea) com papel coordenação (ACT-001).

**Da coordenação:**

- Fotos de projetos e de laboratórios.
- Conexão ANPTrilhos e Latin Rieles no calendário.
- Encontros do curso.
- Itens de `docs/CLEANUP_PENDING.md`:
  - Questões;
  - Simuladores;
  - conta de serviço;
  - design-system em produção.
- Privacidade:
  - encarregado de dados;
  - prazos de retenção;
  - lista oficial de operadores.
