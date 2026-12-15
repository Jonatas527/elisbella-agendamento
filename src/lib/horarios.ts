import type { Config, Ocupado } from './tipos'

// Regras de horário da Elisbella:
// seg-qui 9h-20h | sexta 9h até o pôr do sol | sábado depois do pôr do sol até 20h
// domingo 10h-20h | almoço bloqueado (padrão 12h-13h) | slots de 30 em 30 min

function minutos(hora: string): number {
  const [h, m] = hora.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

function comMinutos(dia: Date, min: number): Date {
  const d = new Date(dia)
  d.setHours(Math.floor(min / 60), min % 60, 0, 0)
  return d
}

// Janela de atendimento do dia, em minutos. null = não atende.
export function janelaDoDia(dia: Date, config: Config): { abre: number; fecha: number } | null {
  const semana = dia.getDay() // 0 domingo ... 6 sábado
  const porDoSol = minutos(config.por_do_sol)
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
  if (!janela) return []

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
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  for (let i = 0; i < quantidade; i++) {
    const d = new Date(hoje)
    d.setDate(hoje.getDate() + i)
    dias.push(d)
  }
  return dias
}

export function formatarHora(d: Date): string {
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// "Ter, 16/12" — dia da semana abreviado + dd/mm, como nos botões do seletor.
const DIAS_SEMANA_CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function formatarDia(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${DIAS_SEMANA_CURTO[d.getDay()]}, ${dd}/${mm}`
}

export function formatarDataHora(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} às ${formatarHora(d)}`
}

export function formatarDuracao(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

export function formatarPreco(preco: number | null): string {
  if (preco === null) return 'consultar'
  return preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
