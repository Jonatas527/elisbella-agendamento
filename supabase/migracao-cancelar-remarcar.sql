-- Elisbella — migração: cancelar/remarcar por link secreto
-- Como usar: Supabase > seu projeto > SQL Editor > cole tudo > Run.
-- Seguro rodar mais de uma vez. Não apaga nem altera agendamentos existentes
-- (eles ganham um token automaticamente).

create extension if not exists pgcrypto;

-- Token secreto de cada agendamento (vai no link da cliente).
alter table public.agendamentos
  add column if not exists token uuid not null default gen_random_uuid();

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
