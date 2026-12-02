import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlarmClock,
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  ClipboardList,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Search,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react'
import { esVencida, useApp, useUsuario } from '../store'
import { diasEntre, fmtCorta, fmtFecha, nombrePeriodo } from '../lib/core'
import type { Cliente, ContactoHistorial, EstadoCliente } from '../types'
import {
  Avatar,
  Button,
  Card,
  Chip,
  cn,
  Empty,
  ESTADOS_CLIENTE,
  ETQ,
  Modal,
  PageHeader,
  Proximamente,
  Segmented,
  Semaforo,
} from '../components/ui'

/* ───────── Utilidades del módulo ───────── */

const ORIGEN: Record<Cliente['origen'], string> = {
  web: 'Página web',
  referido: 'Referido',
  directo: 'Contacto directo',
  prospeccion: 'Prospección por zona',
}

const CANAL: Record<ContactoHistorial['canal'], string> = {
  llamada: 'Llamada',
  correo: 'Correo',
  visita: 'Visita',
  reunion: 'Reunión',
  web: 'Formulario web',
  whatsapp: 'WhatsApp',
}

const EN_GESTION: EstadoCliente[] = ['prospecto', 'contactado', 'seguimiento', 'propuesta']
const UMBRAL_DIAS = 7

const necesitaAtencion = (c: Cliente, hoy: string) => EN_GESTION.includes(c.estado) && diasEntre(c.ultimoContacto, hoy) > UMBRAL_DIAS

function diasTexto(n: number) {
  if (n <= 0) return 'Hoy'
  if (n === 1) return 'Hace 1 día'
  return `Hace ${n} días`
}

/* ───────── Activación de cliente ───────── */

