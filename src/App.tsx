import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { supabase, modoDemo } from './lib/supabase'
import {
  CONFIG_PADRAO,
  SERVICOS_PADRAO,
  type Agendamento,
  type Bloqueio,
  type Config,
  type Ocupado,
  type Servico,
} from './lib/tipos'
import {
  FUSO,
  dataSaoPaulo,
  formatarDataHora,
  formatarDia,
  formatarDuracao,
  formatarHora,
  formatarPreco,
  horariosLivres,
  instanteDeLocalSaoPaulo,
  proximosDias,
} from './lib/horarios'

const WHATSAPP_ELISBELLA = '5511960706488'
const WHATSAPP_EXIBICAO = '(11) 96070-6488'
const ENDERECO = 'R. Afonso Vidal, 272 - Vila Andrade, São Paulo - SP'

// Link secreto da cliente para cancelar/remarcar o próprio agendamento.
function linkAgendamento(token: string): string {
  return `${window.location.origin}/?agendamento=${token}`
}

// Confirmação dentro da própria página (sem window.confirm nativo).
function ConfirmacaoInline({
  texto,
  rotuloConfirmar,
  aoConfirmar,
  aoVoltar,
  ocupado = false,
  rotuloOcupado,
  escura = false,
}: {
  texto: string
  rotuloConfirmar: string
  aoConfirmar: () => void
  aoVoltar: () => void
  ocupado?: boolean
  rotuloOcupado?: string
  escura?: boolean
}) {
  return (
    <div
      className={escura ? 'confirmacao-inline confirmacao-inline-escura' : 'confirmacao-inline'}
      role="alertdialog"
      aria-label={texto}
    >
      <p className="confirmacao-inline-texto">{texto}</p>
      <div className="confirmacao-inline-acoes">
        <button
          type="button"
          className="confirmacao-inline-sim"
          onClick={aoConfirmar}
          disabled={ocupado}
        >
          {ocupado && rotuloOcupado ? rotuloOcupado : rotuloConfirmar}
        </button>
        <button
          type="button"
          className="confirmacao-inline-voltar"
          onClick={aoVoltar}
          disabled={ocupado}
        >
          Voltar
        </button>
      </div>
    </div>
  )
}


// ------------------------------------------------------------------- ícones

function Lotus({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 70" fill="none" aria-hidden="true">
      <path d="M50 8 C58 22 58 36 50 48 C42 36 42 22 50 8 Z" />
      <path d="M22 20 C36 26 44 36 46 50 C32 48 24 38 22 20 Z" />
      <path d="M78 20 C64 26 56 36 54 50 C68 48 76 38 78 20 Z" />
      <path d="M6 38 C20 38 34 44 44 54 C30 58 14 52 6 38 Z" />
      <path d="M94 38 C80 38 66 44 56 54 C70 58 86 52 94 38 Z" />
      <path d="M18 58 C34 66 66 66 82 58 C72 70 28 70 18 58 Z" />
    </svg>
  )
}

function CabecalhoPasso({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  return (
    <div className="cabecalho-passo">
      <h2 className="titulo-passo">{titulo}</h2>
      {subtitulo && <p className="subtitulo-passo">{subtitulo}</p>}
      <div className="divisor-lotus divisor-passo" aria-hidden="true">
        <span />
        <Lotus className="lotus-divisor lotus-divisor-passo" />
        <span />
      </div>
    </div>
  )
}

function IconeRelogio({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  )
}

function IconePin({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
    </svg>
  )
}

function IconeCalendario({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <circle cx="8.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconeEngrenagem({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
    </svg>
  )
}

function IconeCasa({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6.5 10v9h11v-9" />
    </svg>
  )
}

function IconeTroca({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 8h13M13.5 4.5 17 8l-3.5 3.5M20 16H7M10.5 12.5 7 16l3.5 3.5" />
    </svg>
  )
}

function IconeWhats({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.6.2-.8l.5-.6c.1-.2.1-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-1.1 2.2-.2 3.9a11.6 11.6 0 0 0 4.5 4c1.7.8 2.3.9 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3z" />
    </svg>
  )
}

export default function App() {
  const [servicos, setServicos] = useState<Servico[]>(SERVICOS_PADRAO)
  const [config, setConfig] = useState<Config>(CONFIG_PADRAO)
  const [ocupados, setOcupados] = useState<Ocupado[]>([])
  const [carregando, setCarregando] = useState(!modoDemo)
  const [erroCarga, setErroCarga] = useState(false)
  const [paginaAdmin, setPaginaAdmin] = useState(false)
  // Link secreto da cliente: /?agendamento=<token>
  const [tokenCliente] = useState(
    () => new URLSearchParams(window.location.search).get('agendamento'),
  )

  useEffect(() => {
    if (paginaAdmin) window.scrollTo({ top: 0 })
  }, [paginaAdmin])

  // `silencioso`: recarrega os dados sem mostrar "Carregando horários…".
  // Isso é essencial depois de uma reserva (e nas ações do admin): mostrar o
  // carregando troca o <Agendar> pelo texto e DESMONTA o componente, apagando
  // todo o estado dele — inclusive a tela "Agendamento feito!" e o timer do
  // redirecionamento pro WhatsApp. Só a carga inicial mostra o carregando.
  const carregar = useCallback(async (silencioso = false) => {
    if (!supabase) return
    if (!silencioso) setCarregando(true)
    const inicio = new Date()
    inicio.setHours(0, 0, 0, 0)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 21)

    const [s, c, o] = await Promise.all([
      supabase.from('servicos').select('*').eq('ativo', true).order('ordem'),
      supabase.from('config').select('*').eq('id', 1).single(),
      supabase
        .from('horarios_ocupados')
        .select('inicio, fim')
        // Sobreposição com a janela (não só início dentro dela): uma folga
        // que começou ontem e vai até amanhã também precisa bloquear.
        .lt('inicio', fim.toISOString())
        .gt('fim', inicio.toISOString()),
    ])
    if (s.error || c.error || o.error) {
      // Sem fingir que está tudo bem com dados de exemplo: avisa e não
      // deixa reservar com serviço fictício.
      setErroCarga(true)
      if (s.error) setServicos([])
    } else {
      setErroCarga(false)
    }
    if (s.data) setServicos(s.data as Servico[])
    if (c.data) setConfig(c.data as Config)
    if (o.data) setOcupados(o.data as Ocupado[])
    if (!silencioso) setCarregando(false)
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const fundoDecor = (
    <div className="fundo-decor" aria-hidden="true">
      <span className="circulo circulo-1" />
      <span className="circulo circulo-2" />
      <span className="circulo circulo-3" />
      <Lotus className="lotus-fundo lotus-esquerda" />
      <Lotus className="lotus-fundo lotus-direita" />
    </div>
  )

  if (paginaAdmin) {
    return (
      <div className="pagina pagina-admin">
        {fundoDecor}
        <Admin
          servicos={servicos}
          config={config}
          aoFechar={() => setPaginaAdmin(false)}
          aoMudar={() => {
            void carregar(true)
          }}
        />
      </div>
    )
  }

  return (
    <div className="pagina">
      {fundoDecor}
      <header className="topo">
        <h1 className="topo-marca">Elisbella</h1>
        <p className="topo-slogan">Suas unhas, no seu horário 💅</p>
        <div className="divisor-lotus" aria-hidden="true">
          <span />
          <Lotus className="lotus-divisor" />
          <span />
        </div>
        <p className="topo-texto">
          Escolha o serviço, o dia e o horário livre. A confirmação chega{' '}
          <br />
          no WhatsApp da Elisangela.
        </p>
      </header>

      {modoDemo && (
        <p className="aviso">
          Modo demonstração: o Supabase ainda não foi conectado, então os agendamentos não são
          salvos de verdade. Veja o README para conectar.
        </p>
      )}

      {erroCarga && !carregando && (
        <p className="aviso">
          Não consegui carregar os horários agora. Confira sua internet e atualize a página —
          ou chame a Elisangela no WhatsApp.
        </p>
      )}

      {carregando ? (
        <p className="centro">Carregando horários…</p>
      ) : tokenCliente ? (
        <PaginaAgendamento
          token={tokenCliente}
          config={config}
          ocupados={ocupados}
          aoMudar={() => carregar(true)}
        />
      ) : (
        <Agendar
          servicos={servicos}
          config={config}
          ocupados={ocupados}
          aoAgendar={() => carregar(true)}
        />
      )}

      <footer className="rodape">
        <Lotus className="lotus-rodape lotus-rodape-esq" />
        <Lotus className="lotus-rodape lotus-rodape-dir" />
        <p className="rodape-marca">Elisbella</p>
        <p className="rodape-linha">
          <IconePin className="icone-rodape" /> {ENDERECO}
        </p>
        <p className="rodape-linha rodape-horarios">
          <IconeRelogio className="icone-rodape icone-linha" /> Seg a qui 9h–20h · Sex até o pôr do
          sol · Sáb depois do pôr do sol · Dom 10h–20h
        </p>
        <a
          className="rodape-whats"
          href={`https://wa.me/${WHATSAPP_ELISBELLA}`}
          target="_blank"
          rel="noreferrer"
        >
          <IconeWhats className="icone-whats" /> WhatsApp {WHATSAPP_EXIBICAO}
        </a>
        <div className="rodape-divisor" aria-hidden="true" />
        <button className="link-discreto rodape-area" onClick={() => setPaginaAdmin(true)}>
          Área da Elisangela <span aria-hidden="true">↗</span>
        </button>
      </footer>
    </div>
  )
}

// ---------------------------------------------------------------- agendamento

function formatarHoraMensagem(d: Date): string {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: FUSO,
  }).format(d)
  const [h, m] = partes.split(':')
  return `${h}h${m}`
}

