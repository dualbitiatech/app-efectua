import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  Briefcase,
  Camera,
  Check,
  ClipboardList,
  Cloud,
  Database,
  FileText,
  Gauge,
  MapPin,
  MonitorSmartphone,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Clapperboard,
  Trash2,
  WifiOff,
} from 'lucide-react'
import { useApp } from '../store'
import { fmtFecha } from '../lib/core'
import type { Formato, TipoVisita } from '../types'
import { Button, Card, Chip, cn, ETQ, PageHeader, Proximamente, type Icono, type Tono } from '../components/ui'

/* ═══════════════════════════ Formatos de visita ═══════════════════════════ */

const TIPOS: TipoVisita[] = ['inspeccion', 'auditoria', 'capacitacion', 'seguimiento']

const ICONO_TIPO: Record<TipoVisita, Icono> = {
  inspeccion: Search,
  auditoria: ShieldCheck,
  capacitacion: ClipboardList,
  seguimiento: RotateCcw,
}

const nuevoId = () => `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

function VistaCelular({ formato }: { formato: Formato }) {
  return (
    <div className="mx-auto w-[280px]">
      <div className="rounded-[2.6rem] bg-petrol p-2.5 shadow-[0_40px_80px_-30px_rgba(7,26,69,.65),inset_0_0_0_1px_rgba(255,255,255,.08)]">
        <div className="relative overflow-hidden rounded-[2.1rem] bg-canvas">
          <div className="absolute top-2 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-petrol" />
          <div className="bg-petrol-2 px-5 pt-10 pb-5 text-white">
            <div className="flex items-center justify-between text-[11px] text-white/50">
              <span>Bitácora de campo</span>
              <span className="flex items-center gap-1">
                <WifiOff size={11} /> Sin señal
              </span>
            </div>
            <div className="mt-3 text-[11px] text-white/50">{ETQ.tipoVisita[formato.tipo]}</div>
            <div className="font-display text-[22px] leading-tight font-semibold">{formato.nombre || 'Formato sin nombre'}</div>
          </div>
          <div className="flex max-h-[380px] flex-col gap-2 overflow-y-auto px-3 py-3">
            {formato.items.length === 0 && <div className="px-2 py-8 text-center text-[12px] text-ink-mute">Agrega puntos al checklist para verlos aquí.</div>}
            {formato.items.map((it, i) => (
              <div key={it.id} className="rounded-2xl bg-white p-3 shadow-[0_0_0_1px_rgba(7,26,69,.05)]">
                <div className="flex gap-2">
                  <span className="num mt-0.5 text-[13px] font-semibold text-ink-mute">{i + 1}</span>
                  <span className="text-[12.5px] leading-snug text-ink">{it.texto || 'Punto sin texto'}</span>
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  {['Cumple', 'No cumple', 'N/A'].map((o, k) => (
                    <span
                      key={o}
                      className={cn(
                        'flex-1 rounded-full py-1 text-center text-[10.5px] font-medium',
                        k === 0 ? 'bg-ok/10 text-ok' : k === 1 ? 'bg-bad/[0.07] text-bad' : 'bg-ink/[0.05] text-ink-soft',
                      )}
                    >
                      {o}
                    </span>
                  ))}
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-petrol/[0.07] text-petrol-3">
                    <Camera size={12} />
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="px-3 pb-5">
            <div className="rounded-full bg-petrol py-2.5 text-center text-[12px] font-medium text-white">Continuar con evidencias</div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-ink-mute">Vista previa en el celular de la asesora</p>
    </div>
  )
}

export function Formatos() {
  const formatos = useApp((s) => s.formatos)
  const guardarFormato = useApp((s) => s.guardarFormato)
  const [selId, setSelId] = useState(formatos[0]?.id ?? '')
  const original = formatos.find((f) => f.id === selId) ?? formatos[0]
  const [borrador, setBorrador] = useState<Formato | undefined>(original)

  useEffect(() => {
    setBorrador(original)
  }, [original])

  const cambios = useMemo(() => JSON.stringify(borrador) !== JSON.stringify(original), [borrador, original])

  if (!original || !borrador) return <PageHeader titulo="Formatos de visita" descripcion="Aún no hay formatos." />

  const setItems = (items: Formato['items']) => setBorrador({ ...borrador, items })
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= borrador.items.length) return
    const xs = [...borrador.items]
    ;[xs[i], xs[j]] = [xs[j], xs[i]]
    setItems(xs)
  }

  const ordenados = [...formatos].sort((a, b) => TIPOS.indexOf(a.tipo) - TIPOS.indexOf(b.tipo))

  return (
    <div>
      <PageHeader
        titulo="Formatos de visita"
        descripcion="Coordinación y Gerencia ajustan los checklists de cada tipo de visita sin depender de un programador. Las próximas visitas usan la versión guardada."
      />

      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        {/* Lista de formatos */}
        <div className="rise rise-1 flex flex-col gap-3">
          {ordenados.map((f) => {
            const Ic = ICONO_TIPO[f.tipo]
            const activo = f.id === selId
            return (
              <button
                key={f.id}
                onClick={() => setSelId(f.id)}
                className={cn(
                  'group text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                  activo ? 'shell-dark bg-petrol' : 'shell hover:-translate-y-0.5',
                )}
                aria-pressed={activo}
              >
                <div className={cn('flex items-center gap-3 p-4', activo ? 'core-dark text-white' : 'core')}>
                  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', activo ? 'bg-hivis text-petrol' : 'bg-petrol/[0.06] text-petrol-3')}>
                    <Ic size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[12px]', activo ? 'text-white/55' : 'text-ink-mute')}>{ETQ.tipoVisita[f.tipo]}</span>
                    <span className="block truncate text-[14.5px] font-medium">{f.nombre}</span>
                  </span>
                  <span className={cn('num text-[22px] font-semibold', activo ? 'text-hivis' : 'text-ink-mute')}>{f.items.length}</span>
                </div>
              </button>
            )
          })}
          <p className="px-2 text-[12.5px] leading-relaxed text-ink-mute">El número indica cuántos puntos tiene cada checklist.</p>
        </div>

        {/* Editor */}
        <Card className="rise rise-2" inner="p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Chip tono="info">{ETQ.tipoVisita[borrador.tipo]}</Chip>
              <p className="mt-2 text-[12.5px] text-ink-mute">Última actualización: {fmtFecha(original.actualizado)}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" icon={RotateCcw} disabled={!cambios} onClick={() => setBorrador(original)}>
                Descartar
              </Button>
              <Button size="sm" variant="primary" icon={Save} trailing={false} disabled={!cambios || !borrador.nombre.trim() || borrador.items.length === 0 || borrador.items.some((i) => !i.texto.trim())} onClick={() => guardarFormato(borrador)}>
                Guardar formato
              </Button>
            </div>
          </div>

          <label className="mt-6 block">
            <span className="label">Nombre del formato</span>
            <input className="field font-medium" value={borrador.nombre} onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })} />
          </label>

          <div className="mt-7 mb-3 flex items-center justify-between">
            <h2 className="font-display text-[24px] font-semibold text-petrol">Puntos del checklist</h2>
            {cambios && <Chip tono="warn" dot>Cambios sin guardar</Chip>}
          </div>

          <ol className="flex flex-col gap-2">
            {borrador.items.map((it, i) => (
              <li key={it.id} className="group flex items-center gap-2 rounded-2xl bg-canvas/50 p-2 pl-4 ring-1 ring-ink/[0.05] transition hover:bg-canvas">
                <span className="num w-5 shrink-0 text-[17px] font-semibold text-ink-mute">{i + 1}</span>
                <input
                  aria-label={`Texto del punto ${i + 1}`}
                  className="min-w-0 flex-1 rounded-xl bg-transparent px-2 py-2 text-[14.5px] outline-none focus:bg-white focus:ring-1 focus:ring-petrol-3/40"
                  value={it.texto}
                  placeholder="Describe qué se verifica"
                  onChange={(e) => setItems(borrador.items.map((x) => (x.id === it.id ? { ...x, texto: e.target.value } : x)))}
                />
                <div className="flex shrink-0 gap-1 opacity-70 transition group-hover:opacity-100">
                  <button onClick={() => mover(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-white disabled:opacity-30" aria-label="Subir">
                    <ArrowUp size={15} />
                  </button>
                  <button
                    onClick={() => mover(i, 1)}
                    disabled={i === borrador.items.length - 1}
                    className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-white disabled:opacity-30"
                    aria-label="Bajar"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button onClick={() => setItems(borrador.items.filter((x) => x.id !== it.id))} className="grid h-8 w-8 place-items-center rounded-full text-bad/80 hover:bg-bad/10" aria-label="Eliminar punto">
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <button
            onClick={() => setItems([...borrador.items, { id: nuevoId(), texto: '' }])}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-petrol-3/30 py-3.5 text-[14px] font-medium text-petrol-3 transition hover:border-petrol-3/60 hover:bg-petrol/[0.03]"
          >
            <Plus size={17} /> Agregar punto
          </button>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-petrol/[0.04] p-4 text-[13px] leading-relaxed text-ink-soft">
            <Camera size={17} className="mt-0.5 shrink-0 text-petrol-3" />
            Cada punto permite adjuntar fotos selladas con fecha, hora y ubicación. La ubicación se toma solo al capturar la evidencia, nunca como rastreo permanente.
          </div>
        </Card>

        {/* Vista previa */}
        <div className="rise rise-3 xl:sticky xl:top-28 xl:self-start">
          <VistaCelular formato={borrador} />
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════ Hoja de ruta ═══════════════════════════════ */

interface Fase {
  n: number
  titulo: string
  icon: Icono
  estado: string
  tono: Tono
  incluye: string[]
  cumple: string
  progreso: number
}

const FASES: Fase[] = [
  {
    n: 1,
    titulo: 'Piloto de informes mensuales',
    icon: FileText,
    estado: 'En construcción · demo lista',
    tono: 'hivis',
    progreso: 0.6,
    incluye: [
      'Dos clientes durante dos ciclos de informe',
      'Registro de actividades del mes y cálculo de indicadores (Res. 0312 de 2019)',
      'Informe en Word y PDF desde la plantilla',
      'Validador que bloquea el envío y etapas del 20 al 24',
    ],
    cumple: 'El informe de un cliente sale de sus datos del mes, el validador detecta los errores típicos y no deja avanzar hasta corregirlos, y el Word o PDF se parece al que hoy se radica.',
  },
  {
    n: 2,
    titulo: 'Bitácora de campo sin conexión',
    icon: ClipboardList,
    estado: 'Prototipo navegable',
    tono: 'info',
    progreso: 0.35,
    incluye: ['Checklist por tipo de visita', 'Fotos selladas y firma del cliente', 'Compromisos que se vuelven tareas', 'Sincronización al volver la señal'],
    cumple: 'Una visita hecha sin señal queda pendiente, y al reconectar sus compromisos aparecen como tareas, la visita entra a la ficha del cliente y alimenta el informe del mes.',
  },
  {
    n: 3,
    titulo: 'Tableros de gerencia',
    icon: Gauge,
    estado: 'Prototipo navegable',
    tono: 'info',
    progreso: 0.35,
    incluye: ['Tareas con responsable, cliente y fecha límite', 'Cumplimiento por asesora y semáforo', 'Alertas y resumen semanal automático'],
    cumple: 'Una asesora marca una tarea como realizada desde el celular y el semáforo y el cumplimiento cambian en el tablero de gerencia.',
  },
  {
    n: 4,
    titulo: 'Gestión comercial',
    icon: Briefcase,
    estado: 'Prototipo navegable',
    tono: 'info',
    progreso: 0.3,
    incluye: ['Base única de clientes y prospectos con estados', 'Agenda, historial y alertas de seguimiento', 'Contactos desde el formulario de la página web'],
    cumple: 'Un cliente se puede seguir de Prospecto a Cliente activo sin salir de la app, y al activarlo aparecen sus tareas y su asesora.',
  },
]

const CONDICIONES: { titulo: string; detalle: string; estado: string; tono: Tono; icon: Icono }[] = [
  { titulo: 'Una sola base de datos', detalle: 'Los cuatro módulos leen y escriben en la misma; cada dato se registra una vez.', estado: 'Hecho en la demo', tono: 'ok', icon: Database },
  { titulo: 'Celular y computador', detalle: 'La misma app se adapta a la pantalla de cada dispositivo.', estado: 'Hecho', tono: 'ok', icon: MonitorSmartphone },
  { titulo: 'Sin conexión', detalle: 'Funcionar en campo sin internet y sincronizar solo al volver la señal.', estado: 'Simulado en la demo', tono: 'warn', icon: WifiOff },
  { titulo: 'Microsoft 365', detalle: 'Informes en OneDrive o SharePoint, visitas en Outlook e ingreso con la cuenta Microsoft.', estado: 'Previsto · requiere acceso al tenant', tono: 'neutral', icon: Cloud },
  { titulo: 'Roles y privacidad', detalle: 'Cada persona ve solo lo que le corresponde según su rol (Ley 1581 de 2012).', estado: 'Roles simulados en la demo', tono: 'warn', icon: ShieldCheck },
  { titulo: 'Ubicación', detalle: 'Se guarda solo al tomar una evidencia, nunca como rastreo permanente.', estado: 'Hecho', tono: 'ok', icon: MapPin },
]

const NECESITAMOS = [
  { t: 'Un informe mensual real ya radicado', d: 'En Word, de uno de los clientes del piloto, para que el informe generado se parezca al que hoy se entrega.' },
  { t: 'Las observaciones repetidas de Coordinación', d: 'Textuales, para convertirlas en reglas del validador.' },
  { t: 'Cómo se calculan hoy los indicadores', d: 'Fórmulas y fuentes de ausentismo, días sin accidentes y porcentajes.' },
  { t: 'Los dos clientes del piloto', d: 'Para cargar sus datos reales durante dos ciclos de informe.' },
  { t: 'Acceso al tenant de Microsoft 365', d: 'Para el ingreso con la cuenta de la empresa, OneDrive y Outlook.' },
]

const METRICAS = [
  'Informes radicados el día 24',
  'Observaciones por informe en cada revisión',
  'Día en que cada informe llega a aprobación',
  'Horas que se dejan de gastar pasando informes en limpio',
  'Tareas y compromisos cumplidos a tiempo',
  'Clientes y prospectos con seguimiento al día',
]

const PROYECTOS: { titulo: string; icon: Icono; hace: string; noHace: string; estado?: string; falta?: string; ruta?: string }[] = [
  {
    titulo: 'Prospección por zonas',
    icon: Search,
    hace: 'Busca empresas por zona, recopila sus datos y arma un posible correo para cada una. El equipo lo revisa y lo envía; las interesadas pasan como prospectos al módulo 2.',
    noHace: 'No envía correos automáticos ni guarda datos personales sin autorización.',
    estado: 'Prototipo navegable',
    falta: 'aprobación escrita, acceso a Google Places API y confirmar los datos abiertos de registro mercantil por municipio',
    ruta: '/comercial/prospeccion',
  },
  {
    titulo: 'Videos para redes sociales',
    icon: Clapperboard,
    hace: 'Piezas de video hechas con código: motion graphics, Three.js, HyperFrames y otras herramientas.',
    noHace: 'No se hacen con IA.',
  },
  {
    titulo: 'Sección inspirada en SIAG',
    icon: Sparkles,
    hace: 'Lleva a Efectuando una sección de SIAG muy útil para el negocio, adaptada a su forma de trabajar.',
    noHace: 'No es una copia de SIAG. Por confirmar cuál sección.',
  },
]

export function HojaDeRuta() {
  return (
    <div>
      <PageHeader
        titulo="Hoja de ruta"
        descripcion="Lo que ya funciona en esta demostración, lo que sigue en cada fase comprometida y lo que necesitamos de Efectuando para avanzar."
        acciones={<Chip tono="hivis">Lo simulado está marcado como simulado</Chip>}
      />

      {/* Fases */}
      <section className="rise rise-1">
        <Card dark inner="p-6 md:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[34px] leading-none font-semibold">Fases comprometidas</h2>
              <p className="mt-2 max-w-lg text-[14px] text-white/55">En el orden acordado en la propuesta. Cada fase termina cuando se cumple su criterio.</p>
            </div>
            <div className="flex items-center gap-4 text-[12.5px] text-white/60">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-hivis" /> En construcción
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-mint" /> Prototipo navegable
              </span>
            </div>
          </div>

          <ol className="relative mt-10 grid gap-5 lg:grid-cols-4">
            <div className="absolute top-[26px] right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-hivis via-mint/60 to-white/10 lg:block" aria-hidden />
            {FASES.map((f) => {
              const actual = f.n === 1
              return (
                <li key={f.n} className="relative">
                  <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                    <span
                      className={cn(
                        'num relative z-[1] grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full text-[24px] font-semibold',
                        actual ? 'bg-hivis text-petrol shadow-[0_0_0_8px_rgba(245,166,35,.14)]' : 'bg-petrol-3 text-white ring-1 ring-white/15',
                      )}
                    >
                      {f.n}
                    </span>
                    <span className={cn('rounded-full px-2.5 py-1 text-[11.5px] font-medium', actual ? 'bg-hivis/15 text-hivis' : 'bg-mint/10 text-mint')}>{f.estado}</span>
                  </div>
                  <div className="mt-4 rounded-[1.4rem] bg-white/[0.04] p-5 ring-1 ring-white/[0.07]">
                    <div className="flex items-center gap-2">
                      <f.icon size={18} className="text-white/50" />
                      <h3 className="font-display text-[22px] leading-tight font-semibold">{f.titulo}</h3>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className={cn('h-full rounded-full', actual ? 'bg-hivis' : 'bg-mint/70')} style={{ width: `${f.progreso * 100}%` }} />
                    </div>
                    <ul className="mt-4 flex flex-col gap-2">
                      {f.incluye.map((x) => (
                        <li key={x} className="flex gap-2 text-[13px] leading-snug text-white/75">
                          <Check size={14} className="mt-0.5 shrink-0 text-mint" />
                          {x}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 border-t border-white/[0.07] pt-4">
                      <div className="text-[11.5px] font-medium text-hivis/90">Se cumple cuando</div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-white/60">{f.cumple}</p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      </section>

      {/* Condiciones */}
      <section className="rise rise-2 mt-14">
        <h2 className="font-display text-[32px] font-semibold text-petrol">Condiciones para toda la app</h2>
        <p className="mt-1 max-w-xl text-[14.5px] text-ink-soft">Seis compromisos generales de la propuesta y su estado real en esta demostración.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CONDICIONES.map((c) => (
            <Card key={c.titulo} inner="p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-petrol/[0.06] text-petrol-3">
                  <c.icon size={20} />
                </span>
                {c.tono === 'neutral' ? <Proximamente>{c.estado}</Proximamente> : <Chip tono={c.tono} dot>{c.estado}</Chip>}
              </div>
              <h3 className="mt-4 text-[16px] font-semibold text-ink">{c.titulo}</h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{c.detalle}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Necesitamos + métricas */}
      <section className="rise rise-3 mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card inner="p-6 md:p-8">
          <h2 className="font-display text-[28px] font-semibold text-petrol">Qué necesitamos de Efectuando</h2>
          <p className="mt-1 text-[14px] text-ink-soft">Con esto pasamos de datos de ejemplo al piloto con datos reales.</p>
          <ol className="mt-6 flex flex-col gap-4">
            {NECESITAMOS.map((x, i) => (
              <li key={x.t} className="flex gap-4">
                <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-hivis/20 text-[16px] font-semibold text-[#7a5600]">{i + 1}</span>
                <div>
                  <div className="text-[15px] font-medium text-ink">{x.t}</div>
                  <div className="mt-0.5 text-[13.5px] leading-relaxed text-ink-soft">{x.d}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card dark inner="p-6 md:p-8">
          <h2 className="font-display text-[28px] font-semibold">Cómo se medirá el éxito</h2>
          <p className="mt-1 text-[14px] text-white/55">La línea base se toma en el mapeo con Gerencia y Coordinación.</p>
          <ul className="mt-6 flex flex-col divide-y divide-white/[0.07]">
            {METRICAS.map((m) => (
              <li key={m} className="flex items-center gap-3 py-3 text-[14px] text-white/80">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />
                {m}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Proyectos anunciados */}
      <section className="rise rise-4 mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[32px] font-semibold text-petrol">Proyectos anunciados a Marcela</h2>
            <p className="mt-1 max-w-xl text-[14.5px] text-ink-soft">No estaban en la propuesta. Antes de construirlos necesitan alcance escrito y aprobación.</p>
          </div>
          <Chip tono="neutral" dot>En definición</Chip>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {PROYECTOS.map((p) => (
            <Card key={p.titulo} inner="p-6 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-petrol text-hivis">
                  <p.icon size={20} />
                </span>
                <Chip tono={p.estado ? 'ok' : 'neutral'} dot={!!p.estado}>{p.estado ?? 'En definición'}</Chip>
              </div>
              <h3 className="mt-4 font-display text-[24px] leading-tight font-semibold text-petrol">{p.titulo}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{p.hace}</p>
              <div className="mt-4 rounded-2xl bg-bad/[0.05] px-4 py-3 text-[13px] text-ink">
                <span className="font-medium text-bad">Qué no hace: </span>
                {p.noHace}
              </div>
              <div className="mt-auto pt-5 text-[12.5px] font-medium text-[#9a6b00]">Falta: {p.falta ?? 'alcance escrito y aprobación'}</div>
              {p.ruta && (
                <Link to={p.ruta} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-petrol-3 hover:underline">
                  Ver el prototipo <ArrowUpRight size={14} />
                </Link>
              )}
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
