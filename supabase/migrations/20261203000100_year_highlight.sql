-- RETRO-002: marcos do ano na Retrospectiva (conquistas, parcerias, viagens da coordenação, editais...).
-- Administração/coordenação cadastram de qualquer ano; nasce como rascunho e só aparece no site depois
-- de publicado. A foto é opcional e só sai na projeção pública se o arquivo for público, verificado e com
-- consentimento (o mesmo critério das capas de projeto). A nota de fonte é interna.

create type public.year_highlight_kind as enum ('conquista', 'parceria', 'projeto', 'evento', 'viagem', 'ensino', 'outro');
create type public.year_highlight_status as enum ('draft', 'published');

create table public.year_highlight (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year between 2020 and 2100),
  -- dia exato quando se sabe; sem dia, o marco vale para o ano (aparece depois dos datados)
  happened_on date,
  title text not null check (length(title) between 3 and 160),
  title_en text not null default '' check (length(title_en) <= 160),
  summary text not null default '' check (length(summary) <= 600),
  summary_en text not null default '' check (length(summary_en) <= 600),
  kind public.year_highlight_kind not null default 'outro',
  cover_file_id uuid references public.file_asset (id) on delete set null,
  url text not null default '' check (url = '' or url ~ '^https?://[^\s]+$'),
  status public.year_highlight_status not null default 'draft',
  -- ordem dentro do ano (menor primeiro); empate pela data
  position integer not null default 100 check (position between 0 and 1000),
  source_note text not null default '' check (length(source_note) <= 500),
  created_by uuid not null references public.profile (id),
  updated_by uuid not null references public.profile (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  constraint year_highlight_date_in_year check (happened_on is null or extract(year from happened_on)::integer = year)
);
create index year_highlight_year_idx on public.year_highlight (year, position, happened_on);
create trigger year_highlight_touch before update on public.year_highlight for each row execute function public.touch_updated_at();

-- Remoção e publicação ficam na auditoria.
create or replace function public.audit_year_highlight()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public.log_audit('year_highlight.deleted', 'year_highlight', old.id::text, 'ok', jsonb_build_object('year', old.year, 'title', old.title));
    return old;
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform public.log_audit('year_highlight.' || new.status::text, 'year_highlight', new.id::text, 'ok', jsonb_build_object('year', new.year, 'title', new.title));
  end if;
  return new;
end $$;
create trigger year_highlight_audit after update or delete on public.year_highlight
  for each row execute function public.audit_year_highlight();

alter table public.year_highlight enable row level security;
create policy year_highlight_select on public.year_highlight for select to authenticated
  using (public.is_project_overseer());
create policy year_highlight_insert on public.year_highlight for insert to authenticated
  with check (public.is_project_overseer() and created_by = auth.uid() and updated_by = auth.uid());
create policy year_highlight_update on public.year_highlight for update to authenticated
  using (public.is_project_overseer()) with check (public.is_project_overseer() and updated_by = auth.uid());
create policy year_highlight_delete on public.year_highlight for delete to authenticated
  using (public.is_project_overseer());
grant select, insert, update, delete on public.year_highlight to authenticated;
-- só a tabela nova: um revoke geral apagaria os grants das views públicas do site
revoke all on public.year_highlight from anon;

-- Projeção pública: só publicados, sem nota de fonte nem autoria; foto só se puder ser pública.
create view public.public_year_highlight with (security_invoker = false) as
  select h.id, h.year, h.happened_on, h.title, h.title_en, h.summary, h.summary_en, h.kind, h.url, h.position,
         (select f.id from public.file_asset f
           where f.id = h.cover_file_id and f.status = 'verified' and f.classification = 'public' and f.consent in ('granted', 'not_required')) as cover_file_id
    from public.year_highlight h
   where h.status = 'published';
grant select on public.public_year_highlight to anon, authenticated;

-- A foto de um marco publicado passa a poder ser servida por /api/midia (mesmos critérios de antes,
-- mais o vínculo com um marco publicado).
create or replace function public.public_file_info(p_file uuid)
returns table (external_id text, mime_type text, name text, size_bytes bigint, content_hash text)
language sql stable security definer set search_path = public as $$
  select f.external_id, f.mime_type, f.name, f.size_bytes, f.content_hash
    from public.file_asset f
    join public.file_type_allowlist a on a.mime_type = f.mime_type and a.gallery
   where f.id = p_file
     and f.provider = 'google_drive'
     and f.status = 'verified'
     and f.classification = 'public'
     and f.consent in ('granted', 'not_required')
     and (
       exists (select 1 from public.publication p where (p.cover_file_id = f.id or f.id = any (p.gallery_file_ids)) and p.unpublished_at is null and p.published_at <= now())
       or exists (select 1 from public.site_image s where s.file_id = f.id)
       or exists (select 1 from public.project_file pf join public.project p on p.id = pf.project_id
                   where pf.file_id = f.id and pf.kind in ('cover', 'gallery') and p.classification = 'public' and p.status::text in ('planned', 'active', 'paused', 'completed'))
       or exists (select 1 from public.year_highlight h where h.cover_file_id = f.id and h.status = 'published')
     )
$$;
