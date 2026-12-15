-- Elisbella — schema do Supabase
-- Como usar: Supabase > seu projeto > SQL Editor > cole tudo > Run.
-- Pode rodar de novo sem duplicar os serviços (usa "on conflict do nothing").

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ------------------------------------------------------------------ tabelas

create table if not exists public.servicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  preco numeric(10, 2),              -- null = aparece "consultar"
  duracao_min integer not null check (duracao_min > 0),
  ativo boolean not null default true,
  ordem integer not null default 0
);

create table if not exists public.config (
  id integer primary key check (id = 1),
  por_do_sol time not null default '18:50',
  almoco_inicio time not null default '12:00',
  almoco_fim time not null default '13:00'
);

create table if not exists public.bloqueios (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  motivo text,
  created_at timestamptz not null default now()
);

create table if not exists public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  servico_id uuid not null references public.servicos (id),
  cliente_nome text not null,
  cliente_whatsapp text not null,
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  status text not null default 'confirmado' check (status in ('confirmado', 'cancelado')),
  created_at timestamptz not null default now(),
  -- Trava no banco: dois agendamentos confirmados nunca se sobrepõem,
  -- mesmo se duas clientes clicarem ao mesmo tempo.
  constraint agendamentos_sem_conflito
    exclude using gist (tstzrange(inicio, fim) with &&)
    where (status = 'confirmado')
);

-- View pública SÓ com horários ocupados (sem nome, sem WhatsApp).
-- É ela que o site usa para esconder horário ocupado das outras clientes.
create or replace view public.horarios_ocupados as
  select inicio, fim from public.agendamentos where status = 'confirmado'
  union all
  select inicio, fim from public.bloqueios;

-- ---------------------------------------------------------------------- RLS

alter table public.servicos enable row level security;
alter table public.config enable row level security;
alter table public.bloqueios enable row level security;
alter table public.agendamentos enable row level security;

-- Serviços: qualquer pessoa lê os ativos; só logada (Elisangela) edita.
drop policy if exists "servicos leitura publica" on public.servicos;
create policy "servicos leitura publica" on public.servicos
  for select to anon, authenticated using (ativo or auth.role() = 'authenticated');
drop policy if exists "servicos edicao logada" on public.servicos;
create policy "servicos edicao logada" on public.servicos
  for all to authenticated using (true) with check (true);

-- Config (pôr do sol, almoço): leitura pública, edição só logada.
drop policy if exists "config leitura publica" on public.config;
create policy "config leitura publica" on public.config
  for select to anon, authenticated using (true);
drop policy if exists "config edicao logada" on public.config;
create policy "config edicao logada" on public.config
  for update to authenticated using (true) with check (true);

-- Bloqueios: público NÃO lê a tabela (só a view de horários); logada faz tudo.
drop policy if exists "bloqueios logada" on public.bloqueios;
create policy "bloqueios logada" on public.bloqueios
  for all to authenticated using (true) with check (true);

-- Agendamentos: público só INSERE (agendar). Ler/editar/cancelar: só logada.
-- Assim nome e WhatsApp das clientes nunca aparecem para visitantes.
drop policy if exists "agendamentos inserir publico" on public.agendamentos;
create policy "agendamentos inserir publico" on public.agendamentos
  for insert to anon, authenticated
  with check (status = 'confirmado' and fim > inicio and inicio > now());
drop policy if exists "agendamentos logada" on public.agendamentos;
create policy "agendamentos logada" on public.agendamentos
  for select to authenticated using (true);
drop policy if exists "agendamentos atualizar logada" on public.agendamentos;
create policy "agendamentos atualizar logada" on public.agendamentos
  for update to authenticated using (true) with check (true);
drop policy if exists "agendamentos apagar logada" on public.agendamentos;
create policy "agendamentos apagar logada" on public.agendamentos
  for delete to authenticated using (true);

grant select on public.horarios_ocupados to anon, authenticated;

-- --------------------------------------------------------------------- seed

insert into public.config (id, por_do_sol, almoco_inicio, almoco_fim)
values (1, '18:50', '12:00', '13:00')
on conflict (id) do nothing;

insert into public.servicos (nome, preco, duracao_min, ordem) values
  ('Unhas tradicionais', null, 60, 1),
  ('Alongamento em molde F1', null, 120, 2),
  ('Soft gel', null, 90, 3),
  ('Blindagem', null, 60, 4),
  ('Banho de gel', null, 90, 5),
  ('Plástica dos pés', null, 60, 6),
  ('SPA dos pés', null, 90, 7)
on conflict (nome) do nothing;

-- Permissões de acesso às tabelas (a RLS acima continua valendo por cima disso)
grant select on public.servicos to anon, authenticated;
grant select on public.config to anon, authenticated;
grant insert on public.agendamentos to anon, authenticated;
grant select, insert, update, delete on public.servicos to authenticated;
grant update on public.config to authenticated;
grant select, insert, update, delete on public.bloqueios to authenticated;
grant select, update, delete on public.agendamentos to authenticated;