function ModalActivar({ cliente, onCerrar }: { cliente: Cliente | null; onCerrar: () => void }) {
  const usuarios = useApp((s) => s.usuarios)
  const tareas = useApp((s) => s.tareas)
  const hoy = useApp((s) => s.hoy)
  const moverCliente = useApp((s) => s.moverCliente)
  const asesoras = usuarios.filter((u) => u.rol === 'asesora')
  const [elegida, setElegida] = useState<string>('')
  const valor = elegida || cliente?.asesoraId || asesoras[0]?.id || ''

  const carga = (id: string) => tareas.filter((t) => t.responsableId === id && t.estado !== 'realizada').length
  const vencidas = (id: string) => tareas.filter((t) => t.responsableId === id && esVencida(t, hoy)).length

  return (
    <Modal
      abierto={!!cliente}
      onCerrar={onCerrar}
      titulo="Activar cliente"
      descripcion={cliente ? `${cliente.nombre} pasa a cliente activo.` : undefined}
      ancho={600}
    >
      <div className="rounded-2xl bg-petrol/[0.04] p-4 text-[14px] leading-relaxed text-ink-soft">
        Al activarlo se crean sus tareas iniciales para la asesora que elijas: evaluación inicial de estándares mínimos, matriz de peligros y plan de trabajo anual.
        Las verá en su celular al iniciar el día y la gerencia las seguirá en el tablero.
      </div>
      <div className="mt-5">
        <span className="label">Asesora asignada</span>
        <div className="grid gap-2">
          {asesoras.map((a) => {
            const activa = valor === a.id
            return (
              <button
                key={a.id}
                onClick={() => setElegida(a.id)}
                className={cn(
                  'flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                  activa ? 'bg-petrol text-white shadow-[0_12px_30px_-16px_rgba(7,26,69,.8)]' : 'bg-canvas/60 ring-1 ring-ink/5 hover:ring-ink/15',
                )}
                aria-pressed={activa}
              >
                <Avatar nombre={a.nombre} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="text-[14.5px] font-medium">{a.nombre}</div>
                  <div className={cn('text-[12.5px]', activa ? 'text-white/60' : 'text-ink-mute')}>
                    {carga(a.id)} tareas abiertas{vencidas(a.id) ? ` · ${vencidas(a.id)} vencidas` : ''}
                  </div>
                </div>
                <Semaforo estado={vencidas(a.id) ? 'rojo' : carga(a.id) > 4 ? 'amarillo' : 'verde'} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button
          variant="primary"
          disabled={!valor}
          onClick={() => {
            if (cliente) moverCliente(cliente.id, 'activo', valor)
            onCerrar()
          }}
        >
          Activar y crear tareas
        </Button>
      </div>
    </Modal>
  )
}

function SelectorEstado({ cliente, onActivar, oscuro, compacto }: { cliente: Cliente; onActivar: (c: Cliente) => void; oscuro?: boolean; compacto?: boolean }) {
  const moverCliente = useApp((s) => s.moverCliente)
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Mover a otra etapa</span>
      <select
        value={cliente.estado}
        onChange={(e) => {
          const nuevo = e.target.value as EstadoCliente
          if (nuevo === cliente.estado) return
          if (nuevo === 'activo') onActivar(cliente)
          else moverCliente(cliente.id, nuevo)
        }}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'cursor-pointer appearance-none rounded-full pr-8 font-medium outline-none transition',
          compacto ? 'h-8 pl-3 text-[12.5px]' : 'h-10 pl-4 text-[13.5px]',
          oscuro ? 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15' : 'bg-ink/[0.05] text-ink ring-1 ring-ink/5 hover:ring-ink/15',
        )}
      >
        {ESTADOS_CLIENTE.map((e) => (
          <option key={e} value={e} className="text-ink">
            {ETQ.estadoCliente[e]}
          </option>
        ))}
      </select>
      <ChevronRight size={14} className={cn('pointer-events-none absolute right-3 rotate-90', oscuro ? 'text-white/60' : 'text-ink-mute')} />
    </label>
  )
}

/* ───────── Vista general: embudo ───────── */

function Embudo({ clientes }: { clientes: Cliente[] }) {
  const conteo = ESTADOS_CLIENTE.map((e) => ({ estado: e, n: clientes.filter((c) => c.estado === e).length }))
  const max = Math.max(1, ...conteo.map((c) => c.n))
  const enGestion = clientes.filter((c) => EN_GESTION.includes(c.estado)).length
  const activos = conteo.find((c) => c.estado === 'activo')?.n ?? 0
  const trabajadores = clientes.filter((c) => c.estado === 'activo').reduce((s, c) => s + c.trabajadores, 0)

  return (
    <Card dark className="rise rise-1" inner="relative overflow-hidden p-6 md:p-8">
      <div className="pointer-events-none absolute -top-28 right-10 h-72 w-72 rounded-full bg-mint/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-hivis/[0.06] blur-3xl" />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-[13px] text-white/50">Relación con los clientes, de primer contacto a cliente activo</div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-8 gap-y-2">
            <div>
              <span className="num text-[64px] leading-none font-semibold text-white">{enGestion}</span>
              <span className="ml-2 text-[14px] text-white/60">en gestión comercial</span>
            </div>
            <div>
              <span className="num text-[64px] leading-none font-semibold text-mint">{activos}</span>
              <span className="ml-2 text-[14px] text-white/60">clientes activos · {trabajadores} trabajadores cubiertos</span>
            </div>
          </div>
        </div>
      </div>

      <ol className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {conteo.map(({ estado, n }, i) => {
          const esActivo = estado === 'activo'
          const esInactivo = estado === 'inactivo'
          return (
            <li key={estado} className="relative">
              <div
                className={cn(
                  'flex h-full flex-col rounded-[1.25rem] p-4 ring-1',
                  esActivo ? 'bg-mint/[0.12] ring-mint/25' : esInactivo ? 'bg-white/[0.02] ring-white/5' : 'bg-white/[0.04] ring-white/[0.07]',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn('num text-[13px] font-semibold', esActivo ? 'text-mint' : 'text-white/40')}>Etapa {i + 1}</span>
                  {i < conteo.length - 2 && <ChevronRight size={15} className="hidden text-white/25 lg:block" />}
                </div>
                <div className={cn('num mt-3 text-[48px] leading-none font-semibold', esActivo ? 'text-mint' : esInactivo ? 'text-white/40' : 'text-white')}>{n}</div>
                <div className={cn('mt-1.5 text-[13px]', esInactivo ? 'text-white/40' : 'text-white/70')}>{ETQ.estadoCliente[estado]}</div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className={cn('h-full origin-left rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]', esActivo ? 'bg-mint' : esInactivo ? 'bg-white/25' : 'bg-hivis')}
                    style={{ transform: `scaleX(${n / max})` }}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

/* ───────── Alertas y agenda ───────── */

function Atencion({ clientes, hoy }: { clientes: Cliente[]; hoy: string }) {
  const lista = clientes
    .filter((c) => necesitaAtencion(c, hoy))
    .sort((a, b) => a.ultimoContacto.localeCompare(b.ultimoContacto))
  return (
    <Card className="rise rise-2" inner="p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-bad/10 text-bad">
            <AlarmClock size={18} />
          </span>
          <div>
            <h2 className="font-display text-[24px] leading-none font-semibold text-petrol">Necesitan atención</h2>
            <p className="mt-1 text-[12.5px] text-ink-mute">Más de {UMBRAL_DIAS} días sin contacto</p>
          </div>
        </div>
        <span className="num text-[34px] leading-none font-semibold text-bad">{lista.length}</span>
      </div>
      {lista.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-ok/[0.07] px-4 py-3 text-[14px] text-ok">Todos los prospectos tienen seguimiento al día.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-2">
          {lista.map((c) => {
            const d = diasEntre(c.ultimoContacto, hoy)
            return (
              <li key={c.id}>
                <Link
                  to={`/comercial/${c.id}`}
                  className="group flex items-center gap-3 rounded-2xl bg-canvas/50 px-4 py-3 ring-1 ring-ink/5 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white hover:ring-ink/10"
                >
                  <Semaforo estado={d > 14 ? 'rojo' : 'amarillo'} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium text-ink">{c.nombre}</div>
                    <div className="text-[12.5px] text-ink-mute">
                      {ETQ.estadoCliente[c.estado]} · último contacto {fmtCorta(c.ultimoContacto)}
                    </div>
                  </div>
                  <span className={cn('num text-[20px] font-semibold', d > 14 ? 'text-bad' : 'text-warn')}>{d} d</span>
                  <ChevronRight size={16} className="text-ink-mute transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function Agenda({ clientes, hoy }: { clientes: Cliente[]; hoy: string }) {
  const lista = clientes
    .filter((c) => c.proximoPaso && c.estado !== 'inactivo')
    .sort((a, b) => a.proximoPaso!.fecha.localeCompare(b.proximoPaso!.fecha))
    .slice(0, 7)
  return (
    <Card className="rise rise-3" inner="p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-petrol/[0.07] text-petrol-3">
            <CalendarClock size={18} />
          </span>
          <div>
            <h2 className="font-display text-[24px] leading-none font-semibold text-petrol">Próximos seguimientos</h2>
            <p className="mt-1 text-[12.5px] text-ink-mute">Cuándo llamar o visitar</p>
          </div>
        </div>
        <Proximamente>Outlook: próximamente</Proximamente>
      </div>
      <ol className="mt-5 flex flex-col">
        {lista.map((c, i) => {
          const d = diasEntre(hoy, c.proximoPaso!.fecha)
          const tono = d < 0 ? 'text-bad' : d <= 1 ? 'text-warn' : 'text-petrol'
          return (
            <li key={c.id} className={cn('flex items-start gap-4 py-3', i > 0 && 'border-t border-ink/[0.06]')}>
              <div className="w-12 shrink-0 text-center">
                <div className={cn('num text-[26px] leading-none font-semibold', tono)}>{c.proximoPaso!.fecha.slice(8, 10)}</div>
                <div className="mt-0.5 text-[11.5px] text-ink-mute">{fmtCorta(c.proximoPaso!.fecha).split(' ')[1]}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-ink">{c.proximoPaso!.texto}</div>
                <Link to={`/comercial/${c.id}`} className="text-[12.5px] text-ink-mute hover:text-petrol-3">
                  {c.nombre}
                </Link>
              </div>
              <span className={cn('mt-0.5 text-[12px] font-medium whitespace-nowrap', tono)}>{d < 0 ? `Venció hace ${-d} d` : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En ${d} días`}</span>
            </li>
          )
        })}
        {lista.length === 0 && <li className="py-6 text-center text-[14px] text-ink-mute">No hay seguimientos programados.</li>}
      </ol>
    </Card>
  )
}

/* ───────── Tablero por etapa ───────── */

function TarjetaCliente({ c, hoy, onActivar }: { c: Cliente; hoy: string; onActivar: (c: Cliente) => void }) {
  const usuarios = useApp((s) => s.usuarios)
  const asesora = usuarios.find((u) => u.id === c.asesoraId)
  const d = diasEntre(c.ultimoContacto, hoy)
  const alerta = necesitaAtencion(c, hoy)
  return (
    <div
      className={cn(
        'group rounded-[1.25rem] bg-white p-1 shadow-[0_0_0_1px_rgba(7,26,69,.06),0_14px_30px_-22px_rgba(7,26,69,.45)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(7,26,69,.1),0_22px_40px_-24px_rgba(7,26,69,.55)]',
        alerta && 'shadow-[0_0_0_1.5px_rgba(207,58,44,.35),0_14px_30px_-22px_rgba(7,26,69,.45)]',
      )}
    >
      <Link to={`/comercial/${c.id}`} className="block rounded-[calc(1.25rem-0.25rem)] px-3.5 pt-3 pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[14.5px] leading-snug font-semibold text-ink">{c.nombre}</div>
          {c.origen === 'web' && (
            <span title="Llegó desde la página web" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hivis/20 text-[#7a5600]">
              <Globe size={13} />
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-ink-mute">
          <span>{c.sector}</span>
          <span className="h-0.5 w-0.5 rounded-full bg-ink-mute" />
          <span>{c.ciudad}</span>
          <span className="h-0.5 w-0.5 rounded-full bg-ink-mute" />
          <span>{c.trabajadores} trabajadores</span>
        </div>
        {c.proximoPaso && c.estado !== 'inactivo' && (
          <div className="mt-3 rounded-xl bg-canvas/70 px-3 py-2">
            <div className="text-[11.5px] text-ink-mute">Próximo paso · {fmtCorta(c.proximoPaso.fecha)}</div>
            <div className="text-[13px] leading-snug text-ink">{c.proximoPaso.texto}</div>
          </div>
        )}
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-ink/[0.06] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {asesora ? (
            <>
              <Avatar nombre={asesora.nombre} size={22} />
              <span className="truncate text-[12px] text-ink-soft">{asesora.nombre.split(' ')[0]}</span>
            </>
          ) : (
            <span className={cn('flex items-center gap-1.5 text-[12px]', alerta ? 'font-medium text-bad' : 'text-ink-mute')}>
              <AlarmClock size={13} />
              {diasTexto(d)}
            </span>
          )}
        </div>
        <SelectorEstado cliente={c} onActivar={onActivar} compacto />
      </div>
    </div>
  )
}

function Tablero({ clientes, hoy, onActivar }: { clientes: Cliente[]; hoy: string; onActivar: (c: Cliente) => void }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-3 md:-mx-8 md:px-8">
      <div className="grid min-w-[1180px] grid-cols-6 gap-3">
        {ESTADOS_CLIENTE.map((e, i) => {
          const items = clientes.filter((c) => c.estado === e)
          return (
            <section key={e} className="flex min-h-[220px] flex-col rounded-[1.5rem] bg-ink/[0.035] p-2 ring-1 ring-ink/[0.04]" aria-label={ETQ.estadoCliente[e]}>
              <header className="flex items-center justify-between px-2.5 pt-2 pb-3">
                <div className="flex items-center gap-2">
                  <span className={cn('num grid h-5 w-5 place-items-center rounded-full text-[11.5px] font-semibold', e === 'activo' ? 'bg-ok text-white' : 'bg-petrol/10 text-petrol-3')}>{i + 1}</span>
                  <span className="text-[13px] font-semibold text-ink">{ETQ.estadoCliente[e]}</span>
                </div>
                <span className="num text-[16px] font-semibold text-ink-mute">{items.length}</span>
              </header>
              <div className="flex flex-1 flex-col gap-2">
                {items.map((c) => (
                  <TarjetaCliente key={c.id} c={c} hoy={hoy} onActivar={onActivar} />
                ))}
                {items.length === 0 && <div className="m-1 grid flex-1 place-items-center rounded-2xl border border-dashed border-ink/10 p-4 text-center text-[12.5px] text-ink-mute">Sin clientes en esta etapa</div>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/* ───────── Página: Gestión comercial ───────── */

type Filtro = 'todos' | 'atencion' | 'web'

export function Comercial() {
  const clientes = useApp((s) => s.clientes)
  const hoy = useApp((s) => s.hoy)
  const prospectoDesdeWeb = useApp((s) => s.prospectoDesdeWeb)
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [activar, setActivar] = useState<Cliente | null>(null)

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    return clientes.filter((c) => {
      if (t && ![c.nombre, c.sector, c.ciudad, c.contacto.nombre].some((x) => x.toLowerCase().includes(t))) return false
      if (filtro === 'atencion' && !necesitaAtencion(c, hoy)) return false
      if (filtro === 'web' && c.origen !== 'web') return false
      return true
    })
  }, [clientes, q, filtro, hoy])

  const navegar = useNavigate()
  const nAtencion = clientes.filter((c) => necesitaAtencion(c, hoy)).length
  const nWeb = clientes.filter((c) => c.origen === 'web').length

  return (
    <div>
      <PageHeader
        modulo={2}
        titulo="Gestión comercial"
        descripcion="Todos los clientes y prospectos en una sola base, cada uno con su etapa, su historial y su próximo paso."
        acciones={
          <>
            <Button icon={Globe} trailing={false} onClick={() => prospectoDesdeWeb()} title="En producción llega solo desde el formulario de efectuandoprocesoshseq.com">
              Simular contacto desde la web
            </Button>
            <Button variant="hivis" icon={MapPin} onClick={() => navegar('/comercial/prospeccion')}>
              Buscar empresas por zona
            </Button>
          </>
        }
      />

      <Embudo clientes={clientes} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <Atencion clientes={clientes} hoy={hoy} />
        <Agenda clientes={clientes} hoy={hoy} />
      </div>

      <section className="rise rise-4 mt-12">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-[34px] leading-none font-semibold text-petrol">Clientes por etapa</h2>
            <p className="mt-2 text-[14px] text-ink-soft">Cambia la etapa desde cada tarjeta. Al activar un cliente se le asigna asesora y se crean sus tareas.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative">
              <span className="sr-only">Buscar cliente</span>
              <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, sector o ciudad" className="field !rounded-full !py-2.5 !pl-10 sm:w-[300px]" />
            </label>
            <Segmented<Filtro>
              valor={filtro}
              onChange={setFiltro}
              opciones={[
                { valor: 'todos', etiqueta: 'Todos', n: clientes.length },
                { valor: 'atencion', etiqueta: 'Sin contacto', n: nAtencion },
                { valor: 'web', etiqueta: 'Desde la web', n: nWeb },
              ]}
            />
          </div>
        </div>
        {filtrados.length === 0 ? (
          <Card inner="p-0">
            <Empty icon={Search} titulo="Ningún cliente coincide" texto="Prueba con otro nombre o quita el filtro." accion={<Button onClick={() => { setQ(''); setFiltro('todos') }}>Quitar filtros</Button>} />
          </Card>
        ) : (
          <Tablero clientes={filtrados} hoy={hoy} onActivar={setActivar} />
        )}
      </section>

      <ModalActivar key={activar?.id ?? 'ninguno'} cliente={activar} onCerrar={() => setActivar(null)} />
    </div>
  )
}

/* ───────── Página: Ficha del cliente ───────── */

function Bloque({ titulo, icon: Ic, children, extra, className }: { titulo: string; icon: typeof Users; children: React.ReactNode; extra?: React.ReactNode; className?: string }) {
  return (
    <Card className={className} inner="p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-petrol/[0.07] text-petrol-3">
            <Ic size={16} />
          </span>
          <h2 className="font-display text-[22px] leading-none font-semibold text-petrol">{titulo}</h2>
        </div>
        {extra}
      </div>
      {children}
    </Card>
  )
}

function FormContacto({ clienteId, hoy }: { clienteId: string; hoy: string }) {
  const agregarContacto = useApp((s) => s.agregarContacto)
  const toast = useApp((s) => s.toast)
  const u = useUsuario()
  const [canal, setCanal] = useState<ContactoHistorial['canal']>('llamada')
  const [resumen, setResumen] = useState('')
  const [pendiente, setPendiente] = useState('')
  const [fecha, setFecha] = useState(hoy)

  return (
    <form
      className="rounded-2xl bg-canvas/50 p-4 ring-1 ring-ink/5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!resumen.trim()) return
        agregarContacto({ clienteId, fecha, usuarioId: u.id, canal, resumen: resumen.trim(), pendiente: pendiente.trim() || undefined })
        toast({ titulo: 'Contacto registrado', detalle: 'Cualquier persona del equipo puede retomarlo desde aquí.', tono: 'ok' })
        setResumen('')
        setPendiente('')
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">Canal</span>
          <select className="field" value={canal} onChange={(e) => setCanal(e.target.value as ContactoHistorial['canal'])}>
            {Object.entries(CANAL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Fecha</span>
          <input type="date" className="field" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>
      <label className="mt-3 block">
        <span className="label">Qué se habló</span>
        <textarea className="field min-h-[84px] resize-y" value={resumen} onChange={(e) => setResumen(e.target.value)} placeholder="Ej.: Revisamos la propuesta; pidió ajustar el cronograma." />
      </label>
      <label className="mt-3 block">
        <span className="label">Qué quedó pendiente</span>
        <input className="field" value={pendiente} onChange={(e) => setPendiente(e.target.value)} placeholder="Opcional" />
      </label>
      <div className="mt-4 flex justify-end">
        <Button variant="primary" type="submit" icon={MessageSquarePlus} disabled={!resumen.trim()}>
          Registrar contacto
        </Button>
      </div>
    </form>
  )
}

export function FichaCliente() {
  const { id } = useParams()
  const cliente = useApp((s) => s.clientes.find((c) => c.id === id))
  const usuarios = useApp((s) => s.usuarios)
  const hoy = useApp((s) => s.hoy)
  const todasVisitas = useApp((s) => s.visitas)
  const todasTareas = useApp((s) => s.tareas)
  const todosInformes = useApp((s) => s.informes)
  const todosContactos = useApp((s) => s.historialContactos)
  const [activar, setActivar] = useState<Cliente | null>(null)
  const [formAbierto, setFormAbierto] = useState(false)

  if (!cliente) {
    return (
      <Card inner="p-0" className="mx-auto mt-10 max-w-lg">
        <Empty icon={Building2} titulo="No encontramos este cliente" texto="Puede que se haya restaurado la información de ejemplo." accion={<Link to="/comercial" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-medium text-ink ring-1 ring-ink/10 hover:ring-ink/20"><ArrowLeft size={17} /> Volver a gestión comercial</Link>} />
      </Card>
    )
  }

  const nombreDe = (uid: string) => usuarios.find((u) => u.id === uid)?.nombre ?? 'Equipo'
  const asesora = usuarios.find((u) => u.id === cliente.asesoraId)
  const visitas = todasVisitas.filter((v) => v.clienteId === cliente.id).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const tareas = todasTareas.filter((t) => t.clienteId === cliente.id).sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite))
  const informes = todosInformes.filter((i) => i.clienteId === cliente.id).sort((a, b) => b.periodo.localeCompare(a.periodo))
  const contactos = todosContactos.filter((h) => h.clienteId === cliente.id).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const abiertas = tareas.filter((t) => t.estado !== 'realizada')
  const d = diasEntre(cliente.ultimoContacto, hoy)
  const alerta = necesitaAtencion(cliente, hoy)

  return (
    <div>
      <Link to="/comercial" className="rise mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] text-ink-soft transition hover:bg-ink/5 hover:text-ink">
        <ArrowLeft size={15} /> Gestión comercial
      </Link>

      <Card dark className="rise rise-1" inner="relative overflow-hidden p-6 md:p-9">
        <div className="pointer-events-none absolute -top-32 -right-16 h-80 w-80 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tono={cliente.estado === 'activo' ? 'ok' : 'dark'} dot className={cliente.estado === 'activo' ? '!bg-mint/15 !text-mint' : ''}>
                {ETQ.estadoCliente[cliente.estado]}
              </Chip>
              <Chip tono="dark">{ORIGEN[cliente.origen]}</Chip>
              {cliente.pilotoInforme && <Chip tono="hivis">Piloto de informes</Chip>}
            </div>
            <h1 className="mt-4 font-display text-[40px] leading-[0.95] font-semibold text-white md:text-[54px]">{cliente.nombre}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-white/60">
              <span>NIT {cliente.nit}</span>
              <span className="flex items-center gap-1.5"><Building2 size={14} /> {cliente.sector}</span>
              <span className="flex items-center gap-1.5"><MapPin size={14} /> {cliente.ciudad}</span>
              <span className="flex items-center gap-1.5"><Users size={14} /> {cliente.trabajadores} trabajadores</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end lg:flex-col lg:items-end">
            <div className="flex items-center gap-3">
              {asesora ? (
                <>
                  <Avatar nombre={asesora.nombre} size={40} />
                  <div className="leading-tight">
                    <div className="text-[12px] text-white/50">Asesora asignada</div>
                    <div className="text-[14.5px] font-medium text-white">{asesora.nombre}</div>
                  </div>
                </>
              ) : (
                <div className="text-[13px] text-white/50">Sin asesora asignada</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-white/50">Etapa</span>
              <SelectorEstado cliente={cliente} onActivar={setActivar} oscuro />
            </div>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { v: d, e: 'días desde el último contacto', tono: alerta ? 'text-hivis' : 'text-white' },
            { v: visitas.length, e: 'visitas registradas', tono: 'text-white' },
            { v: abiertas.length, e: 'tareas abiertas', tono: abiertas.some((t) => esVencida(t, hoy)) ? 'text-hivis' : 'text-white' },
            { v: informes.length, e: 'informes en la app', tono: 'text-mint' },
          ].map((x) => (
            <div key={x.e} className="rounded-[1.25rem] bg-white/[0.04] p-4 ring-1 ring-white/[0.07]">
              <div className={cn('num text-[40px] leading-none font-semibold', x.tono)}>{x.v}</div>
              <div className="mt-1.5 text-[12.5px] text-white/55">{x.e}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="flex flex-col gap-6">
          <Bloque titulo="Contacto" icon={UserRound} className="rise rise-2">
            <div className="flex items-center gap-3">
              <Avatar nombre={cliente.contacto.nombre} size={44} />
              <div>
                <div className="text-[15px] font-medium text-ink">{cliente.contacto.nombre}</div>
                <div className="text-[13px] text-ink-mute">{cliente.contacto.cargo}</div>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-[14px]">
              <a href={`tel:${cliente.contacto.telefono.replace(/\s/g, '')}`} className="flex items-center gap-3 rounded-xl bg-canvas/60 px-3.5 py-2.5 text-ink transition hover:bg-canvas">
                <Phone size={15} className="text-petrol-3" /> {cliente.contacto.telefono}
              </a>
              <a href={`mailto:${cliente.contacto.correo}`} className="flex items-center gap-3 rounded-xl bg-canvas/60 px-3.5 py-2.5 text-ink transition hover:bg-canvas">
                <Mail size={15} className="text-petrol-3" /> {cliente.contacto.correo}
              </a>
            </div>
          </Bloque>

          <Bloque titulo="Próximo paso" icon={CalendarClock} className="rise rise-3" extra={<Proximamente>Outlook: próximamente</Proximamente>}>
            {cliente.proximoPaso ? (
              <div className="flex items-start gap-4">
                <div className="rounded-2xl bg-petrol px-3.5 py-2.5 text-center text-white">
                  <div className="num text-[30px] leading-none font-semibold text-hivis">{cliente.proximoPaso.fecha.slice(8, 10)}</div>
                  <div className="text-[11.5px] text-white/60">{fmtCorta(cliente.proximoPaso.fecha).split(' ')[1]}</div>
                </div>
                <div>
                  <div className="text-[15px] font-medium text-ink">{cliente.proximoPaso.texto}</div>
                  <div className="mt-0.5 text-[13px] text-ink-mute">{fmtFecha(cliente.proximoPaso.fecha)}</div>
                </div>
              </div>
            ) : (
              <p className="text-[14px] text-ink-mute">Sin próximo paso definido.</p>
            )}
            <Button className="mt-5 w-full justify-center" icon={CalendarPlus} disabled title="Integración con Microsoft 365 prevista">
              Agendar en Outlook
            </Button>
          </Bloque>

          <Bloque titulo="Servicios contratados" icon={Sparkles} className="rise rise-4">
            {cliente.servicios.length ? (
              <ul className="flex flex-wrap gap-2">
                {cliente.servicios.map((s) => (
                  <li key={s} className="rounded-full bg-petrol/[0.06] px-3 py-1.5 text-[13px] text-petrol">
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-ink-mute">Aún no contrata servicios.</p>
            )}
          </Bloque>

          <Bloque titulo="Documentos" icon={FileText} className="rise rise-5">
            {informes.length ? (
              <ul className="flex flex-col gap-2">
                {informes.map((i) => (
                  <li key={i.id}>
                    <Link to={`/informes/${i.id}`} className="group flex items-center gap-3 rounded-2xl bg-canvas/50 px-4 py-3 ring-1 ring-ink/5 transition hover:bg-white hover:ring-ink/10">
                      <FileText size={16} className="text-petrol-3" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-medium text-ink capitalize">Informe de {nombrePeriodo(i.periodo)}</div>
                        <div className="text-[12.5px] text-ink-mute">Versión {i.version}</div>
                      </div>
                      <Chip tono={i.etapa === 'radicado' ? 'ok' : 'info'}>{ETQ.etapa[i.etapa]}</Chip>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-ink-mute">Sin informes. Se generan desde el módulo 4 cuando el cliente está activo.</p>
            )}
          </Bloque>
        </div>

        <div className="flex flex-col gap-6">
          <Bloque
            titulo="Historial de contactos"
            icon={MessageSquarePlus}
            className="rise rise-2"
            extra={
              <Button size="sm" variant={formAbierto ? 'ghost' : 'primary'} onClick={() => setFormAbierto((v) => !v)} trailing={false} icon={formAbierto ? undefined : MessageSquarePlus}>
                {formAbierto ? 'Cerrar' : 'Registrar contacto'}
              </Button>
            }
          >
            {formAbierto && (
              <div className="rise mb-5">
                <FormContacto clienteId={cliente.id} hoy={hoy} />
              </div>
            )}
            {contactos.length ? (
              <ol className="relative flex flex-col gap-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-ink/10">
                {contactos.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute top-1.5 -left-6 h-[15px] w-[15px] rounded-full border-[3px] border-white bg-petrol-3 shadow-[0_0_0_1px_rgba(7,26,69,.1)]" />
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-mute">
                      <span className="font-medium text-ink">{fmtFecha(h.fecha)}</span>
                      <span>·</span>
                      <span>{CANAL[h.canal]}</span>
                      <span>·</span>
                      <span>Atendió {nombreDe(h.usuarioId)}</span>
                    </div>
                    <p className="mt-1 text-[14.5px] leading-relaxed text-ink">{h.resumen}</p>
                    {h.pendiente && (
                      <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-hivis/15 px-3 py-1 text-[12.5px] text-[#7a5600]">
                        <AlarmClock size={13} /> Pendiente: {h.pendiente}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <Empty icon={MessageSquarePlus} titulo="Sin contactos registrados" texto="Registra la primera conversación para que cualquiera pueda retomarla." />
            )}
          </Bloque>

          <div className="grid gap-6 xl:grid-cols-2">
            <Bloque titulo="Tareas y compromisos" icon={ClipboardList} className="rise rise-3" extra={<span className="num text-[20px] font-semibold text-ink-mute">{tareas.length}</span>}>
              {tareas.length ? (
                <ul className="flex flex-col gap-2">
                  {tareas.map((t) => {
                    const venc = esVencida(t, hoy)
                    return (
                      <li key={t.id} className="flex items-start gap-3 rounded-2xl bg-canvas/50 px-3.5 py-3 ring-1 ring-ink/5">
                        <Semaforo estado={t.estado === 'realizada' ? 'verde' : venc ? 'rojo' : diasEntre(hoy, t.fechaLimite) <= 2 ? 'amarillo' : 'verde'} size={9} />
                        <div className="min-w-0 flex-1">
                          <div className={cn('text-[13.5px] leading-snug', t.estado === 'realizada' ? 'text-ink-mute line-through' : 'text-ink')}>{t.titulo}</div>
                          <div className="mt-0.5 text-[12px] text-ink-mute">
                            {nombreDe(t.responsableId)} · vence {fmtCorta(t.fechaLimite)}
                            {t.origen === 'compromiso' && ' · compromiso de visita'}
                            {t.origen === 'activacion' && ' · tarea inicial'}
                          </div>
                        </div>
                        <Chip tono={t.estado === 'realizada' ? 'ok' : venc ? 'bad' : t.estado === 'en_proceso' ? 'info' : 'neutral'}>{venc ? 'Vencida' : ETQ.estadoTarea[t.estado]}</Chip>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-[14px] text-ink-mute">Sin tareas para este cliente.</p>
              )}
            </Bloque>

            <Bloque titulo="Visitas" icon={MapPin} className="rise rise-4" extra={<span className="num text-[20px] font-semibold text-ink-mute">{visitas.length}</span>}>
              {visitas.length ? (
                <ul className="flex flex-col gap-2">
                  {visitas.map((v) => (
                    <li key={v.id}>
                      <Link to={`/bitacora/${v.id}`} className="group flex items-center gap-3 rounded-2xl bg-canvas/50 px-3.5 py-3 ring-1 ring-ink/5 transition hover:bg-white hover:ring-ink/10">
                        <div className="w-10 shrink-0 text-center">
                          <div className="num text-[22px] leading-none font-semibold text-petrol">{v.fecha.slice(8, 10)}</div>
                          <div className="text-[11px] text-ink-mute">{fmtCorta(v.fecha).split(' ')[1]}</div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-medium text-ink">{ETQ.tipoVisita[v.tipo]}</div>
                          <div className="truncate text-[12px] text-ink-mute">
                            {nombreDe(v.usuarioId)} · {v.compromisos.length} compromisos · {v.evidencias.length} fotos
                          </div>
                        </div>
                        {v.estadoSync === 'pendiente' ? <Chip tono="warn" dot>Por subir</Chip> : <ChevronRight size={16} className="text-ink-mute transition-transform group-hover:translate-x-0.5" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-ink-mute">Sin visitas registradas.</p>
              )}
            </Bloque>
          </div>
        </div>
      </div>

      <ModalActivar key={activar?.id ?? 'ninguno'} cliente={activar} onCerrar={() => setActivar(null)} />
    </div>
  )
}
