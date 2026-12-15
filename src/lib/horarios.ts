import type { Config, Ocupado } from './tipos'

// Regras de horário da Elisbella:
// seg-qui 9h-20h | sexta 9h até o pôr do sol | sábado depois do pôr do sol até 20h
// domingo 10h-20h | almoço bloqueado (padrão 12h-13h) | slots de 30 em 30 min
//
// IMPORTANTE: tudo é calculado no fuso America/Sao_Paulo, não no fuso do
// aparelho de quem abre o site. Uma cliente viajando (ou com o celular em
// outro fuso) precisa ver e reservar os mesmos horários de São Paulo.
// Um "dia" aqui é o instante da meia-noite de São Paulo daquele dia.

export const FUSO = 'America/Sao_Paulo'

function minutos(hora: string): number {
  const [h, m] = hora.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

// Partes da data (ano/mês/dia/hora/minuto) de um instante no fuso de SP.
function partesSP(d: Date): { ano: number; mes: number; dia: number; hora: number; minuto: number } {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d)
  const pegar = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value)
  return {
    ano: pegar('year'),
    mes: pegar('month'),
    dia: pegar('day'),
    hora: pegar('hour') % 24,
    minuto: pegar('minute'),
  }
}

// "2026-12-16" — a data daquele instante em São Paulo.
export function dataSaoPaulo(d: Date): string {
  const p = partesSP(d)
  return `${p.ano}-${String(p.mes).padStart(2, '0')}-${String(p.dia).padStart(2, '0')}`
}

// Deslocamento do fuso de SP em relação ao UTC naquele instante (em ms).
function deslocamentoSP(instante: Date): number {
  const p = partesSP(instante)
  const comoUTC = Date.UTC(p.ano, p.mes - 1, p.dia, p.hora, p.minuto)
  return comoUTC - Math.floor(instante.getTime() / 60000) * 60000
}

// Instante correspondente a uma data/hora de parede em São Paulo.
// Ex.: instanteSaoPaulo(2026, 12, 16, 9 * 60) = 16/12 às 9h em SP.
export function instanteSaoPaulo(ano: number, mes: number, dia: number, minDoDia = 0): Date {
  const chute = Date.UTC(ano, mes - 1, dia) + minDoDia * 60000
  let instante = chute - deslocamentoSP(new Date(chute))
  // Segunda passada para acertar perto de viradas de horário de verão.
  instante = chute - deslocamentoSP(new Date(instante))
  return new Date(instante)
}

// Meia-noite de São Paulo do dia daquele instante.
export function inicioDiaSaoPaulo(d: Date = new Date()): Date {
  const p = partesSP(d)
  return instanteSaoPaulo(p.ano, p.mes, p.dia)
}

// Converte o valor de um <input type="datetime-local"> ("2026-12-20T09:00"),
// interpretando como hora de parede de São Paulo (não do aparelho).
export function instanteDeLocalSaoPaulo(valor: string): Date | null {
  const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!m) return null
  return instanteSaoPaulo(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]) * 60 + Number(m[5]))
}

// Dia da semana (0 domingo ... 6 sábado) daquele dia em São Paulo.
function diaSemanaSP(dia: Date): number {
  const p = partesSP(dia)
  return new Date(Date.UTC(p.ano, p.mes - 1, p.dia)).getUTCDay()
}

function comMinutos(dia: Date, min: number): Date {
  return new Date(inicioDiaSaoPaulo(dia).getTime() + min * 60000)
}

// Janela de atendimento do dia, em minutos. null = não atende.
export function janelaDoDia(dia: Date, config: Config): { abre: number; fecha: number } | null {
  const semana = diaSemanaSP(dia)
  const porDoSol = minutos(config.por_do_sol)
  if (!Number.isFinite(porDoSol)) return null
  if (semana >= 1 && semana <= 4) return { abre: 9 * 60, fecha: 20 * 60 }
  if (semana === 5) return { abre: 9 * 60, fecha: porDoSol }
  if (semana === 6) return { abre: porDoSol, fecha: 20 * 60 }
  return { abre: 10 * 60, fecha: 20 * 60 } // domingo
}

function sobrepoe(aInicio: Date, aFim: Date, bInicio: Date, bFim: Date): boolean {
  return aInicio < bFim && bInicio < aFim
}

// Horários livres de um dia para um serviço com a duração dada.
// A duração ocupa a agenda: um serviço de 1h30 bloqueia 3 blocos de 30 min.
export function horariosLivres(
  dia: Date,
  duracaoMin: number,
  config: Config,
  ocupados: Ocupado[],
): Date[] {
  const janela = janelaDoDia(dia, config)
  if (!janela || !(duracaoMin > 0)) return []

  const almocoInicio = comMinutos(dia, minutos(config.almoco_inicio))
  const almocoFim = comMinutos(dia, minutos(config.almoco_fim))
  const agora = new Date()
  const livres: Date[] = []

  for (let min = janela.abre; min + duracaoMin <= janela.fecha; min += 30) {
    const inicio = comMinutos(dia, min)
    const fim = new Date(inicio.getTime() + duracaoMin * 60000)
    if (inicio <= agora) continue
    if (sobrepoe(inicio, fim, almocoInicio, almocoFim)) continue
    const ocupado = ocupados.some((o) =>
      sobrepoe(inicio, fim, new Date(o.inicio), new Date(o.fim)),
    )
    if (!ocupado) livres.push(inicio)
  }
  return livres
}

export function proximosDias(quantidade: number): Date[] {
  const dias: Date[] = []
  const p = partesSP(new Date())
  for (let i = 0; i < quantidade; i++) {
    // Date.UTC normaliza a virada de mês/ano (ex.: 31/12 + 1 = 01/01).
    const alvo = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + i))
    dias.push(
      instanteSaoPaulo(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, alvo.getUTCDate()),
    )
  }
  return dias
}

export function formatarHora(d: Date): string {
  return d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: FUSO,
  })
}

// "Ter, 16/12" — dia da semana abreviado + dd/mm, como nos botões do seletor.
const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function formatarDia(d: Date): string {
  const p = partesSP(d)
  const dd = String(p.dia).padStart(2, '0')
  const mm = String(p.mes).padStart(2, '0')
  return `${DIAS_SEMANA_CURTO[diaSemanaSP(d)]}, ${dd}/${mm}`
}

export function formatarDataHora(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: FUSO })} às ${formatarHora(d)}`
}

export function formatarDuracao(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

export function formatarPreco(preco: number | string | null): string {
  // O Postgres pode devolver numeric como texto; converter antes de formatar.
  const valor = preco === null ? null : Number(preco)
  if (valor === null || !Number.isFinite(valor)) return 'consultar'
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
