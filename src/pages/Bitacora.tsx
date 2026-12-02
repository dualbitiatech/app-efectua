import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  FileText,
  Gauge,
  GraduationCap,
  ImagePlus,
  ListChecks,
  Lock,
  MapPin,
  Minus,
  PenLine,
  Plus,
  Printer,
  RefreshCw,
  Repeat,
  ScanSearch,
  Search,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp, useUsuario } from '../store'
import { diaSemana, fmtCorta, fmtFecha, nombrePeriodo, sumarDias } from '../lib/core'
import type { Compromiso, Evidencia, TipoVisita, Visita } from '../types'
import { Avatar, Button, Card, Chip, cn, Empty, ETQ, PageHeader, Segmented, type Icono } from '../components/ui'

/* ───────────────────────── Utilidades ───────────────────────── */

const ICONO_TIPO: Record<TipoVisita, Icono> = {
  auditoria: ShieldCheck,
  inspeccion: ScanSearch,
  capacitacion: GraduationCap,
  seguimiento: Repeat,
}

const DESCRIPCION_TIPO: Record<TipoVisita, string> = {
  auditoria: 'Estándares mínimos del SG-SST',
  inspeccion: 'Condiciones de seguridad en sitio',
  capacitacion: 'Sesión formativa con el personal',
  seguimiento: 'Cierre de compromisos anteriores',
}

const ahora = () => new Date().toTimeString().slice(0, 8)
const uidLocal = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function ubicar(): Promise<{ lat: number; lng: number } | undefined> {
  return new Promise((res) => {
    if (!('geolocation' in navigator)) return res(undefined)
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: Number(p.coords.latitude.toFixed(5)), lng: Number(p.coords.longitude.toFixed(5)) }),
      () => res(undefined),
      { timeout: 6000, maximumAge: 60_000, enableHighAccuracy: true },
    )
  })
}

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
}

/** Redimensiona la foto a 720 px y la sella con fecha, hora y ubicación. */
async function sellarFoto(origen: HTMLImageElement | HTMLCanvasElement, lineas: string[]): Promise<string> {
  const w0 = origen.width
  const h0 = origen.height
  const k = Math.min(1, 720 / w0)
  const w = Math.round(w0 * k)
  const h = Math.round(h0 * k)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.drawImage(origen, 0, 0, w, h)
  const alto = 26 + lineas.length * 20
  const g = ctx.createLinearGradient(0, h - alto - 30, 0, h)
  g.addColorStop(0, 'rgba(7,26,69,0)')
  g.addColorStop(1, 'rgba(7,26,69,0.86)')
  ctx.fillStyle = g
  ctx.fillRect(0, h - alto - 30, w, alto + 30)
  ctx.fillStyle = '#f5a623'
  ctx.fillRect(18, h - alto + 2, 4, alto - 22)
  lineas.forEach((l, i) => {
    ctx.font = i === 0 ? '600 16px "Plus Jakarta Sans Variable", system-ui, sans-serif' : '400 13.5px "Plus Jakarta Sans Variable", system-ui, sans-serif'
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.78)'
    ctx.fillText(l, 32, h - alto + 16 + i * 20)
  })
  return c.toDataURL('image/jpeg', 0.72)
}