// Normaliza WhatsApp brasileiro: tira zeros à esquerda e põe o 55.
// Devolve null se não parecer um número válido (10/11 dígitos, ou 12/13 com 55).
function normalizarWhatsapp(bruto: string): string | null {
  let digitos = bruto.replace(/\D/g, '').replace(/^0+/, '')
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    return digitos
  }
  return null
}

// Mensagem pronta que a cliente envia pra Elisangela ao concluir a reserva.
function linkWhatsConfirmacao(reserva: {
  servico: Servico
  inicio: Date
  fim: Date
  nome: string
  token?: string
}): string {
  const diaSemana = reserva.inicio.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: FUSO })
  const diaMes = reserva.inicio.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    timeZone: FUSO,
  })
  const texto = [
    'Oi, Elisangela! Acabei de agendar pelo site:',
    `Serviço: ${reserva.servico.nome}`,
    `Dia: ${diaSemana}, ${diaMes}`,
    `Horário: ${formatarHoraMensagem(reserva.inicio)} às ${formatarHoraMensagem(reserva.fim)}`,
    `Nome: ${reserva.nome}`,
    'Pode confirmar, por favor?',
    ...(reserva.token
      ? ['', `Se precisar cancelar ou remarcar: ${linkAgendamento(reserva.token)}`]
      : []),
  ].join('\n')
  return `https://wa.me/${WHATSAPP_ELISBELLA}?text=${encodeURIComponent(texto)}`
}

