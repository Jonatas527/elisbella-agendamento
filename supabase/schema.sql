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
  token uuid not null default gen_random_uuid(), -- link secreto p/ cancelar/remarcar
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

-- ------------------------------------------- cancelar/remarcar por link

create unique index if not exists agendamentos_token_unico
  on public.agendamentos (token);

-- --------------------------------------------------------------------- RPCs
-- Todas security definer com search_path fixo: o público continua SEM ler a
-- tabela agendamentos direto; só age quem tem o token certo do agendamento.

-- Criar agendamento e devolver id + token (o insert direto não retorna a
-- linha para anon, porque a leitura da tabela é só da Elisangela logada).
create or replace function public.criar_agendamento(
  p_servico_id uuid,
  p_nome text,
  p_whatsapp text,
  p_inicio timestamptz,
  p_fim timestamptz
)
returns table (id uuid, token uuid)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_fim <= p_inicio or p_inicio <= now() then
    raise exception 'horario_invalido';
  end if;
  if coalesce(trim(p_nome), '') = '' or coalesce(trim(p_whatsapp), '') = '' then
    raise exception 'dados_invalidos';
  end if;
  return query
    insert into public.agendamentos (servico_id, cliente_nome, cliente_whatsapp, inicio, fim)
    values (p_servico_id, trim(p_nome), trim(p_whatsapp), p_inicio, p_fim)
    returning agendamentos.id, agendamentos.token;
end;
$$;

-- Buscar um agendamento pelo token (só os dados dele, nada de outras clientes).
create or replace function public.buscar_agendamento(p_token uuid)
returns table (
  servico_nome text,
  duracao_min integer,
  inicio timestamptz,
  fim timestamptz,
  cliente_nome text,
  status text
)
language sql
security definer
set search_path = public
stable
as $$
  select s.nome, s.duracao_min, a.inicio, a.fim, a.cliente_nome, a.status
  from public.agendamentos a
  join public.servicos s on s.id = a.servico_id
  where a.token = p_token;
$$;

-- Cancelar pelo token: só se estiver confirmado e ainda não tiver passado.
create or replace function public.cancelar_agendamento(p_token uuid)
returns table (ok boolean, motivo text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_inicio timestamptz;
begin
  select status, inicio into v_status, v_inicio
  from public.agendamentos
  where token = p_token
  for update;

  if not found then
    return query select false, 'nao_encontrado';
  elsif v_status = 'cancelado' then
    return query select false, 'ja_cancelado';
  elsif v_inicio <= now() then
    return query select false, 'ja_passou';
  else
    update public.agendamentos set status = 'cancelado' where token = p_token;
    return query select true, 'cancelado';
  end if;
end;
$$;

-- Remarcar pelo token: mantém a duração; a trava de exclusão da tabela
-- barra qualquer conflito com outro agendamento confirmado.
create or replace function public.remarcar_agendamento(
  p_token uuid,
  p_inicio timestamptz
)
returns table (ok boolean, motivo text, inicio timestamptz, fim timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_inicio timestamptz;
  v_duracao interval;
  v_novo_fim timestamptz;
begin
  select status, agendamentos.inicio, agendamentos.fim - agendamentos.inicio
    into v_status, v_inicio, v_duracao
  from public.agendamentos
  where token = p_token
  for update;

  if not found then
    return query select false, 'nao_encontrado', null::timestamptz, null::timestamptz;
    return;
  end if;
  if v_status = 'cancelado' then
    return query select false, 'ja_cancelado', null::timestamptz, null::timestamptz;
    return;
  end if;
  if v_inicio <= now() then
    return query select false, 'ja_passou', null::timestamptz, null::timestamptz;
    return;
  end if;
  if p_inicio <= now() then
    return query select false, 'horario_invalido', null::timestamptz, null::timestamptz;
    return;
  end if;

  v_novo_fim := p_inicio + v_duracao;
  begin
    update public.agendamentos
    set inicio = p_inicio, fim = v_novo_fim
    where token = p_token;
  exception
    when exclusion_violation then
      return query select false, 'horario_ocupado', null::timestamptz, null::timestamptz;
      return;
  end;

  return query select true, 'remarcado', p_inicio, v_novo_fim;
end;
$$;

-- Quem pode chamar as RPCs (a proteção é o token, não o login).
revoke all on function public.criar_agendamento(uuid, text, text, timestamptz, timestamptz) from public;
revoke all on function public.buscar_agendamento(uuid) from public;
revoke all on function public.cancelar_agendamento(uuid) from public;
revoke all on function public.remarcar_agendamento(uuid, timestamptz) from public;

grant execute on function public.criar_agendamento(uuid, text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.buscar_agendamento(uuid) to anon, authenticated;
grant execute on function public.cancelar_agendamento(uuid) to anon, authenticated;
grant execute on function public.remarcar_agendamento(uuid, timestamptz) to anon, authenticated;
