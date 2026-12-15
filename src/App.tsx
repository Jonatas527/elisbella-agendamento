import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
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
  formatarDataHora,
  formatarDia,
  formatarDuracao,
  formatarHora,
  formatarPreco,
  horariosLivres,
  proximosDias,
} from './lib/horarios'

const WHATSAPP_ELISBELLA = '5511960706488'
const WHATSAPP_EXIBICAO = '(11) 96070-6488'
const ENDERECO = 'R. Afonso Vidal, 272 - Vila Andrade, São Paulo - SP'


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
  const [paginaAdmin, setPaginaAdmin] = useState(false)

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
        .gte('inicio', inicio.toISOString())
        .lt('inicio', fim.toISOString()),
    ])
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

      {carregando ? (
        <p className="centro">Carregando horários…</p>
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
  return `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`
}

// Mensagem pronta que a cliente envia pra Elisangela ao concluir a reserva.
function linkWhatsConfirmacao(reserva: {
  servico: Servico
  inicio: Date
  fim: Date
  nome: string
}): string {
  const diaSemana = reserva.inicio.toLocaleDateString('pt-BR', { weekday: 'long' })
  const diaMes = reserva.inicio.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
  const texto = [
    'Oi, Elisangela! 🌸 Acabei de agendar pelo site:',
    `Serviço: ${reserva.servico.nome}`,
    `Dia: ${diaSemana}, ${diaMes}`,
    `Horário: ${formatarHoraMensagem(reserva.inicio)} às ${formatarHoraMensagem(reserva.fim)}`,
    `Nome: ${reserva.nome}`,
    'Pode confirmar, por favor?',
  ].join('\n')
  return `https://wa.me/${WHATSAPP_ELISBELLA}?text=${encodeURIComponent(texto)}`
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
  const [confirmado, setConfirmado] = useState<{
    servico: Servico
    inicio: Date
    fim: Date
    nome: string
  } | null>(null)

  const dias = useMemo(() => proximosDias(14), [])
  const livres = useMemo(
    () => (servico && dia ? horariosLivres(dia, servico.duracao_min, config, ocupados) : []),
    [servico, dia, config, ocupados],
  )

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
    if (enviando || confirmado) return
    if (!servico || !hora || !nome.trim() || whatsapp.replace(/\D/g, '').length < 10) {
      setErro('Preencha seu nome e um WhatsApp válido para confirmar.')
      return
    }
    setEnviando(true)
    setErro('')
    const fim = new Date(hora.getTime() + servico.duracao_min * 60000)

    if (supabase) {
      const { error } = await supabase.from('agendamentos').insert({
        servico_id: servico.id,
        cliente_nome: nome.trim(),
        cliente_whatsapp: whatsapp.trim(),
        inicio: hora.toISOString(),
        fim: fim.toISOString(),
      })
      if (error) {
        setEnviando(false)
        setErro(
          error.message.includes('sem_conflito') || error.code === '23P01'
            ? 'Esse horário acabou de ser ocupado. Escolha outro, por favor.'
            : 'Não consegui salvar o agendamento. Tente de novo ou chame no WhatsApp.',
        )
        await aoAgendar()
        return
      }
    }
    setEnviando(false)
    setConfirmado({ servico, inicio: hora, fim, nome: nome.trim() })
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
        <h2 className="titulo-passo"><Lotus className="lotus-titulo" /> 1. Escolha o serviço</h2>
        <div className="lista-servicos">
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
          <h2 className="titulo-passo"><Lotus className="lotus-titulo" /> 2. Escolha o dia</h2>
          <div className="grade-dias">
            {dias.map((d) => (
              <button
                key={d.toISOString()}
                className={dia?.getTime() === d.getTime() ? 'dia selecionado' : 'dia'}
                onClick={() => {
                  setDia(d)
                  setHora(null)
                }}
              >
                {formatarDia(d)}
              </button>
            ))}
          </div>
        </section>
      )}

      {servico && dia && (
        <section className="cartao">
          <h2 className="titulo-passo"><Lotus className="lotus-titulo" /> 3. Horários livres</h2>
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
          <h2 className="titulo-passo"><Lotus className="lotus-titulo" /> 4. Seus dados</h2>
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

// ------------------------------------------------------------------- admin

type AbaAdmin = 'agenda' | 'folgas' | 'servicos' | 'ajustes'

function formatarHoraCurta(iso: string): string {
  const d = new Date(iso)
  const h = d.getHours()
  const m = d.getMinutes()
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

function formatarDiaLongo(iso: string): string {
  const d = new Date(iso)
  const semana = d.toLocaleDateString('pt-BR', { weekday: 'long' })
  const resto = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${resto}`
}

function linkWhatsCliente(whatsapp: string): string {
  const digitos = whatsapp.replace(/\D/g, '')
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos
  return `https://wa.me/${numero}`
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

  const carregarAdmin = useCallback(async () => {
    if (!supabase) return
    const [a, b, s, c] = await Promise.all([
      supabase
        .from('agendamentos')
        .select('*')
        .gte('inicio', new Date().toISOString())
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
    await supabase!.from('agendamentos').update({ status: 'cancelado' }).eq('id', id)
    await carregarAdmin()
    aoMudar()
  }

  async function adicionarFolga() {
    if (!folgaInicio || !folgaFim) return
    await supabase!.from('bloqueios').insert({
      inicio: new Date(folgaInicio).toISOString(),
      fim: new Date(folgaFim).toISOString(),
      motivo: folgaMotivo || null,
    })
    setFolgaInicio('')
    setFolgaFim('')
    setFolgaMotivo('')
    await carregarAdmin()
    aoMudar()
  }

  async function removerFolga(id: string) {
    await supabase!.from('bloqueios').delete().eq('id', id)
    await carregarAdmin()
    aoMudar()
  }

  async function salvarServico(s: Servico) {
    await supabase!
      .from('servicos')
      .update({ preco: s.preco, duracao_min: s.duracao_min, ativo: s.ativo })
      .eq('id', s.id)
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
    if (!window.confirm(`Excluir o serviço “${s.nome}”? Essa ação não tem volta.`)) return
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
    await supabase!
      .from('config')
      .update({
        por_do_sol: cfg.por_do_sol,
        almoco_inicio: cfg.almoco_inicio,
        almoco_fim: cfg.almoco_fim,
      })
      .eq('id', 1)
    aoMudar()
  }

  async function sair() {
    await supabase!.auth.signOut()
    setLogada(false)
    setAba('agenda')
  }

  const confirmados = agenda.filter((a) => a.status === 'confirmado')
  const porDia: { dia: string; itens: Agendamento[] }[] = []
  for (const a of confirmados) {
    const d = new Date(a.inicio)
    const chave = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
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

      {aba === 'agenda' && (
        <section>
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
                    <button className="botao-contorno-rosa" onClick={() => cancelar(a.id)}>
                      <IconeCalendario className="icone-linha" /> Cancelar agendamento
                    </button>
                  </div>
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
            <div key={b.id} className="linha-agenda">
              <div>
                {formatarDataHora(b.inicio)} até {formatarDataHora(b.fim)}
                {b.motivo ? ` · ${b.motivo}` : ''}
              </div>
              <button className="botao-pequeno" onClick={() => removerFolga(b.id)}>
                Remover
              </button>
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
          {todosServicos.map((s, i) => (
            <div key={s.id} className="linha-servico-admin">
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
                onClick={() => excluirServico(s)}
                aria-label={`Excluir ${s.nome}`}
              >
                Excluir
              </button>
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
            {erroServico && <p className="erro">{erroServico}</p>}
            {avisoServico && <p className="aviso">{avisoServico}</p>}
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
