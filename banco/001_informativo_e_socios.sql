create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.socios (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now()
);
alter table public.socios enable row level security;
revoke all on public.socios from anon, authenticated;
grant select on public.socios to authenticated;
create policy "socio le o proprio cadastro" on public.socios
  for select to authenticated using (user_id = (select auth.uid()));

create function private.eh_socio() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.socios where user_id = (select auth.uid())) $$;
revoke all on function private.eh_socio() from public, anon;
grant execute on function private.eh_socio() to authenticated;

create table public.textos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 90),
  tipo text not null check (tipo in ('nota','artigo')),
  area text not null check (length(area) between 1 and 40),
  titulo text not null check (length(titulo) between 1 and 160),
  resumo text not null default '' check (length(resumo) <= 600),
  corpo text not null default '' check (length(corpo) <= 40000),
  fonte_nome text not null default '' check (length(fonte_nome) <= 160),
  fonte_url text not null default '' check (fonte_url = '' or fonte_url ~ '^https://'),
  autor text not null default '' check (length(autor) <= 80),
  status text not null default 'rascunho' check (status in ('rascunho','publicado')),
  publicado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index textos_publicados on public.textos (publicado_em desc) where status = 'publicado';

create function private.textos_datas() returns trigger
language plpgsql set search_path = ''
as $$ begin
  new.atualizado_em := now();
  if new.status = 'publicado' and new.publicado_em is null then new.publicado_em := now(); end if;
  if new.status = 'rascunho' then new.publicado_em := null; end if;
  return new;
end $$;
create trigger textos_datas before insert or update on public.textos
  for each row execute function private.textos_datas();

alter table public.textos enable row level security;
revoke all on public.textos from anon, authenticated;
grant select on public.textos to anon, authenticated;
grant insert, update, delete on public.textos to authenticated;
create policy "visitante le publicados" on public.textos
  for select to anon using (status = 'publicado');
create policy "leitura com login" on public.textos
  for select to authenticated using (status = 'publicado' or (select private.eh_socio()));
create policy "socio cria" on public.textos
  for insert to authenticated with check ((select private.eh_socio()));
create policy "socio edita" on public.textos
  for update to authenticated using ((select private.eh_socio())) with check ((select private.eh_socio()));
create policy "socio apaga" on public.textos
  for delete to authenticated using ((select private.eh_socio()));
