import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  const [mostrarAdmin, setMostrarAdmin] = useState(false)
  const adminRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (mostrarAdmin) {
      adminRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [mostrarAdmin])

  const carregar = useCallback(async () => {
    if (!supabase) return
    setCarregando(true)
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
    setCarregando(false)
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  return (
    <div className="pagina">
      <div className="fundo-decor" aria-hidden="true">
        <span className="circulo circulo-1" />
        <span className="circulo circulo-2" />
        <span className="circulo circulo-3" />
        <Lotus className="lotus-fundo lotus-esquerda" />
        <Lotus className="lotus-fundo lotus-direita" />
      </div>
      <header className="topo">
        <h1 className="topo-marca">Elisbella</h1>
        <p className="topo-slogan">Suas unhas, no seu horário 💅</p>
        <div className="divisor-lotus" aria-hidden="true">
          <span />
          <Lotus className="lotus-divisor" />
          <span />
        </div>
        <p className="topo-texto">
          Escolha o serviço, o dia e o horário livre. A confirmação chega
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
        <Agendar servicos={servicos} config={config} ocupados={ocupados} aoAgendar={carregar} />
      )}

      {mostrarAdmin && (
        <div ref={adminRef} className="admin-secao" id="area-elisangela">
          <Admin
            servicos={servicos}
            config={config}
            aoFechar={() => setMostrarAdmin(false)}
            aoMudar={() => {
              void carregar()
            }}
          />
        </div>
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
        <button className="link-discreto rodape-area" onClick={() => setMostrarAdmin((v) => !v)}>
          {mostrarAdmin ? 'Fechar área da Elisangela' : 'Área da Elisangela'}{' '}
          <span aria-hidden="true">↗</span>
        </button>
      </footer>
    </div>
  )
}

// ---------------------------------------------------------------- agendamento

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
  const [confirmado, setConfirmado] = useState<{ servico: Servico; inicio: Date } | null>(null)

  const dias = useMemo(() => proximosDias(14), [])
  const livres = useMemo(
    () => (servico && dia ? horariosLivres(dia, servico.duracao_min, config, ocupados) : []),
    [servico, dia, config, ocupados],
  )

  async function confirmar() {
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
    setConfirmado({ servico, inicio: hora })
    await aoAgendar()
  }

  if (confirmado) {
    const texto = encodeURIComponent(
      `Oi, Elisangela! Sou ${nome.trim()} e acabei de agendar pelo site: ${confirmado.servico.nome}, ${formatarDataHora(confirmado.inicio.toISOString())}. Pode confirmar, por favor?`,
    )
    return (
      <section className="cartao centro">
        <h2>Horário reservado! 🎉</h2>
        <p>
          {confirmado.servico.nome} · {formatarDataHora(confirmado.inicio.toISOString())}
        </p>
        <p>Toque no botão para confirmar com a Elisangela no WhatsApp:</p>
        <a
          className="botao botao-whats"
          href={`https://wa.me/${WHATSAPP_ELISBELLA}?text=${texto}`}
          target="_blank"
          rel="noreferrer"
        >
          Confirmar no WhatsApp
        </a>
        <button
          className="link-discreto"
          onClick={() => {
            setConfirmado(null)
            setServico(null)
            setDia(null)
            setHora(null)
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

  if (modoDemo || !supabase) {
    return (
      <section className="cartao admin">
        <div className="admin-topo">
          <h2>Área da Elisangela</h2>
          <button className="link-discreto" onClick={aoFechar}>
            Fechar
          </button>
        </div>
        <p>Conecte o Supabase (veja o README) para ativar o login e a agenda.</p>
      </section>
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
      <section className="cartao admin">
        <div className="admin-topo">
          <h2>Área da Elisangela</h2>
          <button className="link-discreto" onClick={aoFechar}>
            Fechar
          </button>
        </div>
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
        <button className="botao" onClick={entrar} disabled={entrando}>
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
      </section>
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

  return (
    <section className="cartao admin">
      <div className="admin-topo">
        <h2>Agenda da Elisangela</h2>
        <span>
          <button
            className="link-discreto"
            onClick={async () => {
              await supabase!.auth.signOut()
              setLogada(false)
            }}
          >
            Sair
          </button>
          <button className="link-discreto" onClick={aoFechar}>
            Fechar
          </button>
        </span>
      </div>

      {agenda.filter((a) => a.status === 'confirmado').length === 0 && (
        <p>Nenhum agendamento futuro.</p>
      )}
      {agenda
        .filter((a) => a.status === 'confirmado')
        .map((a) => (
          <div key={a.id} className="linha-agenda">
            <div>
              <strong>{formatarDataHora(a.inicio)}</strong> — {nomeServico(a.servico_id)}
              <br />
              {a.cliente_nome} · {a.cliente_whatsapp}
            </div>
            <button className="botao-pequeno" onClick={() => cancelar(a.id)}>
              Cancelar
            </button>
          </div>
        ))}

      <h3>Folgas e bloqueios</h3>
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
        <input type="datetime-local" value={folgaFim} onChange={(e) => setFolgaFim(e.target.value)} />
      </label>
      <label>
        Motivo (opcional)
        <input value={folgaMotivo} onChange={(e) => setFolgaMotivo(e.target.value)} />
      </label>
      <button className="botao" onClick={adicionarFolga}>
        Bloquear esse período
      </button>

      <h3>Serviços, preços e durações</h3>
      <p className="dica">Preço vazio aparece como “consultar”.</p>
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
        </div>
      ))}

      <h3>Horários</h3>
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
      <button className="botao" onClick={salvarConfig}>
        Salvar horários
      </button>
    </section>
  )
}
