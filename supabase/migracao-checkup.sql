-- Elisbella — migração do check-up geral (15/12/2026)
-- Como usar: Supabase > SQL Editor > cole tudo > Run. Seguro rodar de novo.
-- Endurece as reservas: o banco passa a recusar agendamento fora do horário
-- de atendimento, no almoço, com duração diferente da do serviço, serviço
-- desativado ou WhatsApp inválido — mesmo se alguém chamar a API direto,
-- sem passar pelo site. Não apaga nem altera agendamentos existentes.

-- Valida janela de atendimento + almoço + alinhamento de 30 min, tudo no
-- fuso America/Sao_Paulo (seg-qui 9-20, sex 9-pôr do sol, sáb pôr do sol-20,
-- dom 10-20).
create or replace function public.validar_horario(
  p_inicio timestamptz,
  p_fim timestamptz,
  p_duracao_min integer
)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cfg public.config%rowtype;
  v_local timestamp := p_inicio at time zone 'America/Sao_Paulo';
  v_dow integer := extract(isodow from v_local); -- 1 seg ... 7 dom
  v_inicio_min integer := extract(hour from v_local) * 60 + extract(minute from v_local);
  v_fim_min integer := v_inicio_min + p_duracao_min;
  v_abre integer;
  v_fecha integer;
  v_sol integer;
  v_almoco_ini integer;
  v_almoco_fim integer;
begin
  select * into v_cfg from public.config where id = 1;
  v_sol := extract(hour from v_cfg.por_do_sol) * 60 + extract(minute from v_cfg.por_do_sol);
  v_almoco_ini := extract(hour from v_cfg.almoco_inicio) * 60 + extract(minute from v_cfg.almoco_inicio);
  v_almoco_fim := extract(hour from v_cfg.almoco_fim) * 60 + extract(minute from v_cfg.almoco_fim);

  if v_dow between 1 and 4 then v_abre := 9 * 60; v_fecha := 20 * 60;
  elsif v_dow = 5 then v_abre := 9 * 60; v_fecha := v_sol;
  elsif v_dow = 6 then v_abre := v_sol; v_fecha := 20 * 60;
  else v_abre := 10 * 60; v_fecha := 20 * 60;
  end if;

  if p_inicio <= now()
     or p_fim - p_inicio <> make_interval(mins => p_duracao_min)
     or extract(second from p_inicio) <> 0
     or v_inicio_min < v_abre
     or v_fim_min > v_fecha
     or (v_inicio_min - v_abre) % 30 <> 0
     or (v_inicio_min < v_almoco_fim and v_almoco_ini < v_fim_min)
  then
    raise exception 'horario_invalido';
  end if;
end;
$$;
revoke all on function public.validar_horario(timestamptz, timestamptz, integer) from public;

-- Criar agendamento: serviço ativo, duração exata do serviço, dados sãos.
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
declare
  v_duracao integer;
begin
  select duracao_min into v_duracao
  from public.servicos
  where id = p_servico_id and ativo;
  if not found then
    raise exception 'servico_invalido';
  end if;
  if length(trim(coalesce(p_nome, ''))) < 2
     or length(trim(coalesce(p_nome, ''))) > 80
     or coalesce(p_whatsapp, '') !~ '^55[0-9]{10,11}$'
  then
    raise exception 'dados_invalidos';
  end if;
  perform public.validar_horario(p_inicio, p_fim, v_duracao);
  return query
    insert into public.agendamentos (servico_id, cliente_nome, cliente_whatsapp, inicio, fim)
    values (p_servico_id, trim(p_nome), p_whatsapp, p_inicio, p_fim)
    returning agendamentos.id, agendamentos.token;
end;
$$;

-- Remarcar: mesmas regras de janela/almoço/alinhamento.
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
  v_duracao_min integer;
  v_novo_fim timestamptz;
begin
  select status, agendamentos.inicio,
         extract(epoch from (agendamentos.fim - agendamentos.inicio))::integer / 60
    into v_status, v_inicio, v_duracao_min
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

  v_novo_fim := p_inicio + make_interval(mins => v_duracao_min);
  begin
    perform public.validar_horario(p_inicio, v_novo_fim, v_duracao_min);
  exception
    when raise_exception then
      return query select false, 'horario_invalido', null::timestamptz, null::timestamptz;
      return;
  end;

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

-- O site só agenda pela RPC acima; fecha o insert direto na tabela.
drop policy if exists "agendamentos inserir publico" on public.agendamentos;
revoke insert on public.agendamentos from anon, authenticated;

-- Travas de sanidade nos cadastros.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'servicos_preco_nao_negativo') then
    alter table public.servicos
      add constraint servicos_preco_nao_negativo check (preco is null or preco >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'servicos_duracao_sana') then
    alter table public.servicos
      add constraint servicos_duracao_sana check (duracao_min between 1 and 480);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'config_almoco_sano') then
    alter table public.config
      add constraint config_almoco_sano check (almoco_fim > almoco_inicio);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'config_por_do_sol_sano') then
    alter table public.config
      add constraint config_por_do_sol_sano
      check (por_do_sol > time '09:00' and por_do_sol < time '20:00');
  end if;
end;
$$;