/** Imagen de ejemplo para demostraciones desde computador (no es una foto real). */
function lienzoEjemplo(hue: number) {
  const c = document.createElement('canvas')
  c.width = 720
  c.height = 540
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 720, 540)
  g.addColorStop(0, `hsl(${hue} 30% 42%)`)
  g.addColorStop(1, `hsl(${hue + 35} 36% 18%)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 720, 540)
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 380)
  ctx.lineTo(200, 270)
  ctx.lineTo(360, 340)
  ctx.lineTo(520, 220)
  ctx.lineTo(720, 300)
  ctx.stroke()
  ctx.strokeRect(470, 70, 170, 120)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = '500 15px system-ui, sans-serif'
  ctx.fillText('Imagen de ejemplo', 28, 44)
  return c
}

const fmtCoord = (u?: { lat: number; lng: number }) => (u ? `${u.lat.toFixed(4)}, ${u.lng.toFixed(4)}` : 'Ubicación no disponible')

/* ───────────────────────── Lista de visitas ───────────────────────── */

export function Bitacora() {
  const navigate = useNavigate()
  const visitas = useApp((s) => s.visitas)
  const clientes = useApp((s) => s.clientes)
  const usuarios = useApp((s) => s.usuarios)
  const sinSenal = useApp((s) => s.sinSenal)
  const setSinSenal = useApp((s) => s.setSinSenal)
  const sincronizar = useApp((s) => s.sincronizar)
  const periodo = useApp((s) => s.periodo)
  const actividades = useApp((s) => s.actividades)
  const tareas = useApp((s) => s.tareas)
  const historial = useApp((s) => s.historialContactos)
  const [filtro, setFiltro] = useState<'todas' | 'pendiente' | 'sincronizada'>('todas')

  const pendientes = visitas.filter((v) => v.estadoSync === 'pendiente')
  const delMes = visitas.filter((v) => v.fecha.startsWith(periodo))
  const evidencias = delMes.reduce((s, v) => s + v.evidencias.length, 0)
  const compromisos = delMes.reduce((s, v) => s + v.compromisos.length, 0)

  const lista = visitas
    .filter((v) => filtro === 'todas' || v.estadoSync === filtro)
    .slice()
    .sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`))
  const grupos = lista.reduce<Record<string, Visita[]>>((acc, v) => {
    ;(acc[v.fecha] ??= []).push(v)
    return acc
  }, {})

  const tareasComp = tareas.filter((t) => t.origen === 'compromiso')
  const cumplidas = tareasComp.filter((t) => t.estado === 'realizada').length
  const usos: { icon: Icono; titulo: string; texto: string; valor: string; to: string }[] = [
    { icon: FileText, titulo: 'Informe del mes', texto: `Cada inspección o capacitación entra al informe de ${nombrePeriodo(periodo)}.`, valor: String(actividades.filter((a) => a.origen === 'bitacora').length), to: '/informes' },
    { icon: Building2, titulo: 'Ficha del cliente', texto: 'La visita queda en el historial y actualiza el último contacto.', valor: String(historial.filter((h) => h.canal === 'visita').length), to: '/comercial' },
    { icon: ListChecks, titulo: 'Tareas de compromisos', texto: 'Cada compromiso se vuelve tarea con fecha y aviso de vencimiento.', valor: String(tareasComp.length), to: '/gerencial' },
    { icon: Gauge, titulo: 'Cumplimiento de gerencia', texto: 'Cada compromiso cerrado suma al cumplimiento que ve gerencia, sin informe aparte.', valor: `${cumplidas} de ${tareasComp.length}`, to: '/gerencial' },
  ]

  return (
    <div>
      <PageHeader
        modulo={1}
        titulo="Bitácora de campo"
        descripcion="Registra visitas, evidencias y compromisos en sitio, con o sin señal. Al volver la conexión todo se sube solo y alimenta los demás módulos."
        acciones={
          <Button variant="primary" icon={Plus} onClick={() => navigate('/bitacora/nueva')}>
            Registrar visita
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Estado de sincronización */}
        <Card dark className="rise rise-1 lg:col-span-7" inner="relative overflow-hidden p-7 md:p-8">
          <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-mint/10 blur-3xl" />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[13px] text-white/60">
                {sinSenal ? <WifiOff size={16} className="text-hivis" /> : <Wifi size={16} className="text-mint" />}
                {sinSenal ? 'Sin señal: las visitas se guardan en el celular' : 'En línea: las visitas se suben al cerrarlas'}
              </div>
              <div className="mt-5 flex items-end gap-4">
                <span className={cn('num text-[96px] leading-[0.8] font-semibold', pendientes.length ? 'text-hivis' : 'text-white')}>{pendientes.length}</span>
                <span className="pb-1.5 text-[15px] leading-snug text-white/70">
                  {pendientes.length === 1 ? 'registro pendiente' : 'registros pendientes'}
                  <br />
                  por subir
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="dark" size="sm" icon={sinSenal ? Wifi : WifiOff} trailing={false} onClick={() => setSinSenal(!sinSenal)}>
                {sinSenal ? 'Recuperar señal' : 'Simular sin señal'}
              </Button>
              <Button variant="hivis" size="sm" icon={RefreshCw} trailing={false} disabled={sinSenal || !pendientes.length} onClick={sincronizar}>
                Sincronizar ahora
              </Button>
            </div>
          </div>
          <div className="relative mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
            {[
              [delMes.length, 'visitas este mes'],
              [evidencias, 'evidencias fotográficas'],
              [compromisos, 'compromisos acordados'],
            ].map(([n, l]) => (
              <div key={String(l)}>
                <div className="num text-[34px] leading-none font-semibold text-white">{n}</div>
                <div className="mt-1 text-[12.5px] text-white/50">{l}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Un registro, cuatro usos */}
        <Card className="rise rise-2 lg:col-span-5" inner="p-6 md:p-7">
          <h2 className="font-display text-[26px] leading-tight font-semibold text-petrol">Un registro, cuatro usos</h2>
          <p className="mt-1 text-[13.5px] text-ink-soft">Lo que pasa con cada visita al sincronizar. Nadie vuelve a digitarla.</p>
          <ul className="mt-5 flex flex-col gap-1">
            {usos.map((u) => (
              <li key={u.titulo}>
                <Link to={u.to} className="group flex items-start gap-3.5 rounded-2xl p-2.5 transition-colors duration-500 hover:bg-petrol/[0.04]">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-petrol/[0.06] text-petrol-3 transition-colors group-hover:bg-petrol group-hover:text-hivis">
                    <u.icon size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[14px] font-medium text-ink">{u.titulo}</span>
                      <span className="num text-[22px] leading-none font-semibold text-petrol">{u.valor}</span>
                    </span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-mute">{u.texto}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        {/* Línea de tiempo */}
        <Card className="rise rise-3 lg:col-span-8" inner="p-0">
          <div className="flex flex-col gap-3 px-6 pt-6 pb-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
            <h2 className="font-display text-[26px] font-semibold text-petrol">Visitas recientes</h2>
            <Segmented
              valor={filtro}
              onChange={setFiltro}
              opciones={[
                { valor: 'todas', etiqueta: 'Todas', n: visitas.length },
                { valor: 'pendiente', etiqueta: 'Por subir', n: pendientes.length },
                { valor: 'sincronizada', etiqueta: 'Sincronizadas', n: visitas.length - pendientes.length },
              ]}
            />
          </div>
          {lista.length === 0 ? (
            <Empty icon={CheckCircle2} titulo="Nada por subir" texto="Todas las visitas ya están sincronizadas con la oficina." />
          ) : (
            <div className="px-3 pb-4 md:px-4">
              {Object.entries(grupos).map(([fecha, vs]) => (
                <section key={fecha} className="mb-2">
                  <div className="sticky top-20 z-[1] px-3 py-2 text-[12.5px] font-medium text-ink-mute capitalize">
                    {diaSemana(fecha)} {fmtFecha(fecha)}
                  </div>
                  <ul>
                    {vs.map((v) => {
                      const cli = clientes.find((c) => c.id === v.clienteId)
                      const u = usuarios.find((x) => x.id === v.usuarioId)
                      const Ic = ICONO_TIPO[v.tipo]
                      const pend = v.estadoSync === 'pendiente'
                      return (
                        <li key={v.id}>
                          <Link
                            to={`/bitacora/${v.id}`}
                            className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-[1.25rem] px-3 py-3.5 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-canvas/70"
                          >
                            <div className="relative">
                              <span className={cn('grid h-12 w-12 place-items-center rounded-2xl', pend ? 'bg-hivis/15 text-[#8a6100]' : 'bg-petrol/[0.06] text-petrol-3')}>
                                <Ic size={21} />
                              </span>
                              {pend && <span className="pulse-dot absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-hivis ring-2 ring-white" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="truncate text-[15px] font-medium text-ink">{cli?.nombre ?? 'Cliente'}</span>
                                <Chip tono="neutral">{ETQ.tipoVisita[v.tipo]}</Chip>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-mute">
                                <span className="inline-flex items-center gap-1.5">
                                  {u && <Avatar nombre={u.nombre} size={18} />}
                                  {u?.nombre}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock size={13} /> {v.hora}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Camera size={13} /> {v.evidencias.length}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <ListChecks size={13} /> {v.compromisos.length} {v.compromisos.length === 1 ? 'compromiso' : 'compromisos'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {pend ? (
                                <Chip tono="warn" dot>
                                  Por subir
                                </Chip>
                              ) : (
                                <Chip tono="ok" dot className="hidden sm:inline-flex">
                                  Sincronizada
                                </Chip>
                              )}
                              <ChevronRight size={18} className="text-ink-mute transition-transform duration-500 group-hover:translate-x-0.5" />
                            </div>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Card>

        {/* Lateral */}
        <div className="rise rise-4 flex flex-col gap-5 lg:col-span-4">
          <Card inner="p-6">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-petrol text-hivis">
              <Lock size={19} />
            </div>
            <h3 className="font-display text-[22px] leading-tight font-semibold text-petrol">La ubicación no rastrea a nadie</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
              La app solo guarda la ubicación en el instante en que se toma una evidencia, y la imprime en el sello de la foto. Nunca registra el recorrido de las asesoras.
            </p>
          </Card>
          <Card inner="p-6">
            <h3 className="font-display text-[22px] leading-tight font-semibold text-petrol">Formatos de visita</h3>
            <p className="mt-1 text-[13px] text-ink-soft">Coordinación los ajusta sin programador.</p>
            <FormatosMini />
          </Card>
        </div>
      </div>
    </div>
  )
}

function FormatosMini() {
  const formatos = useApp((s) => s.formatos)
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {formatos.map((f) => {
        const Ic = ICONO_TIPO[f.tipo]
        return (
          <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-canvas/60 px-3 py-2.5">
            <Ic size={17} className="text-petrol-3" />
            <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{f.nombre}</span>
            <span className="num text-[15px] text-ink-mute">{f.items.length} puntos</span>
          </li>
        )
      })}
      <li>
        <Link to="/formatos" className="mt-1 inline-flex items-center gap-1 px-1 text-[13px] font-medium text-petrol-3 hover:text-petrol">
          Editar formatos <ChevronRight size={14} />
        </Link>
      </li>
    </ul>
  )
}

/* ───────────────────────── Asistente de nueva visita ───────────────────────── */

const PASOS = ['Cliente', 'Tipo y checklist', 'Evidencias', 'Hallazgos y compromisos', 'Firma', 'Cierre']

type Respuesta = Visita['respuestas'][number]

export function NuevaVisita() {
  const navigate = useNavigate()
  const u = useUsuario()
  const hoy = useApp((s) => s.hoy)
  const sinSenal = useApp((s) => s.sinSenal)
  const clientes = useApp((s) => s.clientes)
  const formatos = useApp((s) => s.formatos)
  const registrarVisita = useApp((s) => s.registrarVisita)

  const [paso, setPaso] = useState(0)
  const [clienteId, setClienteId] = useState<string>()
  const [tipo, setTipo] = useState<TipoVisita>()
  const [respuestas, setRespuestas] = useState<Record<string, Respuesta>>({})
  const [evidencias, setEvidencias] = useState<Evidencia[]>([])
  const [compromisos, setCompromisos] = useState<Compromiso[]>([])
  const [hallazgos, setHallazgos] = useState('')
  const [firma, setFirma] = useState<string>()
  const [firmante, setFirmante] = useState('')

  const cliente = clientes.find((c) => c.id === clienteId)
  const formato = formatos.find((f) => f.tipo === tipo)
  const puede = paso === 0 ? !!clienteId : paso === 1 ? !!tipo : true

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [paso])

  const elegirCliente = (id: string) => {
    setClienteId(id)
    setFirmante(clientes.find((c) => c.id === id)?.contacto.nombre ?? '')
  }

  const cerrar = () => {
    if (!clienteId || !tipo) return
    const visita: Visita = {
      id: uidLocal('v'),
      clienteId,
      usuarioId: u.id,
      tipo,
      fecha: hoy,
      hora: ahora().slice(0, 5),
      respuestas: Object.values(respuestas),
      evidencias,
      compromisos,
      hallazgos: hallazgos.trim() || resumenAutomatico(),
      firma,
      firmante: firma ? firmante : undefined,
      estadoSync: 'pendiente',
    }
    registrarVisita(visita)
    navigate('/bitacora')
  }

  const resumenAutomatico = () => {
    const nc = Object.values(respuestas).filter((r) => r.estado === 'no_cumple')
    if (!nc.length) return `Visita de ${ETQ.tipoVisita[tipo ?? 'seguimiento'].toLowerCase()} sin no conformidades.`
    return `${nc.length} ${nc.length === 1 ? 'no conformidad' : 'no conformidades'}: ${nc.map((r) => r.nota || formato?.items.find((i) => i.id === r.itemId)?.texto).join('; ')}.`
  }

  return (
    <div className="mx-auto max-w-[1120px]">
      <div className="rise mb-6 flex items-center justify-between gap-4">
        <Link to="/bitacora" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13.5px] text-ink-soft hover:bg-ink/5 hover:text-ink">
          <ArrowLeft size={16} /> Bitácora
        </Link>
        <Chip tono={sinSenal ? 'warn' : 'ok'} dot>
          {sinSenal ? 'Sin señal: se guardará en el celular' : 'En línea'}
        </Chip>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* Pasos */}
        <aside className="rise rise-1">
          <div className="lg:sticky lg:top-24">
            <h1 className="font-display text-[40px] leading-[0.95] font-semibold text-petrol md:text-[46px]">Nueva visita</h1>
            <p className="mt-2 text-[13.5px] text-ink-soft">
              {u.nombre} · {fmtFecha(hoy)}
            </p>
            {/* Móvil: barra de progreso */}
            <div className="mt-5 lg:hidden">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-ink">
                  Paso {paso + 1} de {PASOS.length}: {PASOS[paso]}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-6 gap-1.5">
                {PASOS.map((p, i) => (
                  <span key={p} className={cn('h-1.5 rounded-full transition-colors duration-500', i <= paso ? 'bg-petrol' : 'bg-ink/10')} />
                ))}
              </div>
            </div>
            {/* Escritorio: lista de pasos */}
            <ol className="mt-8 hidden flex-col gap-1 lg:flex">
              {PASOS.map((p, i) => {
                const hecho = i < paso
                const actual = i === paso
                return (
                  <li key={p}>
                    <button
                      onClick={() => i < paso && setPaso(i)}
                      disabled={i > paso}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[14px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        actual ? 'bg-white text-petrol shadow-[0_0_0_1px_rgba(7,26,69,.06),0_12px_28px_-18px_rgba(7,26,69,.4)]' : hecho ? 'text-ink hover:bg-white/60' : 'text-ink-mute',
                      )}
                    >
                      <span
                        className={cn(
                          'num grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px] font-semibold transition-colors duration-500',
                          actual ? 'bg-petrol text-hivis' : hecho ? 'bg-ok text-white' : 'bg-ink/[0.07] text-ink-mute',
                        )}
                      >
                        {hecho ? <Check size={14} /> : i + 1}
                      </span>
                      {p}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        </aside>

        {/* Contenido */}
        <div className="min-w-0">
          <Card key={paso} className="rise" inner="p-5 sm:p-7 md:p-8">
            {paso === 0 && <PasoCliente clienteId={clienteId} onElegir={elegirCliente} />}
            {paso === 1 && (
              <PasoChecklist
                tipo={tipo}
                onTipo={(t) => {
                  setTipo(t)
                  setRespuestas({})
                  setEvidencias([])
                }}
                respuestas={respuestas}
                onRespuesta={(r) => setRespuestas((x) => ({ ...x, [r.itemId]: r }))}
              />
            )}
            {paso === 2 && formato && (
              <PasoEvidencias
                items={formato.items}
                respuestas={respuestas}
                evidencias={evidencias}
                clienteNombre={cliente?.nombre ?? ''}
                hoy={hoy}
                onAgregar={(e) => setEvidencias((x) => [...x, e])}
                onQuitar={(id) => setEvidencias((x) => x.filter((e) => e.id !== id))}
              />
            )}
            {paso === 3 && formato && (
              <PasoCompromisos
                items={formato.items}
                respuestas={respuestas}
                hallazgos={hallazgos}
                onHallazgos={setHallazgos}
                compromisos={compromisos}
                hoy={hoy}
                responsableSugerido={cliente?.contacto.cargo ?? ''}
                onAgregar={(k) => setCompromisos((x) => [...x, k])}
                onQuitar={(id) => setCompromisos((x) => x.filter((k) => k.id !== id))}
              />
            )}
            {paso === 4 && <PasoFirma firma={firma} onFirma={setFirma} firmante={firmante} onFirmante={setFirmante} />}
            {paso === 5 && cliente && tipo && (
              <PasoCierre
                clienteNombre={cliente.nombre}
                tipo={tipo}
                respuestas={Object.values(respuestas)}
                totalItems={formato?.items.length ?? 0}
                evidencias={evidencias}
                compromisos={compromisos}
                firmado={!!firma}
                sinSenal={sinSenal}
              />
            )}
          </Card>

          {/* Barra de acciones */}
          <div className="sticky bottom-3 z-20 mt-5">
            <div className="flex items-center justify-between gap-3 rounded-full bg-white/80 p-1.5 shadow-[0_0_0_1px_rgba(7,26,69,.06),0_20px_40px_-22px_rgba(7,26,69,.45)] backdrop-blur-xl">
              <Button variant="ghost" icon={ChevronLeft} onClick={() => (paso === 0 ? navigate('/bitacora') : setPaso(paso - 1))}>
                {paso === 0 ? 'Cancelar' : 'Atrás'}
              </Button>
              {paso < PASOS.length - 1 ? (
                <Button variant="primary" trailing={ChevronRight} disabled={!puede} onClick={() => setPaso(paso + 1)} className="h-12 px-6 text-[15px]">
                  {paso === 4 && !firma ? 'Continuar sin firma' : 'Continuar'}
                </Button>
              ) : (
                <Button variant="hivis" trailing={Check} onClick={cerrar} className="h-12 px-6 text-[15px]">
                  Cerrar visita
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TituloPaso({ n, titulo, texto }: { n: number; titulo: string; texto?: string }) {
  return (
    <div className="mb-6">
      <div className="text-[12.5px] font-medium text-petrol-3">Paso {n} de 6</div>
      <h2 className="mt-1 font-display text-[32px] leading-tight font-semibold text-petrol">{titulo}</h2>
      {texto && <p className="mt-1 max-w-xl text-[14px] text-ink-soft">{texto}</p>}
    </div>
  )
}

/* Paso 1 */
function PasoCliente({ clienteId, onElegir }: { clienteId?: string; onElegir: (id: string) => void }) {
  const clientes = useApp((s) => s.clientes)
  const historial = useApp((s) => s.historialContactos)
  const tareas = useApp((s) => s.tareas)
  const visitas = useApp((s) => s.visitas)
  const usuarios = useApp((s) => s.usuarios)
  const hoy = useApp((s) => s.hoy)
  const cambiarEstadoTarea = useApp((s) => s.cambiarEstadoTarea)
  const [q, setQ] = useState('')

  const activos = clientes.filter((c) => c.estado === 'activo')
  const filtrados = activos.filter((c) => `${c.nombre} ${c.ciudad} ${c.sector}`.toLowerCase().includes(q.toLowerCase()))
  const cli = clientes.find((c) => c.id === clienteId)
  const pendientes = tareas.filter((t) => t.clienteId === clienteId && t.origen === 'compromiso')
  const ultima = visitas.filter((v) => v.clienteId === clienteId).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
  const recientes = historial.filter((h) => h.clienteId === clienteId).slice(0, 3)

  return (
    <div>
      <TituloPaso n={1} titulo="¿A qué cliente visitas?" texto="El cliente ya trae sus datos, su historial y los formatos de su servicio." />
      <label className="relative block">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-mute" />
        <input aria-label="Buscar cliente" className="field h-14 pl-11 text-[16px]" placeholder="Busca por nombre, ciudad o sector" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {filtrados.map((c) => {
          const sel = c.id === clienteId
          const ase = usuarios.find((x) => x.id === c.asesoraId)
          return (
            <li key={c.id}>
              <button
                onClick={() => onElegir(c.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[1.25rem] p-4 text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.99]',
                  sel ? 'bg-petrol text-white shadow-[0_18px_36px_-20px_rgba(7,26,69,.8)]' : 'bg-canvas/60 hover:bg-canvas',
                )}
              >
                <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', sel ? 'bg-hivis text-petrol' : 'bg-white text-petrol-3')}>
                  <Building2 size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium">{c.nombre}</span>
                  <span className={cn('block truncate text-[12.5px]', sel ? 'text-white/60' : 'text-ink-mute')}>
                    {c.ciudad} · {c.trabajadores} trabajadores{ase ? ` · ${ase.nombre}` : ''}
                  </span>
                </span>
                {sel && <CheckCircle2 size={20} className="shrink-0 text-hivis" />}
              </button>
            </li>
          )
        })}
      </ul>
      {!filtrados.length && <p className="mt-6 text-center text-[14px] text-ink-mute">No hay clientes activos con ese nombre.</p>}

      {cli && (
        <div className="rise mt-7 grid grid-cols-1 gap-4 md:grid-cols-5">
          <div className="rounded-[1.25rem] bg-canvas/60 p-5 md:col-span-2">
            <div className="text-[12.5px] text-ink-mute">Contacto en sitio</div>
            <div className="mt-1 text-[15px] font-medium text-ink">{cli.contacto.nombre}</div>
            <div className="text-[13px] text-ink-soft">{cli.contacto.cargo}</div>
            <div className="mt-4 text-[12.5px] text-ink-mute">Servicios</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {cli.servicios.map((s) => (
                <Chip key={s} tono="info">
                  {s}
                </Chip>
              ))}
            </div>
            {ultima && (
              <>
                <div className="mt-4 text-[12.5px] text-ink-mute">Última visita</div>
                <div className="text-[13.5px] text-ink">
                  {ETQ.tipoVisita[ultima.tipo]} · {fmtCorta(ultima.fecha)}
                </div>
              </>
            )}
          </div>
          <div className="md:col-span-3">
            <div className="rounded-[1.25rem] bg-hivis/[0.12] p-5">
              <div className="flex items-center gap-2">
                <Repeat size={17} className="text-[#8a6100]" />
                <span className="text-[14.5px] font-medium text-ink">Retomar donde se quedó</span>
              </div>
              {pendientes.length === 0 ? (
                <p className="mt-2 text-[13px] text-ink-soft">Sin compromisos de visitas anteriores.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {pendientes.map((t) => {
                    const hecho = t.estado === 'realizada'
                    const vencido = !hecho && t.fechaLimite < hoy
                    return (
                      <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-white/80 px-3 py-2.5">
                        <button
                          onClick={() => cambiarEstadoTarea(t.id, hecho ? 'pendiente' : 'realizada')}
                          className={cn(
                            'grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all duration-500',
                            hecho ? 'bg-ok text-white' : 'ring-1 ring-ink/20 hover:ring-ok',
                          )}
                          aria-label={hecho ? 'Marcar como pendiente' : 'Marcar como realizado'}
                        >
                          {hecho && <Check size={14} />}
                        </button>
                        <span className={cn('min-w-0 flex-1 text-[13.5px]', hecho ? 'text-ink-mute line-through' : 'text-ink')}>{t.titulo}</span>
                        <Chip tono={hecho ? 'ok' : vencido ? 'bad' : 'neutral'}>{hecho ? 'Cumplido' : `${vencido ? 'Venció' : 'Vence'} ${fmtCorta(t.fechaLimite)}`}</Chip>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            {recientes.length > 0 && (
              <ul className="mt-4 flex flex-col gap-3 px-1">
                {recientes.map((h) => (
                  <li key={h.id} className="flex gap-3 text-[13px]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-petrol-3" />
                    <span className="text-ink-soft">
                      <span className="text-ink-mute">{fmtCorta(h.fecha)} · </span>
                      {h.resumen}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* Paso 2 */
function PasoChecklist({
  tipo,
  onTipo,
  respuestas,
  onRespuesta,
}: {
  tipo?: TipoVisita
  onTipo: (t: TipoVisita) => void
  respuestas: Record<string, Respuesta>
  onRespuesta: (r: Respuesta) => void
}) {
  const formatos = useApp((s) => s.formatos)
  const formato = formatos.find((f) => f.tipo === tipo)
  const respondidos = formato ? formato.items.filter((i) => respuestas[i.id]).length : 0
  const tipos: TipoVisita[] = ['inspeccion', 'auditoria', 'capacitacion', 'seguimiento']

  return (
    <div>
      <TituloPaso n={2} titulo="Tipo de visita y checklist" texto="Cada tipo trae su checklist predeterminado, definido por Coordinación." />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {tipos.map((t) => {
          const Ic = ICONO_TIPO[t]
          const sel = t === tipo
          return (
            <button
              key={t}
              onClick={() => onTipo(t)}
              className={cn(
                'flex flex-col items-start gap-3 rounded-[1.25rem] p-4 text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                sel ? 'bg-petrol text-white shadow-[0_18px_36px_-20px_rgba(7,26,69,.8)]' : 'bg-canvas/60 hover:bg-canvas',
              )}
            >
              <span className={cn('grid h-11 w-11 place-items-center rounded-xl', sel ? 'bg-hivis text-petrol' : 'bg-white text-petrol-3')}>
                <Ic size={20} />
              </span>
              <span>
                <span className="block text-[15px] font-medium">{ETQ.tipoVisita[t]}</span>
                <span className={cn('mt-0.5 block text-[12px] leading-snug', sel ? 'text-white/60' : 'text-ink-mute')}>{DESCRIPCION_TIPO[t]}</span>
              </span>
            </button>
          )
        })}
      </div>

      {formato && (
        <div className="rise mt-8">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-[22px] font-semibold text-petrol">{formato.nombre}</h3>
              <p className="text-[12.5px] text-ink-mute">Versión del {fmtFecha(formato.actualizado)}</p>
            </div>
            <span className="num text-[22px] text-ink-soft">
              {respondidos}/{formato.items.length}
            </span>
          </div>
          <ol className="flex flex-col gap-2.5">
            {formato.items.map((item, idx) => {
              const r = respuestas[item.id]
              return (
                <li key={item.id} className={cn('rounded-[1.25rem] p-4 transition-colors duration-500', r?.estado === 'no_cumple' ? 'bg-bad/[0.06]' : 'bg-canvas/60')}>
                  <div className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 gap-3">
                      <span className="num mt-0.5 text-[16px] text-ink-mute">{idx + 1}</span>
                      <span className="text-[14.5px] leading-snug text-ink">{item.texto}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 md:w-[312px]">
                      {(
                        [
                          ['cumple', 'Cumple', Check, 'bg-ok text-white'],
                          ['no_cumple', 'No cumple', X, 'bg-bad text-white'],
                          ['na', 'No aplica', Minus, 'bg-ink-soft text-white'],
                        ] as const
                      ).map(([v, l, Ic, activo]) => (
                        <button
                          key={v}
                          onClick={() => onRespuesta({ itemId: item.id, estado: v, nota: r?.nota })}
                          className={cn(
                            'flex h-11 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
                            r?.estado === v ? activo : 'bg-white text-ink-soft ring-1 ring-ink/10 hover:ring-ink/20',
                          )}
                          aria-pressed={r?.estado === v}
                        >
                          <Ic size={15} />
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                  {r && r.estado !== 'na' && (
                    <input
                      className="field mt-3 bg-white"
                      placeholder={r.estado === 'no_cumple' ? 'Describe la no conformidad' : 'Nota opcional'}
                      value={r.nota ?? ''}
                      onChange={(e) => onRespuesta({ ...r, nota: e.target.value })}
                    />
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}

/* Paso 3 */
function PasoEvidencias({
  items,
  respuestas,
  evidencias,
  clienteNombre,
  hoy,
  onAgregar,
  onQuitar,
}: {
  items: { id: string; texto: string }[]
  respuestas: Record<string, Respuesta>
  evidencias: Evidencia[]
  clienteNombre: string
  hoy: string
  onAgregar: (e: Evidencia) => void
  onQuitar: (id: string) => void
}) {
  const sugerido = items.find((i) => respuestas[i.id]?.estado === 'no_cumple')?.id ?? items[0]?.id
  const [itemId, setItemId] = useState(sugerido)
  const [procesando, setProcesando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const capturar = async (fuente: () => Promise<HTMLImageElement | HTMLCanvasElement>, ejemplo = false) => {
    setProcesando(true)
    try {
      // La imagen de ejemplo usa una ubicación ficticia: no pide permiso de ubicación al navegador.
      const [img, ubicacion] = await Promise.all([fuente(), ejemplo ? Promise.resolve({ lat: 3.4372, lng: -76.5225 }) : ubicar()])
      const hora = ahora()
      const item = items.find((i) => i.id === itemId)
      const dataUrl = await sellarFoto(img, [
        `${fmtFecha(hoy)} · ${hora.slice(0, 5)}`,
        `${fmtCoord(ubicacion)} · ${clienteNombre}`,
        item ? `Evidencia de: ${item.texto.slice(0, 60)}${item.texto.length > 60 ? '…' : ''}` : 'Evidencia general',
      ])
      onAgregar({ id: uidLocal('e'), itemId, dataUrl, tomadaEn: `${hoy}T${hora}`, ubicacion })
    } finally {
      setProcesando(false)
    }
  }

  const desdeArchivo = (f: File) =>
    capturar(async () => {
      const url = URL.createObjectURL(f)
      try {
        return await cargarImagen(url)
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
    })

  return (
    <div>
      <TituloPaso n={3} titulo="Evidencias fotográficas" texto="Cada foto queda sellada con fecha, hora y ubicación, y asociada al punto del checklist que evidencia." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <div className="md:col-span-2">
          <label className="label" htmlFor="punto">
            Punto que evidencia
          </label>
          <select id="punto" className="field" value={itemId} onChange={(e) => setItemId(e.target.value)}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {respuestas[i.id]?.estado === 'no_cumple' ? '● ' : ''}
                {i.texto}
              </option>
            ))}
          </select>
          <input
            ref={input}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void desdeArchivo(f)
              e.target.value = ''
            }}
          />
          <button
            onClick={() => input.current?.click()}
            disabled={procesando}
            className="group mt-4 flex w-full flex-col items-center justify-center gap-3 rounded-[1.5rem] bg-petrol px-6 py-9 text-white shadow-[0_20px_44px_-22px_rgba(7,26,69,.9)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-60"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-hivis text-petrol transition-transform duration-500 group-hover:scale-105">
              <Camera size={28} />
            </span>
            <span className="text-[16px] font-medium">{procesando ? 'Sellando la foto…' : 'Tomar foto'}</span>
            <span className="text-[12.5px] text-white/55">Usa la cámara del celular</span>
          </button>
          <button
            onClick={() => void capturar(async () => lienzoEjemplo(160 + evidencias.length * 47), true)}
            disabled={procesando}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[13px] text-ink-soft transition hover:bg-ink/5 hover:text-ink"
          >
            <ImagePlus size={15} /> Usar una imagen de ejemplo
          </button>
          <p className="mt-4 flex gap-2 rounded-2xl bg-canvas/60 p-3.5 text-[12.5px] leading-snug text-ink-soft">
            <MapPin size={15} className="mt-0.5 shrink-0 text-petrol-3" />
            La ubicación se pide solo al tomar la foto. No se guarda ningún recorrido.
          </p>
        </div>

        <div className="md:col-span-3">
          {evidencias.length === 0 ? (
            <div className="grid h-full min-h-[260px] place-items-center rounded-[1.5rem] border border-dashed border-ink/15 bg-canvas/40">
              <Empty icon={Camera} titulo="Sin evidencias todavía" texto="Las fotos que tomes aparecen aquí, ya selladas." />
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3">
              {evidencias.map((e) => (
                <li key={e.id} className="rise group relative overflow-hidden rounded-[1.25rem] bg-ink/5">
                  <img src={e.dataUrl} alt="Evidencia sellada" className="aspect-[4/3] w-full object-cover" />
                  <button
                    onClick={() => onQuitar(e.id)}
                    className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-bad opacity-100 shadow transition md:opacity-0 md:group-hover:opacity-100"
                    aria-label="Quitar evidencia"
                  >
                    <Trash2 size={15} />
                  </button>
                  <div className="px-3 py-2 text-[12px] leading-snug text-ink-soft">{items.find((i) => i.id === e.itemId)?.texto ?? 'Evidencia general'}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

/* Paso 4 */
function PasoCompromisos({
  items,
  respuestas,
  hallazgos,
  onHallazgos,
  compromisos,
  hoy,
  responsableSugerido,
  onAgregar,
  onQuitar,
}: {
  items: { id: string; texto: string }[]
  respuestas: Record<string, Respuesta>
  hallazgos: string
  onHallazgos: (v: string) => void
  compromisos: Compromiso[]
  hoy: string
  responsableSugerido: string
  onAgregar: (k: Compromiso) => void
  onQuitar: (id: string) => void
}) {
  const [texto, setTexto] = useState('')
  const [responsable, setResponsable] = useState(responsableSugerido)
  const [fecha, setFecha] = useState(sumarDias(hoy, 7))
  const noCumple = items.filter((i) => respuestas[i.id]?.estado === 'no_cumple')
  const sugerencias = noCumple.filter((i) => !compromisos.some((k) => k.texto.includes(respuestas[i.id]?.nota || i.texto)))

  const agregar = (t = texto) => {
    if (!t.trim()) return
    onAgregar({ id: uidLocal('k'), texto: t.trim(), responsable: responsable.trim() || 'Por definir', fecha })
    setTexto('')
  }

  return (
    <div>
      <TituloPaso n={4} titulo="Hallazgos y compromisos" texto="Cada compromiso se vuelve una tarea con fecha, y avisa cuando se acerca el vencimiento." />
      <label className="label" htmlFor="hallazgos">
        Hallazgos de la visita
      </label>
      <textarea
        id="hallazgos"
        rows={3}
        className="field resize-none leading-relaxed"
        placeholder={noCumple.length ? `Se encontraron ${noCumple.length} no conformidades…` : 'Describe lo observado en la visita'}
        value={hallazgos}
        onChange={(e) => onHallazgos(e.target.value)}
      />

      {sugerencias.length > 0 && (
        <div className="mt-6">
          <div className="text-[12.5px] font-medium text-ink-mute">Crear compromiso desde una no conformidad</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {sugerencias.map((i) => {
              const base = respuestas[i.id]?.nota || i.texto
              return (
                <button
                  key={i.id}
                  onClick={() => agregar(`Corregir: ${base}`)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-bad/[0.07] px-3.5 py-2 text-[13px] text-bad transition hover:bg-bad/[0.12]"
                >
                  <Plus size={14} /> {base}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-6 rounded-[1.5rem] bg-canvas/60 p-4 md:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_200px_170px]">
          <div>
            <label className="label" htmlFor="ktexto">
              Compromiso
            </label>
            <input id="ktexto" className="field bg-white" placeholder="Qué se va a hacer" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()} />
          </div>
          <div>
            <label className="label" htmlFor="kresp">
              Responsable
            </label>
            <input id="kresp" className="field bg-white" value={responsable} onChange={(e) => setResponsable(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="kfecha">
              Fecha límite
            </label>
            <input id="kfecha" type="date" className="field bg-white" value={fecha} min={hoy} onChange={(e) => setFecha(e.target.value)} />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="secondary" size="sm" icon={Plus} trailing={false} disabled={!texto.trim()} onClick={() => agregar()}>
            Agregar compromiso
          </Button>
        </div>
      </div>

      {compromisos.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {compromisos.map((k) => (
            <li key={k.id} className="rise flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-ink/[0.06]">
              <ListChecks size={18} className="shrink-0 text-petrol-3" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-ink">{k.texto}</span>
                <span className="block text-[12.5px] text-ink-mute">
                  {k.responsable} · vence {fmtCorta(k.fecha)}
                </span>
              </span>
              <button onClick={() => onQuitar(k.id)} className="grid h-8 w-8 place-items-center rounded-full text-ink-mute hover:bg-bad/10 hover:text-bad" aria-label="Quitar compromiso">
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* Paso 5 */
function PasoFirma({ firma, onFirma, firmante, onFirmante }: { firma?: string; onFirma: (v?: string) => void; firmante: string; onFirmante: (v: string) => void }) {
  return (
    <div>
      <TituloPaso n={5} titulo="Firma del cliente" texto="Opcional. Pide al cliente que firme en la pantalla para dar fe de la visita." />
      <PadFirma valor={firma} onCambio={onFirma} />
      <div className="mt-4 max-w-md">
        <label className="label" htmlFor="firmante">
          Nombre de quien firma
        </label>
        <input id="firmante" className="field" value={firmante} onChange={(e) => onFirmante(e.target.value)} />
      </div>
    </div>
  )
}

function PadFirma({ valor, onCambio }: { valor?: string; onCambio: (v?: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dibujando = useRef(false)
  const [vacio, setVacio] = useState(!valor)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const r = c.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    c.width = r.width * dpr
    c.height = r.height * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#071a45'
    if (valor) void cargarImagen(valor).then((img) => ctx.drawImage(img, 0, 0, r.width, r.height))
    // Solo al montar: la firma previa se repinta una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }

  const limpiar = () => {
    const c = ref.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    setVacio(true)
    onCambio(undefined)
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-ink/10">
        <canvas
          ref={ref}
          className="block h-[240px] w-full cursor-crosshair touch-none md:h-[280px]"
          aria-label="Área para firmar"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            dibujando.current = true
            const ctx = e.currentTarget.getContext('2d')!
            const [x, y] = punto(e)
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x + 0.1, y + 0.1)
            ctx.stroke()
            setVacio(false)
          }}
          onPointerMove={(e) => {
            if (!dibujando.current) return
            const ctx = e.currentTarget.getContext('2d')!
            const [x, y] = punto(e)
            ctx.lineTo(x, y)
            ctx.stroke()
          }}
          onPointerUp={(e) => {
            dibujando.current = false
            onCambio(e.currentTarget.toDataURL('image/png'))
          }}
          onPointerCancel={() => (dibujando.current = false)}
        />
        <div className="pointer-events-none absolute right-8 bottom-12 left-8 border-b border-dashed border-ink/20" />
        {vacio && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="inline-flex items-center gap-2 text-[14px] text-ink-mute">
              <PenLine size={17} /> Firma aquí con el dedo
            </span>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-end">
        <Button variant="ghost" size="sm" icon={Eraser} trailing={false} onClick={limpiar} disabled={vacio}>
          Limpiar firma
        </Button>
      </div>
    </div>
  )
}

/* Paso 6 */
function PasoCierre({
  clienteNombre,
  tipo,
  respuestas,
  totalItems,
  evidencias,
  compromisos,
  firmado,
  sinSenal,
}: {
  clienteNombre: string
  tipo: TipoVisita
  respuestas: Respuesta[]
  totalItems: number
  evidencias: Evidencia[]
  compromisos: Compromiso[]
  firmado: boolean
  sinSenal: boolean
}) {
  const nc = respuestas.filter((r) => r.estado === 'no_cumple').length
  const cumple = respuestas.filter((r) => r.estado === 'cumple').length
  const filas: [string, ReactNode][] = [
    ['Cliente', clienteNombre],
    ['Tipo de visita', ETQ.tipoVisita[tipo]],
    ['Checklist', `${respuestas.length} de ${totalItems} puntos · ${cumple} cumplen · ${nc} no cumplen`],
    ['Evidencias', `${evidencias.length} ${evidencias.length === 1 ? 'foto sellada' : 'fotos selladas'}`],
    ['Compromisos', `${compromisos.length} ${compromisos.length === 1 ? 'compromiso' : 'compromisos'}`],
    ['Firma del cliente', firmado ? 'Firmada en pantalla' : 'Sin firma'],
  ]
  return (
    <div>
      <TituloPaso n={6} titulo="Revisa y cierra la visita" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-5">
        <dl className="divide-y divide-ink/[0.06] rounded-[1.25rem] bg-canvas/60 px-5 md:col-span-3">
          {filas.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-[13px] text-ink-mute">{k}</dt>
              <dd className="text-right text-[14px] font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <div className={cn('rounded-[1.25rem] p-5 md:col-span-2', sinSenal ? 'bg-hivis/[0.14]' : 'bg-petrol text-white')}>
          {sinSenal ? <WifiOff size={22} className="text-[#8a6100]" /> : <RefreshCw size={22} className="text-hivis" />}
          <div className={cn('mt-3 font-display text-[22px] leading-tight font-semibold', sinSenal ? 'text-petrol' : 'text-white')}>
            {sinSenal ? 'Se guarda en el celular' : 'Se sube al cerrar'}
          </div>
          <p className={cn('mt-2 text-[13px] leading-relaxed', sinSenal ? 'text-ink-soft' : 'text-white/65')}>
            {sinSenal
              ? 'No hay señal. La visita queda pendiente y se sincroniza sola cuando vuelva la conexión.'
              : `Al sincronizar, ${compromisos.length} ${compromisos.length === 1 ? 'compromiso pasa' : 'compromisos pasan'} a tareas, la visita entra a la ficha del cliente y alimenta el informe del mes.`}
          </p>
        </div>
      </div>
      {evidencias.length > 0 && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {evidencias.map((e) => (
            <img key={e.id} src={e.dataUrl} alt="Evidencia" className="h-24 w-32 shrink-0 rounded-2xl object-cover" />
          ))}
        </div>
      )}
    </div>
  )
}

/* ───────────────────────── Detalle: informe para el cliente ───────────────────────── */

export function DetalleVisita() {
  const { id } = useParams()
  const visita = useApp((s) => s.visitas.find((v) => v.id === id))
  const clientes = useApp((s) => s.clientes)
  const usuarios = useApp((s) => s.usuarios)
  const formatos = useApp((s) => s.formatos)
  const tareas = useApp((s) => s.tareas)
  const actividades = useApp((s) => s.actividades)
  const sinSenal = useApp((s) => s.sinSenal)
  const sincronizar = useApp((s) => s.sincronizar)

  const derivados = useMemo(() => {
    if (!visita) return { tareas: [], actividad: undefined }
    const textos = new Set(visita.compromisos.map((k) => k.texto))
    return {
      tareas: tareas.filter((t) => t.clienteId === visita.clienteId && t.origen === 'compromiso' && textos.has(t.titulo)),
      actividad: actividades.find((a) => a.visitaId === visita.id),
    }
  }, [visita, tareas, actividades])

  if (!visita) {
    return (
      <Card inner="p-0" className="mx-auto mt-10 max-w-lg">
        <Empty icon={FileText} titulo="No encontramos esta visita" texto="Puede que se haya restaurado la demostración." accion={<Link to="/bitacora" className="text-[14px] font-medium text-petrol-3">Volver a la bitácora</Link>} />
      </Card>
    )
  }

  const cli = clientes.find((c) => c.id === visita.clienteId)
  const u = usuarios.find((x) => x.id === visita.usuarioId)
  const formato = formatos.find((f) => f.tipo === visita.tipo)
  const textoItem = (itemId?: string) => formato?.items.find((i) => i.id === itemId)?.texto ?? 'Evidencia general'
  const pend = visita.estadoSync === 'pendiente'
  const nc = visita.respuestas.filter((r) => r.estado === 'no_cumple').length

  return (
    <div>
      <div className="no-print rise mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/bitacora" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13.5px] text-ink-soft hover:bg-ink/5 hover:text-ink">
          <ArrowLeft size={16} /> Bitácora
        </Link>
        <div className="flex items-center gap-2">
          <Chip tono={pend ? 'warn' : 'ok'} dot>
            {pend ? 'Por subir' : 'Sincronizada'}
          </Chip>
          <Button variant="primary" icon={Printer} onClick={() => window.print()}>
            Descargar PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Documento */}
        <article className="doc doc-page rise rise-1 rounded-[1.75rem] bg-white p-6 shadow-[0_0_0_1px_rgba(7,26,69,.06),0_40px_80px_-40px_rgba(7,26,69,.35)] sm:p-10 xl:col-span-8">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-ink/10 pb-6">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-[14px] bg-petrol">
                <span className="num text-[24px] leading-none font-bold text-hivis">E</span>
              </div>
              <div className="leading-tight">
                <div className="font-display text-[22px] font-semibold text-petrol">Efectuando</div>
                <div className="text-[12px] text-ink-mute">Procesos HSEQ</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[12px] text-ink-mute">Informe de visita</div>
              <div className="font-display text-[30px] leading-none font-semibold text-petrol">{ETQ.tipoVisita[visita.tipo]}</div>
              <div className="mt-1 text-[12.5px] text-ink-soft capitalize">
                {diaSemana(visita.fecha)} {fmtFecha(visita.fecha)} · {visita.hora}
              </div>
            </div>
          </header>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-6 text-[13px] md:grid-cols-3">
            {[
              ['Cliente', cli?.nombre],
              ['NIT', cli?.nit],
              ['Ciudad', cli?.ciudad],
              ['Atendió', cli ? `${cli.contacto.nombre}, ${cli.contacto.cargo}` : ''],
              ['Realizó', u ? `${u.nombre}, ${u.cargo}` : ''],
              ['Formato', formato?.nombre],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11.5px] text-ink-mute">{k}</dt>
                <dd className="mt-0.5 font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-2">
            <h2>Resultado del checklist</h2>
            <p className="mt-1 mb-3 text-[12.5px] text-ink-soft">
              {visita.respuestas.length} puntos evaluados · {nc} {nc === 1 ? 'no conformidad' : 'no conformidades'}
            </p>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Punto evaluado</th>
                  <th style={{ width: 110 }}>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {visita.respuestas.map((r, i) => (
                  <tr key={r.itemId}>
                    <td className="num text-ink-mute">{i + 1}</td>
                    <td>
                      {textoItem(r.itemId)}
                      {r.nota && <div className="mt-0.5 text-[11.5px] text-ink-soft">{r.nota}</div>}
                    </td>
                    <td>
                      <span className={cn('font-medium', r.estado === 'cumple' ? 'text-ok' : r.estado === 'no_cumple' ? 'text-bad' : 'text-ink-mute')}>
                        {r.estado === 'cumple' ? 'Cumple' : r.estado === 'no_cumple' ? 'No cumple' : 'No aplica'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {visita.evidencias.length > 0 && (
            <section className="mt-8">
              <h2>Registro fotográfico</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {visita.evidencias.map((e, i) => (
                  <figure key={e.id} className="break-inside-avoid">
                    <img src={e.dataUrl} alt={`Evidencia ${i + 1}`} className="aspect-[4/3] w-full rounded-xl object-cover" />
                    <figcaption className="caption">
                      <span className="font-medium text-ink">Foto {i + 1}.</span> {textoItem(e.itemId)}
                      <br />
                      {fmtCorta(e.tomadaEn)} {e.tomadaEn.slice(11, 16)} · {fmtCoord(e.ubicacion)}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          <section className="mt-8">
            <h2>Hallazgos</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed">{visita.hallazgos}</p>
          </section>

          {visita.compromisos.length > 0 && (
            <section className="mt-8">
              <h2>Compromisos</h2>
              <table className="mt-3">
                <thead>
                  <tr>
                    <th>Compromiso</th>
                    <th style={{ width: 150 }}>Responsable</th>
                    <th style={{ width: 90 }}>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {visita.compromisos.map((k) => (
                    <tr key={k.id}>
                      <td>{k.texto}</td>
                      <td>{k.responsable}</td>
                      <td>{fmtCorta(k.fecha)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <div className="flex h-24 items-end">
                {visita.firma ? <img src={visita.firma} alt="Firma del cliente" className="max-h-24" /> : <span className="text-[12px] text-ink-mute">Sin firma en pantalla</span>}
              </div>
              <div className="border-t border-ink/20 pt-1.5 text-[12px]">
                <div className="font-medium text-ink">{visita.firmante ?? cli?.contacto.nombre}</div>
                <div className="text-ink-mute">Por el cliente</div>
              </div>
            </div>
            <div>
              <div className="h-24" />
              <div className="border-t border-ink/20 pt-1.5 text-[12px]">
                <div className="font-medium text-ink">{u?.nombre}</div>
                <div className="text-ink-mute">Por Efectuando</div>
              </div>
            </div>
          </section>

          <footer className="mt-10 border-t border-ink/10 pt-4 text-[11px] text-ink-mute">
            Generado desde la bitácora de campo de Efectuando · datos de ejemplo.
          </footer>
        </article>

        {/* Lateral: en qué se convirtió */}
        <aside className="no-print rise rise-2 flex flex-col gap-5 xl:col-span-4">
          {pend ? (
            <Card dark inner="p-6">
              <div className="flex items-center gap-2 text-[13px] text-white/60">
                <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-hivis" /> Guardada en el celular
              </div>
              <div className="mt-3 font-display text-[26px] leading-tight font-semibold">Pendiente por subir</div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/65">
                Cuando vuelva la señal, sus {visita.compromisos.length} compromisos se convertirán en tareas y la visita entrará a la ficha del cliente y al informe del mes.
              </p>
              <Button variant="hivis" size="sm" icon={RefreshCw} trailing={false} className="mt-5" disabled={sinSenal} onClick={sincronizar}>
                {sinSenal ? 'Esperando señal' : 'Sincronizar ahora'}
              </Button>
            </Card>
          ) : (
            <Card inner="p-6">
              <div className="flex items-center gap-2 text-[13px] text-ok">
                <CheckCircle2 size={16} /> Sincronizada
              </div>
              <h3 className="mt-2 font-display text-[24px] leading-tight font-semibold text-petrol">En qué se convirtió esta visita</h3>
              <ul className="mt-4 flex flex-col gap-3">
                <Derivado icon={ListChecks} titulo={`${derivados.tareas.length} ${derivados.tareas.length === 1 ? 'tarea creada' : 'tareas creadas'}`} to="/gerencial">
                  {derivados.tareas.length ? (
                    derivados.tareas.map((t) => (
                      <span key={t.id} className="mt-1 flex items-center justify-between gap-2">
                        <span className="truncate">{t.titulo}</span>
                        <Chip tono={t.estado === 'realizada' ? 'ok' : 'neutral'}>{ETQ.estadoTarea[t.estado]}</Chip>
                      </span>
                    ))
                  ) : (
                    <span>La visita no dejó compromisos.</span>
                  )}
                </Derivado>
                <Derivado icon={FileText} titulo={derivados.actividad ? 'Registro en el informe del mes' : 'Sin registro para el informe'} to="/informes">
                  {derivados.actividad ? `${ETQ.tipoActividad[derivados.actividad.tipo]}: ${derivados.actividad.descripcion}` : 'Este tipo de visita no alimenta el informe mensual.'}
                </Derivado>
                <Derivado icon={Building2} titulo="Ficha del cliente actualizada" to={cli ? `/comercial/${cli.id}` : '/comercial'}>
                  Quedó en el historial de {cli?.nombre}.
                </Derivado>
              </ul>
            </Card>
          )}
          <Card inner="p-6">
            <h3 className="font-display text-[20px] font-semibold text-petrol">Evidencias con sello</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
              Cada foto lleva impresa la fecha, la hora y la ubicación del momento en que se tomó. Fuera de ese instante, la app no conoce la ubicación de nadie.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}

function Derivado({ icon: Ic, titulo, to, children }: { icon: Icono; titulo: string; to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="group flex gap-3 rounded-2xl bg-canvas/60 p-3.5 transition-colors duration-500 hover:bg-canvas">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-petrol-3">
          <Ic size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between text-[14px] font-medium text-ink">
            {titulo}
            <ChevronRight size={15} className="text-ink-mute transition-transform duration-500 group-hover:translate-x-0.5" />
          </span>
          <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{children}</span>
        </span>
      </Link>
    </li>
  )
}
