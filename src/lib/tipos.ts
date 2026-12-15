export interface Servico {
  id: string
  nome: string
  preco: number | null // null = "consultar"
  duracao_min: number
  ativo: boolean
  ordem: number
}

export interface Config {
  id: number
  por_do_sol: string // "18:50"
  almoco_inicio: string // "12:00"
  almoco_fim: string // "13:00"
}

export interface Ocupado {
  inicio: string // ISO
  fim: string // ISO
}

export interface Agendamento {
  id: string
  servico_id: string
  cliente_nome: string
  cliente_whatsapp: string
  inicio: string
  fim: string
  status: 'confirmado' | 'cancelado'
  token?: string // link secreto p/ a cliente cancelar/remarcar
}

export interface Bloqueio {
  id: string
  inicio: string
  fim: string
  motivo: string | null
}

export const SERVICOS_PADRAO: Servico[] = [
  { id: 'demo-1', nome: 'Unhas tradicionais', preco: null, duracao_min: 60, ativo: true, ordem: 1 },
  { id: 'demo-2', nome: 'Alongamento em molde F1', preco: null, duracao_min: 120, ativo: true, ordem: 2 },
  { id: 'demo-3', nome: 'Soft gel', preco: null, duracao_min: 90, ativo: true, ordem: 3 },
  { id: 'demo-4', nome: 'Blindagem', preco: null, duracao_min: 60, ativo: true, ordem: 4 },
  { id: 'demo-5', nome: 'Banho de gel', preco: null, duracao_min: 90, ativo: true, ordem: 5 },
  { id: 'demo-6', nome: 'Plástica dos pés', preco: null, duracao_min: 60, ativo: true, ordem: 6 },
  { id: 'demo-7', nome: 'SPA dos pés', preco: null, duracao_min: 90, ativo: true, ordem: 7 },
]

export const CONFIG_PADRAO: Config = {
  id: 1,
  por_do_sol: '18:50',
  almoco_inicio: '12:00',
  almoco_fim: '13:00',
}