// Seletor de dias compartilhado pelo agendamento e pelo remarcar.
// Dia sem nenhum horário livre para a duração escolhida fica acinzentado,
// translúcido e desabilitado, para a cliente bater o olho e ir direto nos
// dias que ainda têm vaga. São só 14 dias, então calcular todos de uma vez
// (memoizado) é leve e não trava a tela.
function SeletorDias({
  dias,
  dia,
  duracaoMin,
  config,
  ocupados,
  aoEscolher,
}: {
  dias: Date[]
  dia: Date | null
  duracaoMin: number
  config: Config
  ocupados: Ocupado[]
  aoEscolher: (d: Date) => void
}) {
  const temHorario = useMemo(() => {
    const mapa = new Map<number, boolean>()
    for (const d of dias) {
      mapa.set(d.getTime(), horariosLivres(d, duracaoMin, config, ocupados).length > 0)
    }
    return mapa
  }, [dias, duracaoMin, config, ocupados])

  return (
    <div className="grade-dias">
      {dias.map((d) => {
        const disponivel = temHorario.get(d.getTime()) ?? false
        return (
          <button
            key={d.toISOString()}
            type="button"
            className={
              disponivel
                ? dia?.getTime() === d.getTime()
                  ? 'dia selecionado'
                  : 'dia'
                : 'dia dia-sem-horarios'
            }
            disabled={!disponivel}
            title={disponivel ? undefined : 'Sem horários livres neste dia'}
            aria-label={
              disponivel ? formatarDia(d) : `${formatarDia(d)} — sem horários livres`
            }
            onClick={() => aoEscolher(d)}
          >
            <IconeCalendario className="icone-dia-seletor" />
            <span className="dia-texto">
              <span className="dia-data">{formatarDia(d)}</span>
              {!disponivel && <span className="dia-aviso">sem horários</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Agendar({
  servicos,
  config,
  ocupados,
  aoAgendar,
}: {
  servicos: Servico[]
  config: Config
  ocupados: Ocupado[]
  aoAgendar: () => Promise<void>
}) {
  const [servico, setServico] = useState<Servico | null>(null)
  const [dia, setDia] = useState<Date | null>(null)
  const [hora, setHora] = useState<Date | null>(null)
  const [nome, setNome] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const enviandoRef = useRef(false)
  const [confirmado, setConfirmado] = useState<{
    servico: Servico
    inicio: Date
    fim: Date
    nome: string
    token?: string
  } | null>(null)

  const dias = useMemo(() => proximosDias(14), [])
  const livres = useMemo(
    () => (servico && dia ? horariosLivres(dia, servico.duracao_min, config, ocupados) : []),
    [servico, dia, config, ocupados],
  )


  // Dia escolhido que ficou sem horários livres: limpa dia e hora.
  useEffect(() => {
    if (
      servico &&
      dia &&
      horariosLivres(dia, servico.duracao_min, config, ocupados).length === 0
    ) {
      setDia(null)
      setHora(null)
    }
  }, [servico, dia, config, ocupados])

  // Depois que a reserva é salva, leva a cliente pro WhatsApp da Elisangela
  // com a mensagem pronta. Se ela voltar, cai nesta tela de confirmação
  // (sem reenviar o formulário), e o botão abaixo continua como reserva.
  useEffect(() => {
    if (!confirmado) return
    const link = linkWhatsConfirmacao(confirmado)
    const timer = window.setTimeout(() => {
      window.location.href = link
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [confirmado])

  async function confirmar() {
    // Trava por ref (não só pelo estado): dois toques rápidos no mesmo
    // instante não podem disparar duas reservas.
    if (enviandoRef.current || confirmado) return
    const whatsappNormalizado = normalizarWhatsapp(whatsapp)
    if (!servico || !hora || nome.trim().length < 2 || !whatsappNormalizado) {
      setErro('Preencha seu nome e um WhatsApp válido com DDD para confirmar.')
      return
    }
    enviandoRef.current = true
    setEnviando(true)
    setErro('')
    const fim = new Date(hora.getTime() + servico.duracao_min * 60000)

    let token: string | undefined
    if (supabase) {
      // RPC (não insert direto): devolve o token do link de cancelar/remarcar
      // sem abrir a leitura da tabela para o público.
      const { data, error } = await supabase.rpc('criar_agendamento', {
        p_servico_id: servico.id,
        p_nome: nome.trim(),
        p_whatsapp: whatsappNormalizado,
        p_inicio: hora.toISOString(),
        p_fim: fim.toISOString(),
      })
      if (error) {
        enviandoRef.current = false
        setEnviando(false)
        setErro(
          error.message.includes('sem_conflito') || error.code === '23P01'
            ? 'Esse horário acabou de ser ocupado. Escolha outro, por favor.'
            : error.message.includes('horario_invalido')
              ? 'Esse horário não está mais disponível. Escolha outro, por favor.'
              : 'Não consegui salvar o agendamento. Tente de novo ou chame no WhatsApp.',
        )
        await aoAgendar()
        return
      }
      token = (data as { token?: string }[] | null)?.[0]?.token
    }
    enviandoRef.current = false
    setEnviando(false)
    setConfirmado({ servico, inicio: hora, fim, nome: nome.trim(), token })
    // Recarrega os horários ocupados em segundo plano, sem segurar nem
    // desmontar a tela de confirmação (o redirecionamento roda no useEffect).
    void aoAgendar()
  }

  if (confirmado) {
    return (
      <section className="cartao centro">
        <h2>Agendamento feito! 🎉</h2>
        <p>
          {confirmado.servico.nome} · {formatarDataHora(confirmado.inicio.toISOString())}
        </p>
        <p>Te levando pro WhatsApp da Elisangela…</p>
        <p>Se não abrir sozinho, toque no botão:</p>
        <a className="botao botao-whats" href={linkWhatsConfirmacao(confirmado)}>
          <IconeWhats className="icone-linha" /> Enviar confirmação no WhatsApp
        </a>
        {confirmado.token && (
          <p className="dica">
            Precisa cancelar ou remarcar depois? Guarde este link:{' '}
            <a href={linkAgendamento(confirmado.token)}>{linkAgendamento(confirmado.token)}</a>
          </p>
        )}
        <button
          className="link-discreto"
          onClick={() => {
            setConfirmado(null)
            setServico(null)
            setDia(null)
            setHora(null)
            setNome('')
            setWhatsapp('')
            setErro('')
          }}
        >
          Fazer outro agendamento
        </button>
      </section>
    )
  }

  return (
    <main>
      <section className="cartao">
        <CabecalhoPasso titulo="1. Escolha o serviço" subtitulo="Selecione o serviço que você quer fazer." />
        <div className="lista-servicos">
          {servicos.length === 0 && (
            <p>Nenhum serviço disponível no momento. Chame a Elisangela no WhatsApp.</p>
          )}
          {servicos.map((s) => (
            <button
              key={s.id}
              className={servico?.id === s.id ? 'servico selecionado' : 'servico'}
              onClick={() => {
                setServico(s)
                setHora(null)
              }}
            >
              <span className="servico-nome">{s.nome}</span>
              <span className="servico-duracao">
                <IconeRelogio className="icone-linha" /> {formatarDuracao(s.duracao_min)}
              </span>
              <span className="servico-preco">
                {formatarPreco(s.preco)} <span aria-hidden="true">›</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {servico && (
        <section className="cartao">
          <CabecalhoPasso titulo="2. Escolha o dia" subtitulo="Selecione a data desejada para seu agendamento." />
          <SeletorDias
            dias={dias}
            dia={dia}
            duracaoMin={servico.duracao_min}
            config={config}
            ocupados={ocupados}
            aoEscolher={(d) => {
              setDia(d)
              setHora(null)
            }}
          />
        </section>
      )}

      {servico && dia && (
        <section className="cartao">
          <CabecalhoPasso titulo="3. Horários livres" subtitulo="Escolha o melhor horário para você." />
          {livres.length === 0 ? (
            <p>Nenhum horário livre nesse dia para esse serviço. Tente outro dia.</p>
          ) : (
            <div className="grade-horas">
              {livres.map((h) => (
                <button
                  key={h.toISOString()}
                  className={hora?.getTime() === h.getTime() ? 'hora selecionado' : 'hora'}
                  onClick={() => setHora(h)}
                >
                  {formatarHora(h)}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {servico && hora && (
        <section className="cartao">
          <CabecalhoPasso titulo="4. Seus dados" subtitulo="Confira o resumo e deixe seu nome e WhatsApp." />
          <p>
            {servico.nome} · {formatarDataHora(hora.toISOString())} ·{' '}
            {formatarPreco(servico.preco)}
          </p>
          <label>
            Seu nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome" />
          </label>
          <label>
            Seu WhatsApp
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(11) 99999-9999"
              inputMode="tel"
            />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <button className="botao" onClick={confirmar} disabled={enviando}>
            {enviando ? 'Reservando…' : 'Reservar horário'}
          </button>
        </section>
      )}
    </main>
  )
}

// ------------------------------------------- cancelar/remarcar pelo link

interface AgendamentoCliente {
  servico_nome: string
  duracao_min: number
  inicio: string
  fim: string
  cliente_nome: string
  status: 'confirmado' | 'cancelado'
}

function linkWhatsAviso(texto: string): string {
  return `https://wa.me/${WHATSAPP_ELISBELLA}?text=${encodeURIComponent(texto)}`
}

function PaginaAgendamento({
  token,
  config,
  ocupados,
  aoMudar,
}: {
  token: string
  config: Config
  ocupados: Ocupado[]
  aoMudar: () => Promise<void>
}) {
  const [dados, setDados] = useState<AgendamentoCliente | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)
  const [remarcando, setRemarcando] = useState(false)
  const [dia, setDia] = useState<Date | null>(null)
  const [hora, setHora] = useState<Date | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState<'cancelado' | 'remarcado' | null>(null)
  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false)

  useEffect(() => {
    let ativo = true
    async function buscar() {
      if (!supabase) {
        setCarregando(false)
        setNaoEncontrado(true)
        return
      }
      const { data, error } = await supabase.rpc('buscar_agendamento', { p_token: token })
      if (!ativo) return
      const linha = (data as AgendamentoCliente[] | null)?.[0]
      if (error || !linha) setNaoEncontrado(true)
      else setDados(linha)
      setCarregando(false)
    }
    void buscar()
    return () => {
      ativo = false
    }
  }, [token])

  const dias = useMemo(() => proximosDias(14), [])
  // O horário atual dela não conta como ocupado para ela mesma remarcar.
  const ocupadosSemProprio = useMemo(() => {
    if (!dados) return ocupados
    let removido = false
    return ocupados.filter((o) => {
      if (
        !removido &&
        new Date(o.inicio).getTime() === new Date(dados.inicio).getTime() &&
        new Date(o.fim).getTime() === new Date(dados.fim).getTime()
      ) {
        removido = true
        return false
      }
      return true
    })
  }, [ocupados, dados])
  const livres = useMemo(
    () =>
      dados && dia
        ? horariosLivres(dia, dados.duracao_min, config, ocupadosSemProprio)
        : [],
    [dados, dia, config, ocupadosSemProprio],
  )

  if (carregando) return <p className="centro">Carregando seu agendamento…</p>

  if (naoEncontrado || !dados) {
    return (
      <section className="cartao centro">
        <h2>Link não encontrado</h2>
        <p>
          Esse link de agendamento não existe ou já não vale mais. Confira se copiou o link
          inteiro, ou chame a Elisangela no WhatsApp.
        </p>
        <a className="botao botao-whats" href={`https://wa.me/${WHATSAPP_ELISBELLA}`}>
          <IconeWhats className="icone-linha" /> Chamar no WhatsApp
        </a>
        <p>
          <a className="link-discreto" href="/">
            Fazer um novo agendamento
          </a>
        </p>
      </section>
    )
  }

  const inicio = new Date(dados.inicio)
  const jaPassou = inicio.getTime() <= Date.now()

  if (sucesso) {
    const texto =
      sucesso === 'cancelado'
        ? `Oi, Elisangela! Cancelei meu agendamento pelo site: ${dados.servico_nome}, ${formatarDataHora(dados.inicio)}. Nome: ${dados.cliente_nome}.`
        : `Oi, Elisangela! Remarquei meu agendamento pelo site: ${dados.servico_nome}, agora é ${formatarDataHora(dados.inicio)}. Nome: ${dados.cliente_nome}. Pode confirmar, por favor?`
    return (
      <section className="cartao centro">
        <h2>{sucesso === 'cancelado' ? 'Agendamento cancelado' : 'Horário remarcado! 🎉'}</h2>
        <p>
          {dados.servico_nome} · {formatarDataHora(dados.inicio)}
        </p>
        <p>
          {sucesso === 'cancelado'
            ? 'Pronto, seu horário foi liberado. Se quiser, avise a Elisangela:'
            : 'Pronto! Avise a Elisangela pelo WhatsApp para ela confirmar:'}
        </p>
        <a className="botao botao-whats" href={linkWhatsAviso(texto)}>
          <IconeWhats className="icone-linha" /> Avisar a Elisangela no WhatsApp
        </a>
        <p>
          <a className="link-discreto" href="/">
            Voltar ao site
          </a>
        </p>
      </section>
    )
  }

  async function cancelar() {
    if (ocupado || !dados) return
    setOcupado(true)
    setErro('')
    const { data, error } = await supabase!.rpc('cancelar_agendamento', { p_token: token })
    setOcupado(false)
    const r = (data as { ok: boolean; motivo: string }[] | null)?.[0]
    if (error || !r?.ok) {
      setErro(
        r?.motivo === 'ja_cancelado'
          ? 'Esse agendamento já estava cancelado.'
          : r?.motivo === 'ja_passou'
            ? 'Esse horário já passou, não dá mais para cancelar por aqui.'
            : 'Não consegui cancelar agora. Tente de novo ou chame no WhatsApp.',
      )
      return
    }
    setDados({ ...dados, status: 'cancelado' })
    setSucesso('cancelado')
    void aoMudar()
  }

  async function remarcar() {
    if (ocupado || !dados || !hora) return
    setOcupado(true)
    setErro('')
    const { data, error } = await supabase!.rpc('remarcar_agendamento', {
      p_token: token,
      p_inicio: hora.toISOString(),
    })
    setOcupado(false)
    const r = (data as { ok: boolean; motivo: string; inicio: string; fim: string }[] | null)?.[0]
    if (error || !r?.ok) {
      setErro(
        r?.motivo === 'horario_ocupado'
          ? 'Esse horário acabou de ser ocupado. Escolha outro, por favor.'
          : r?.motivo === 'ja_cancelado'
            ? 'Esse agendamento foi cancelado, não dá para remarcar.'
            : 'Não consegui remarcar agora. Tente de novo ou chame no WhatsApp.',
      )
      void aoMudar()
      return
    }
    setDados({ ...dados, inicio: r.inicio, fim: r.fim })
    setRemarcando(false)
    setSucesso('remarcado')
    void aoMudar()
  }

  return (
    <main>
      <section className="cartao centro">
        <CabecalhoPasso titulo="Seu agendamento" subtitulo="Confira os detalhes do seu horário." />
        <p className="seu-agendamento-resumo">
          {dados.servico_nome}
          <br />
          {formatarDataHora(dados.inicio)} às {formatarHoraMensagem(new Date(dados.fim))}
          <br />
          {dados.cliente_nome}
        </p>
        {dados.status === 'cancelado' ? (
          <p>Esse agendamento foi cancelado. Quer marcar outro horário?</p>
        ) : jaPassou ? (
          <p>Esse horário já passou. Quer marcar um novo?</p>
        ) : (
          <>
            <p>Precisa mudar alguma coisa?</p>
            {confirmandoCancelamento ? (
              <ConfirmacaoInline
                texto="Tem certeza que quer cancelar? O horário será liberado."
                rotuloConfirmar="Sim, cancelar"
                rotuloOcupado="Cancelando…"
                ocupado={ocupado}
                aoConfirmar={cancelar}
                aoVoltar={() => setConfirmandoCancelamento(false)}
              />
            ) : (
              <div className="seu-agendamento-acoes">
                <button
                  className="botao"
                  onClick={() => {
                    setRemarcando(!remarcando)
                    setErro('')
                  }}
                  disabled={ocupado}
                >
                  Remarcar
                </button>
                <button
                  className="botao botao-cancelar-cliente"
                  onClick={() => {
                    setConfirmandoCancelamento(true)
                    setRemarcando(false)
                    setErro('')
                  }}
                  disabled={ocupado}
                >
                  Cancelar agendamento
                </button>
              </div>
            )}
          </>
        )}
        {(dados.status === 'cancelado' || jaPassou) && (
          <a className="botao" href="/">
            Fazer um novo agendamento
          </a>
        )}
        {erro && <p className="erro">{erro}</p>}
      </section>

      {remarcando && dados.status === 'confirmado' && !jaPassou && (
        <>
          <section className="cartao">
            <CabecalhoPasso titulo="Escolha o novo dia" subtitulo="Selecione a nova data do seu agendamento." />
            <SeletorDias
              dias={dias}
              dia={dia}
              duracaoMin={dados.duracao_min}
              config={config}
              ocupados={ocupadosSemProprio}
              aoEscolher={(d) => {
                setDia(d)
                setHora(null)
              }}
            />
          </section>
          {dia && (
            <section className="cartao">
              <CabecalhoPasso titulo="Horários livres" subtitulo="Escolha o novo horário para você." />
              {livres.length === 0 ? (
                <p>Nenhum horário livre nesse dia. Tente outro dia.</p>
              ) : (
                <div className="grade-horas">
                  {livres.map((h) => (
                    <button
                      key={h.toISOString()}
                      className={hora?.getTime() === h.getTime() ? 'hora selecionado' : 'hora'}
                      onClick={() => setHora(h)}
                    >
                      {formatarHora(h)}
                    </button>
                  ))}
                </div>
              )}
              {hora && (
                <button className="botao" onClick={remarcar} disabled={ocupado}>
                  {ocupado
                    ? 'Remarcando…'
                    : `Confirmar novo horário: ${formatarDataHora(hora.toISOString())}`}
                </button>
              )}
            </section>
          )}
        </>
      )}
    </main>
  )
}

// ------------------------------------------------------------------- admin

type AbaAdmin = 'agenda' | 'folgas' | 'servicos' | 'ajustes'

function formatarHoraCurta(iso: string): string {
  const d = new Date(iso)
  const partes = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: FUSO,
  }).format(d)
  const [h, m] = partes.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

function formatarDiaLongo(iso: string): string {
  const d = new Date(iso)
  const semana = d.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: FUSO })
  const resto = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: FUSO })
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${resto}`
}

function linkWhatsCliente(whatsapp: string): string {
  return `https://wa.me/${normalizarWhatsapp(whatsapp) ?? whatsapp.replace(/\D/g, '')}`
}

function amanhaSaoPaulo(): string {
  const [ano, mes, dia] = dataSaoPaulo(new Date()).split('-').map(Number)
  const d = new Date(Date.UTC(ano, mes - 1, dia + 1))
  return d.toISOString().slice(0, 10)
}

function linkLembrete(a: Agendamento, servicoNome: string): string {
  const inicio = new Date(a.inicio)
  const diaSemana = inicio.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: FUSO })
  const diaMes = inicio.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: FUSO })
  const quando =
    dataSaoPaulo(inicio) === amanhaSaoPaulo()
      ? `amanhã (${diaSemana}, ${diaMes})`
      : `${diaSemana}, ${diaMes}`
  const linhas = [
    `Oi, ${a.cliente_nome}! Passando pra lembrar do seu horário ${quando} às ${formatarHoraMensagem(inicio)} — ${servicoNome} na Elisbella.`,
  ]
  if (a.token) linhas.push(`Se precisar cancelar ou remarcar: ${linkAgendamento(a.token)}`)
  linhas.push('Te espero!')
  return `${linkWhatsCliente(a.cliente_whatsapp)}?text=${encodeURIComponent(linhas.join('\n'))}`
}

function Admin({
  servicos,
  config,
  aoMudar,
  aoFechar,
}: {
  servicos: Servico[]
  config: Config
  aoMudar: () => void
  aoFechar: () => void
}) {
  const [logada, setLogada] = useState(false)
  const [aba, setAba] = useState<AbaAdmin>('agenda')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)
  const [agenda, setAgenda] = useState<Agendamento[]>([])
  const [bloqueios, setBloqueios] = useState<Bloqueio[]>([])
  const [todosServicos, setTodosServicos] = useState<Servico[]>(servicos)
  const [cfg, setCfg] = useState<Config>(config)
  const [folgaInicio, setFolgaInicio] = useState('')
  const [folgaFim, setFolgaFim] = useState('')
  const [folgaMotivo, setFolgaMotivo] = useState('')
  const [novoNome, setNovoNome] = useState('')
  const [novoPreco, setNovoPreco] = useState('')
  const [novaDuracao, setNovaDuracao] = useState('60')
  const [novoAtivo, setNovoAtivo] = useState(true)
  const [erroServico, setErroServico] = useState('')
  const [avisoServico, setAvisoServico] = useState('')
  const [adicionandoServico, setAdicionandoServico] = useState(false)
  const [linkCopiado, setLinkCopiado] = useState('')
  const [confirmandoCancelarId, setConfirmandoCancelarId] = useState('')
  const [confirmandoExcluirId, setConfirmandoExcluirId] = useState('')
  const [confirmandoRemoverFolgaId, setConfirmandoRemoverFolgaId] = useState('')
  const [linkParaCopiar, setLinkParaCopiar] = useState<{ id: string; url: string } | null>(null)
  const [avisoAdmin, setAvisoAdmin] = useState('')
  const [erroAdmin, setErroAdmin] = useState('')

  const carregarAdmin = useCallback(async () => {
    if (!supabase) return
    const [a, b, s, c] = await Promise.all([
      supabase
        .from('agendamentos')
        .select('*')
        // Inclui o agendamento que está acontecendo agora (fim no futuro).
        .gt('fim', new Date().toISOString())
        .order('inicio'),
      supabase.from('bloqueios').select('*').order('inicio'),
      supabase.from('servicos').select('*').order('ordem'),
      supabase.from('config').select('*').eq('id', 1).single(),
    ])
    if (a.data) setAgenda(a.data as Agendamento[])
    if (b.data) setBloqueios(b.data as Bloqueio[])
    if (s.data) setTodosServicos(s.data as Servico[])
    if (c.data) setCfg(c.data as Config)
  }, [])

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => {
      setLogada(Boolean(data.session))
      if (data.session) void carregarAdmin()
    })
    // Se a sessão expirar ou sair em outra aba, volta pra tela de login
    // em vez de deixar ações falhando em silêncio.
    const { data: ouvinte } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setLogada(Boolean(sessao))
    })
    return () => ouvinte.subscription.unsubscribe()
  }, [carregarAdmin])

  const cabecalho = (
    <>
      <header className="admin-barra">
        <span className="admin-barra-marca">
          <Lotus className="lotus-barra" />
          <span className="admin-barra-nome">Elisbella</span>
        </span>
        <span className="admin-barra-acoes">
          <button className="admin-inicio" onClick={aoFechar}>
            <IconeCasa className="icone-linha" /> Início
          </button>
          <span className="admin-avatar" aria-hidden="true">
            E
          </span>
        </span>
      </header>
      <button className="admin-voltar" onClick={aoFechar}>
        ← Voltar ao site
      </button>
      <h2 className="admin-titulo">
        <Lotus className="lotus-admin-titulo" /> Área da Elisangela
      </h2>
      <div className="admin-titulo-divisor" aria-hidden="true" />
    </>
  )

  if (modoDemo || !supabase) {
    return (
      <main className="admin-pagina">
        {cabecalho}
        <section className="admin-cartao">
          <p>Conecte o Supabase (veja o README) para ativar o login e a agenda.</p>
        </section>
      </main>
    )
  }

  async function entrar() {
    if (!email.trim() || !senha) {
      setErro('Preencha o email e a senha para entrar.')
      return
    }
    setEntrando(true)
    setErro('')
    const { error } = await supabase!.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })
    setEntrando(false)
    if (error) {
      const msg = error.message.toLowerCase()
      setErro(
        msg.includes('invalid login credentials')
          ? 'Email ou senha incorretos. Confira se digitou certinho e tente de novo. Se ainda não tiver login, peça para criar o seu no Supabase (passo 3 do README).'
          : msg.includes('email not confirmed')
            ? 'Esse email ainda não foi confirmado no Supabase. Peça para marcar "Auto Confirm User" ao criar o login (passo 3 do README).'
            : 'Não consegui entrar agora. Confira sua internet e tente de novo.',
      )
      return
    }
    setErro('')
    setLogada(true)
    await carregarAdmin()
  }

  if (!logada) {
    return (
      <main className="admin-pagina">
        {cabecalho}
        <section className="admin-cartao admin-login">
          <p className="dica">Entre com o email e a senha criados no Supabase para ver a agenda.</p>
          <label>
            Email
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
            />
          </label>
          <label>
            Senha
            <input
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              type="password"
              autoComplete="current-password"
              onKeyDown={(e) => {
                if (e.key === 'Enter') void entrar()
              }}
            />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <button className="botao botao-rosa" onClick={entrar} disabled={entrando}>
            {entrando ? 'Entrando…' : 'Entrar'}
          </button>
        </section>
      </main>
    )
  }

  const nomeServico = (id: string) =>
    todosServicos.find((s) => s.id === id)?.nome ?? 'Serviço'

  async function cancelar(id: string) {
    const { error } = await supabase!
      .from('agendamentos')
      .update({ status: 'cancelado' })
      .eq('id', id)
    if (error) {
      setErroAdmin('Não consegui cancelar agora. Confira sua internet e tente de novo.')
      return
    }
    setErroAdmin('')
    setConfirmandoCancelarId('')
    await carregarAdmin()
    aoMudar()
  }

  async function adicionarFolga() {
    // Os campos são hora de parede de São Paulo, mesmo em outro fuso.
    const inicio = instanteDeLocalSaoPaulo(folgaInicio)
    const fim = instanteDeLocalSaoPaulo(folgaFim)
    if (!inicio || !fim) {
      setErroAdmin('Preencha quando a folga começa e quando termina.')
      return
    }
    if (fim <= inicio) {
      setErroAdmin('O fim da folga precisa ser depois do começo.')
      return
    }
    const { error } = await supabase!.from('bloqueios').insert({
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      motivo: folgaMotivo.trim() || null,
    })
    if (error) {
      setErroAdmin('Não consegui bloquear esse período. Confira sua internet e tente de novo.')
      return
    }
    setErroAdmin('')
    setAvisoAdmin('Período bloqueado. Ele já não aparece como livre no site.')
    setFolgaInicio('')
    setFolgaFim('')
    setFolgaMotivo('')
    await carregarAdmin()
    aoMudar()
  }

  async function removerFolga(id: string) {
    const { error } = await supabase!.from('bloqueios').delete().eq('id', id)
    if (error) {
      setErroAdmin('Não consegui remover o bloqueio. Confira sua internet e tente de novo.')
      return
    }
    setErroAdmin('')
    setConfirmandoRemoverFolgaId('')
    await carregarAdmin()
    aoMudar()
  }

  async function salvarServico(s: Servico) {
    setAvisoServico('')
    if (!Number.isFinite(s.duracao_min) || s.duracao_min <= 0 || s.duracao_min > 480) {
      setErroServico(`A duração de “${s.nome}” precisa ser entre 1 e 480 minutos.`)
      return
    }
    if (s.preco !== null && (!Number.isFinite(s.preco) || s.preco < 0)) {
      setErroServico(`O preço de “${s.nome}” não pode ser negativo. Deixe vazio para “consultar”.`)
      return
    }
    const { error } = await supabase!
      .from('servicos')
      .update({
        preco: s.preco === null ? null : Math.round(s.preco * 100) / 100,
        duracao_min: Math.round(s.duracao_min),
        ativo: s.ativo,
      })
      .eq('id', s.id)
    if (error) {
      setErroServico('Não consegui salvar. Confira sua internet e tente de novo.')
      return
    }
    setErroServico('')
    setAvisoServico(`“${s.nome}” salvo.`)
    aoMudar()
  }

  async function adicionarServico() {
    const nome = novoNome.trim()
    const duracao = Number(novaDuracao)
    const preco = novoPreco.trim() === '' ? null : Number(novoPreco.replace(',', '.'))
    setAvisoServico('')
    if (!nome) {
      setErroServico('Escreva o nome do serviço para adicionar.')
      return
    }
    if (todosServicos.some((s) => s.nome.trim().toLowerCase() === nome.toLowerCase())) {
      setErroServico('Já existe um serviço com esse nome.')
      return
    }
    if (!Number.isFinite(duracao) || duracao <= 0) {
      setErroServico('A duração precisa ser maior que zero, em minutos.')
      return
    }
    if (preco !== null && (!Number.isFinite(preco) || preco < 0)) {
      setErroServico('O preço não pode ser negativo. Deixe vazio para aparecer “consultar”.')
      return
    }
    setErroServico('')
    setAdicionandoServico(true)
    const ordem = todosServicos.reduce((max, s) => Math.max(max, s.ordem), 0) + 1
    const { data, error } = await supabase!
      .from('servicos')
      .insert({
        nome,
        preco,
        duracao_min: Math.round(duracao),
        ativo: novoAtivo,
        ordem,
      })
      .select()
      .single()
    setAdicionandoServico(false)
    if (error) {
      setErroServico(
        error.code === '23505'
          ? 'Já existe um serviço com esse nome.'
          : 'Não consegui adicionar agora. Confira sua internet e tente de novo.',
      )
      return
    }
    if (data) {
      setTodosServicos([...todosServicos, data as Servico].sort((a, b) => a.ordem - b.ordem))
    } else {
      await carregarAdmin()
    }
    setNovoNome('')
    setNovoPreco('')
    setNovaDuracao('60')
    setNovoAtivo(true)
    setAvisoServico(`Serviço “${nome}” adicionado 🌸`)
    aoMudar()
  }

  async function excluirServico(s: Servico) {
    setConfirmandoExcluirId('')
    setAvisoServico('')
    const { error } = await supabase!.from('servicos').delete().eq('id', s.id)
    if (error) {
      setErroServico(
        error.code === '23503'
          ? `Não dá para excluir “${s.nome}” porque já tem agendamento nele. Desmarque “ativo” e salve para esconder do site.`
          : 'Não consegui excluir agora. Confira sua internet e tente de novo.',
      )
      return
    }
    setErroServico('')
    setTodosServicos(todosServicos.filter((x) => x.id !== s.id))
    setAvisoServico(`Serviço “${s.nome}” excluído.`)
    aoMudar()
  }

  async function salvarConfig() {
    const paraMin = (h: string) => {
      const [hh, mm] = h.slice(0, 5).split(':').map(Number)
      return hh * 60 + mm
    }
    const sol = paraMin(cfg.por_do_sol)
    const almocoIni = paraMin(cfg.almoco_inicio)
    const almocoFim = paraMin(cfg.almoco_fim)
    if (![sol, almocoIni, almocoFim].every(Number.isFinite)) {
      setErroAdmin('Preencha todos os horários antes de salvar.')
      return
    }
    if (sol <= 9 * 60 || sol >= 20 * 60) {
      setErroAdmin('O pôr do sol precisa ficar entre 9h e 20h, senão sexta ou sábado ficam sem atendimento.')
      return
    }
    if (almocoFim <= almocoIni) {
      setErroAdmin('O almoço precisa terminar depois de começar.')
      return
    }
    const { error } = await supabase!
      .from('config')
      .update({
        por_do_sol: cfg.por_do_sol,
        almoco_inicio: cfg.almoco_inicio,
        almoco_fim: cfg.almoco_fim,
      })
      .eq('id', 1)
    if (error) {
      setErroAdmin('Não consegui salvar os horários. Confira sua internet e tente de novo.')
      return
    }
    setErroAdmin('')
    setAvisoAdmin('Horários salvos. O site já está usando os novos horários.')
    aoMudar()
  }

  async function sair() {
    await supabase!.auth.signOut()
    setLogada(false)
    setAba('agenda')
  }

  const confirmados = agenda.filter((a) => a.status === 'confirmado')
  const deAmanha = confirmados.filter((a) => dataSaoPaulo(new Date(a.inicio)) === amanhaSaoPaulo())

  async function copiarLink(a: Agendamento) {
    if (!a.token) return
    try {
      await navigator.clipboard.writeText(linkAgendamento(a.token))
      setLinkParaCopiar(null)
      setLinkCopiado(a.id)
      window.setTimeout(() => setLinkCopiado(''), 2500)
    } catch {
      // Sem window.prompt nativo: mostra o link num campo inline para copiar.
      setLinkParaCopiar({ id: a.id, url: linkAgendamento(a.token) })
    }
  }
  const porDia: { dia: string; itens: Agendamento[] }[] = []
  for (const a of confirmados) {
    const chave = dataSaoPaulo(new Date(a.inicio))
    const grupo = porDia.find((g) => g.dia === chave)
    if (grupo) grupo.itens.push(a)
    else porDia.push({ dia: chave, itens: [a] })
  }

  const abas: { id: AbaAdmin; rotulo: string; icone: ReactNode }[] = [
    { id: 'agenda', rotulo: 'Agenda', icone: <IconeCalendario className="icone-linha" /> },
    { id: 'folgas', rotulo: 'Folgas', icone: <IconeRelogio className="icone-linha" /> },
    { id: 'servicos', rotulo: 'Serviços', icone: <Lotus className="lotus-aba" /> },
    { id: 'ajustes', rotulo: 'Ajustes', icone: <IconeEngrenagem className="icone-linha" /> },
  ]

  return (
    <main className="admin-pagina">
      {cabecalho}

      <nav className="admin-abas" aria-label="Seções da área da Elisangela">
        {abas.map((a) => (
          <button
            key={a.id}
            className={aba === a.id ? 'admin-aba ativa' : 'admin-aba'}
            onClick={() => setAba(a.id)}
            aria-pressed={aba === a.id}
          >
            {a.icone} {a.rotulo}
          </button>
        ))}
      </nav>

      {erroAdmin && <p className="erro">{erroAdmin}</p>}
      {avisoAdmin && <p className="aviso">{avisoAdmin}</p>}

      {aba === 'agenda' && (
        <section>
          <div className="admin-cartao admin-lembretes">
            <h3 className="admin-secao-titulo">Lembrar clientes de amanhã</h3>
            {deAmanha.length === 0 ? (
              <p className="dica">Ninguém agendado para amanhã. Nada para lembrar hoje.</p>
            ) : (
              <>
                <p className="dica">
                  Toque em “Enviar lembrete” para abrir o WhatsApp de cada cliente com a
                  mensagem pronta — é só apertar enviar.
                </p>
                {deAmanha.map((a) => (
                  <div key={a.id} className="admin-lembrete-linha">
                    <span>
                      <strong>{formatarHoraCurta(a.inicio)}</strong> · {a.cliente_nome} ·{' '}
                      {nomeServico(a.servico_id)}
                    </span>
                    <a
                      className="botao-rosa-claro"
                      href={linkLembrete(a, nomeServico(a.servico_id))}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconeWhats className="icone-linha" /> Enviar lembrete
                    </a>
                  </div>
                ))}
              </>
            )}
          </div>
          {porDia.length === 0 && (
            <div className="admin-cartao admin-vazio">
              <Lotus className="lotus-vazio" />
              <p>Nenhum agendamento por enquanto 🌸</p>
              <p className="dica">Quando uma cliente reservar pelo site, o horário aparece aqui.</p>
            </div>
          )}
          {porDia.map((grupo) => (
            <div key={grupo.dia}>
              <h3 className="admin-dia">
                <IconeCalendario className="icone-dia" />
                <span>{formatarDiaLongo(grupo.itens[0].inicio)}</span>
                <span className="admin-dia-linha" aria-hidden="true" />
              </h3>
              {grupo.itens.map((a) => (
                <article key={a.id} className="admin-agendamento">
                  <div className="admin-agendamento-topo">
                    <div className="admin-agendamento-info">
                      <p className="admin-agendamento-hora">
                        <IconeRelogio className="icone-hora" />
                        {formatarHoraCurta(a.inicio)} - {formatarHoraCurta(a.fim)}
                      </p>
                      <p className="admin-agendamento-cliente">{a.cliente_nome}</p>
                    </div>
                    <span className="admin-chip">
                      <IconeTroca className="icone-linha" /> {nomeServico(a.servico_id)}
                    </span>
                  </div>
                  <div className="admin-agendamento-acoes">
                    <a
                      className="botao-rosa-claro"
                      href={linkWhatsCliente(a.cliente_whatsapp)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconeWhats className="icone-linha" /> WhatsApp da cliente
                    </a>
                    <button
                      className="botao-contorno-rosa"
                      onClick={() => setConfirmandoCancelarId(a.id)}
                    >
                      <IconeCalendario className="icone-linha" /> Cancelar agendamento
                    </button>
                    <a
                      className="botao-contorno-rosa"
                      href={linkLembrete(a, nomeServico(a.servico_id))}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconeWhats className="icone-linha" /> Enviar lembrete
                    </a>
                    {a.token && (
                      <button className="botao-contorno-rosa" onClick={() => copiarLink(a)}>
                        {linkCopiado === a.id
                          ? 'Link copiado!'
                          : 'Copiar link de cancelar/remarcar'}
                      </button>
                    )}
                  </div>
                  {confirmandoCancelarId === a.id && (
                    <ConfirmacaoInline
                      escura
                      texto={`Tem certeza que quer cancelar o agendamento de ${a.cliente_nome}? O horário será liberado.`}
                      rotuloConfirmar="Sim, cancelar"
                      aoConfirmar={() => cancelar(a.id)}
                      aoVoltar={() => setConfirmandoCancelarId('')}
                    />
                  )}
                  {linkParaCopiar?.id === a.id && (
                    <div className="confirmacao-inline confirmacao-inline-escura">
                      <p className="confirmacao-inline-texto">Copie o link da cliente:</p>
                      <input
                        className="link-para-copiar"
                        readOnly
                        value={linkParaCopiar.url}
                        onFocus={(e) => e.target.select()}
                        aria-label="Link de cancelar/remarcar da cliente"
                      />
                      <div className="confirmacao-inline-acoes">
                        <button
                          type="button"
                          className="confirmacao-inline-voltar"
                          onClick={() => setLinkParaCopiar(null)}
                        >
                          Fechar
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ))}
        </section>
      )}

      {aba === 'folgas' && (
        <section className="admin-cartao">
          <h3 className="admin-secao-titulo">Folgas e bloqueios</h3>
          {bloqueios.length === 0 && <p className="dica">Nenhum período bloqueado.</p>}
          {bloqueios.map((b) => (
            <div key={b.id}>
              <div className="linha-agenda">
                <div>
                  {formatarDataHora(b.inicio)} até {formatarDataHora(b.fim)}
                  {b.motivo ? ` · ${b.motivo}` : ''}
                </div>
                <button
                  className="botao-pequeno"
                  onClick={() => setConfirmandoRemoverFolgaId(b.id)}
                >
                  Remover
                </button>
              </div>
              {confirmandoRemoverFolgaId === b.id && (
                <ConfirmacaoInline
                  escura
                  texto="Tem certeza que quer remover esse bloqueio? O período volta a ficar livre para agendamento."
                  rotuloConfirmar="Sim, remover"
                  aoConfirmar={() => removerFolga(b.id)}
                  aoVoltar={() => setConfirmandoRemoverFolgaId('')}
                />
              )}
            </div>
          ))}
          <label>
            Começa
            <input
              type="datetime-local"
              value={folgaInicio}
              onChange={(e) => setFolgaInicio(e.target.value)}
            />
          </label>
          <label>
            Termina
            <input
              type="datetime-local"
              value={folgaFim}
              onChange={(e) => setFolgaFim(e.target.value)}
            />
          </label>
          <label>
            Motivo (opcional)
            <input value={folgaMotivo} onChange={(e) => setFolgaMotivo(e.target.value)} />
          </label>
          <button className="botao botao-rosa" onClick={adicionarFolga}>
            Bloquear esse período
          </button>
        </section>
      )}

      {aba === 'servicos' && (
        <section className="admin-cartao">
          <h3 className="admin-secao-titulo">Serviços, preços e durações</h3>
          <p className="dica">Preço vazio aparece como “consultar”. Duração em minutos.</p>
          {erroServico && <p className="erro">{erroServico}</p>}
          {avisoServico && <p className="aviso">{avisoServico}</p>}
          {todosServicos.map((s, i) => (
            <div key={s.id}>
            <div className="linha-servico-admin">
              <span>{s.nome}</span>
              <input
                aria-label={`Preço de ${s.nome}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="consultar"
                value={s.preco ?? ''}
                onChange={(e) => {
                  const copia = [...todosServicos]
                  copia[i] = { ...s, preco: e.target.value === '' ? null : Number(e.target.value) }
                  setTodosServicos(copia)
                }}
              />
              <input
                aria-label={`Duração em minutos de ${s.nome}`}
                type="number"
                min="15"
                step="15"
                value={s.duracao_min}
                onChange={(e) => {
                  const copia = [...todosServicos]
                  copia[i] = { ...s, duracao_min: Number(e.target.value) }
                  setTodosServicos(copia)
                }}
              />
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={s.ativo}
                  onChange={(e) => {
                    const copia = [...todosServicos]
                    copia[i] = { ...s, ativo: e.target.checked }
                    setTodosServicos(copia)
                  }}
                />
                ativo
              </label>
              <button className="botao-pequeno" onClick={() => salvarServico(todosServicos[i])}>
                Salvar
              </button>
              <button
                className="botao-pequeno botao-excluir"
                onClick={() => setConfirmandoExcluirId(s.id)}
                aria-label={`Excluir ${s.nome}`}
              >
                Excluir
              </button>
            </div>
            {confirmandoExcluirId === s.id && (
              <ConfirmacaoInline
                escura
                texto={`Tem certeza que quer excluir o serviço “${s.nome}”? Essa ação não tem volta.`}
                rotuloConfirmar="Sim, excluir"
                aoConfirmar={() => excluirServico(s)}
                aoVoltar={() => setConfirmandoExcluirId('')}
              />
            )}
            </div>
          ))}

          <div className="novo-servico">
            <h4 className="novo-servico-titulo">Adicionar serviço</h4>
            <div className="novo-servico-campos">
              <label className="novo-servico-nome">
                Nome do serviço
                <input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex.: Esmaltação em gel"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void adicionarServico()
                  }}
                />
              </label>
              <label>
                Preço (R$, opcional)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="consultar"
                  value={novoPreco}
                  onChange={(e) => setNovoPreco(e.target.value)}
                />
              </label>
              <label>
                Duração (minutos)
                <input
                  type="number"
                  min="15"
                  step="15"
                  value={novaDuracao}
                  onChange={(e) => setNovaDuracao(e.target.value)}
                />
              </label>
              <label className="checkbox novo-servico-ativo">
                <input
                  type="checkbox"
                  checked={novoAtivo}
                  onChange={(e) => setNovoAtivo(e.target.checked)}
                />
                ativo
              </label>
            </div>
            <button
              className="botao botao-rosa"
              onClick={adicionarServico}
              disabled={adicionandoServico}
            >
              {adicionandoServico ? 'Adicionando…' : 'Adicionar serviço'}
            </button>
          </div>
        </section>
      )}

      {aba === 'ajustes' && (
        <section className="admin-cartao">
          <h3 className="admin-secao-titulo">Horários</h3>
          <label>
            Pôr do sol (sexta fecha, sábado abre)
            <input
              type="time"
              value={cfg.por_do_sol.slice(0, 5)}
              onChange={(e) => setCfg({ ...cfg, por_do_sol: e.target.value })}
            />
          </label>
          <label>
            Almoço começa
            <input
              type="time"
              value={cfg.almoco_inicio.slice(0, 5)}
              onChange={(e) => setCfg({ ...cfg, almoco_inicio: e.target.value })}
            />
          </label>
          <label>
            Almoço termina
            <input
              type="time"
              value={cfg.almoco_fim.slice(0, 5)}
              onChange={(e) => setCfg({ ...cfg, almoco_fim: e.target.value })}
            />
          </label>
          <button className="botao botao-rosa" onClick={salvarConfig}>
            Salvar horários
          </button>
          <div className="admin-sair">
            <button className="botao-contorno-rosa" onClick={sair}>
              Sair da conta
            </button>
          </div>
        </section>
      )}
    </main>
  )
}
