// Prospección por zonas: buscar empresas, completar datos, preparar el correo y pasar a prospecto.
// En la demo las fuentes están simuladas con datos ficticios; en producción serían Google Places API,
// datos abiertos de registro mercantil y la lectura del sitio web público de cada empresa.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileSearch,
  Globe,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'
import { useApp, useUsuario } from '../store'
import { fmtFecha, sumarDias } from '../lib/core'
import type { Cliente, ContactoHistorial, Evento } from '../types'
import { Button, Card, Chip, cn, MarcaEjemplo, PageHeader, Proximamente } from '../components/ui'

/* ───────── Catálogos ───────── */

const ZONAS: Record<string, string[]> = {
  Cali: ['Norte', 'Sur', 'Centro', 'Oriente'],
  Yumbo: ['Zona industrial Acopi', 'Centro'],
  Palmira: ['Centro', 'Zona industrial'],
  Jamundí: ['Centro', 'Potrerito'],
  Candelaria: ['Villagorgona', 'Centro'],
  Buenaventura: ['Zona portuaria', 'Centro'],
}

type Sector = 'Construcción' | 'Manufactura' | 'Alimentos' | 'Salud' | 'Transporte' | 'Educación' | 'Hotelería' | 'Comercio'

const SECTORES: { sector: Sector; prefijos: string[]; riesgos: string; altoRiesgo: boolean }[] = [
  { sector: 'Construcción', prefijos: ['Constructora', 'Obras Civiles', 'Ingeniería y Montajes', 'Edificaciones'], riesgos: 'el trabajo en alturas, los espacios confinados y la investigación de accidentes', altoRiesgo: true },
  { sector: 'Manufactura', prefijos: ['Industrias', 'Metalmecánica', 'Plásticos', 'Manufacturas'], riesgos: 'el riesgo mecánico, el ruido y la investigación de accidentes', altoRiesgo: true },
  { sector: 'Alimentos', prefijos: ['Alimentos', 'Panificadora', 'Lácteos', 'Frigorífico'], riesgos: 'el riesgo químico en limpieza, la manipulación de cargas y las inspecciones', altoRiesgo: false },
  { sector: 'Salud', prefijos: ['Clínica', 'IPS', 'Laboratorio Clínico', 'Centro Médico'], riesgos: 'el riesgo biológico y el programa de vigilancia epidemiológica', altoRiesgo: false },
  { sector: 'Transporte', prefijos: ['Transportes', 'Logística', 'Carga', 'Expreso'], riesgos: 'el plan estratégico de seguridad vial y la fatiga de los conductores', altoRiesgo: true },
  { sector: 'Educación', prefijos: ['Colegio', 'Instituto', 'Liceo', 'Centro Educativo'], riesgos: 'el plan de emergencias y la conformación de la brigada', altoRiesgo: false },
  { sector: 'Hotelería', prefijos: ['Hotel', 'Hostal', 'Restaurante', 'Centro de Eventos'], riesgos: 'la manipulación de alimentos, las cargas y el plan de emergencias', altoRiesgo: false },
  { sector: 'Comercio', prefijos: ['Distribuidora', 'Comercializadora', 'Almacenes', 'Ferretería'], riesgos: 'la manipulación de cargas, el almacenamiento y el plan de emergencias', altoRiesgo: false },
]

const NOMBRES = ['del Valle', 'Los Andes', 'La Flora', 'San Fernando', 'El Ingenio', 'del Pacífico', 'Santa Mónica', 'Versalles', 'Granada', 'El Peñón', 'Ciudad Jardín', 'La Ermita', 'Farallones', 'El Lido']
const SUFIJOS = ['S.A.S.', 'S.A.S.', 'Ltda.', 'S.A.S.', '']

/* ───────── Generador determinista de resultados de ejemplo ───────── */

function semilla(txt: string) {
  let h = 2166136261
  for (const ch of txt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/s\.a\.s\.|ltda\./g, '').replace(/[^a-z0-9]+/g, '').slice(0, 22)

interface Hallada {
  id: string
  nombre: string
  sector: Sector
  municipio: string
  zona: string
  trabajadores: number
  sitio: string
  correo: string
  telefono: string
  x: number
  y: number
  fuentes: ('places' | 'registro' | 'sitio')[]
  afinidad: 'Alta' | 'Media'
  motivo: string
}

function buscarEmpresas(municipio: string, zona: string, sectores: Sector[], minTrab: number): Hallada[] {
  const r = semilla(`${municipio}|${zona}|${sectores.join(',')}`)
  const out: Hallada[] = []
  const usados = new Set<string>()
  for (const s of sectores) {
    const def = SECTORES.find((x) => x.sector === s)!
    const n = 3 + Math.floor(r() * 3)
    for (let i = 0; i < n; i++) {
      let nombre = ''
      do {
        const pre = def.prefijos[Math.floor(r() * def.prefijos.length)]
        const nom = NOMBRES[Math.floor(r() * NOMBRES.length)]
        const suf = SUFIJOS[Math.floor(r() * SUFIJOS.length)]
        nombre = `${pre} ${nom}${suf ? ` ${suf}` : ''}`
      } while (usados.has(nombre))
      usados.add(nombre)
      const trabajadores = 12 + Math.floor(r() * 180)
      if (trabajadores < minTrab) continue
      const sl = slug(nombre)
      const alta = def.altoRiesgo || trabajadores >= 50
      out.push({
        id: `p-${sl}`,
        nombre,
        sector: s,
        municipio,
        zona,
        trabajadores,
        sitio: `www.${sl}.ejemplo.co`,
        correo: `contacto@${sl}.ejemplo.co`,
        telefono: `602 000 ${String(1000 + Math.floor(r() * 8999))}`,
        x: 12 + r() * 76,
        y: 16 + r() * 66,
        fuentes: r() > 0.25 ? ['places', 'registro', 'sitio'] : ['places', 'registro'],
        afinidad: alta ? 'Alta' : 'Media',
        motivo: def.altoRiesgo
          ? `Sector de alto riesgo: ${def.riesgos.split(',')[0]}.`
          : trabajadores >= 50
            ? 'Más de 50 trabajadores: aplica el conjunto completo de estándares mínimos.'
            : 'Empresa pequeña: aplican estándares mínimos simplificados.',
      })
    }
  }
  return out.sort((a, b) => (a.afinidad === b.afinidad ? b.trabajadores - a.trabajadores : a.afinidad === 'Alta' ? -1 : 1))
}

function redactarCorreo(e: Hallada, firma: string) {
  const def = SECTORES.find((x) => x.sector === e.sector)!
  return {
    asunto: `Apoyo con el SG-SST de ${e.nombre}`,
    cuerpo: `Buenos días, equipo de ${e.nombre}:

Somos Efectuando Procesos HSEQ. Acompañamos a empresas de ${e.sector.toLowerCase()} en ${e.municipio} con el diseño, la implementación y el seguimiento del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST), según la Resolución 0312 de 2019.

En empresas como la suya, con cerca de ${e.trabajadores} trabajadores, los temas que más atención exigen suelen ser ${def.riesgos}. Podemos hacer una evaluación inicial de estándares mínimos para que sepan en qué punto están y qué les falta.

¿Les sirve una llamada de 15 minutos esta semana?

Cordialmente,
${firma}
Efectuando Procesos HSEQ`,
  }
}

const FUENTES = {
  places: { nombre: 'Google Places', icon: MapPin, hace: 'Empresas por zona y sector, con dirección y teléfono' },
  registro: { nombre: 'Registro mercantil', icon: Database, hace: 'Razón social, actividad económica y tamaño (datos abiertos)' },
  sitio: { nombre: 'Sitio web de la empresa', icon: Globe, hace: 'Claude lee el sitio público y extrae los datos de contacto de la empresa' },
} as const

/* ───────── Página ───────── */

type Paso = 0 | 1 | 2 | 3
const PASOS = ['Zona y sector', 'Empresas encontradas', 'Correos para revisar', 'Pasar a prospectos']

export default function Prospeccion() {
  const u = useUsuario()
  const nav = useNavigate()
  const clientes = useApp((s) => s.clientes)
  const hoy = useApp((s) => s.hoy)
  const toast = useApp((s) => s.toast)

  const [paso, setPaso] = useState<Paso>(0)
  const [municipio, setMunicipio] = useState('Cali')
  const [zona, setZona] = useState('Norte')
  const [sectores, setSectores] = useState<Sector[]>(['Construcción', 'Manufactura'])
  const [minTrab, setMinTrab] = useState(20)
  const [buscando, setBuscando] = useState(-1)
  const [resultados, setResultados] = useState<Hallada[]>([])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [correos, setCorreos] = useState<Record<string, { asunto: string; cuerpo: string; revisado: boolean }>>({})
  const [abierto, setAbierto] = useState<string | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [paso])

  const yaEnBase = useMemo(() => new Set(clientes.map((c) => slug(c.nombre))), [clientes])
  const nuevos = resultados.filter((r) => !yaEnBase.has(slug(r.nombre)))
  const elegidas = nuevos.filter((r) => sel.has(r.id))
  const revisados = elegidas.filter((e) => correos[e.id]?.revisado).length

  const buscar = () => {
    setBuscando(0)
    const res = buscarEmpresas(municipio, zona, sectores, minTrab)
    ;[700, 1400, 2100].forEach((ms, i) => {
      timers.current.push(
        window.setTimeout(() => {
          if (i < 2) setBuscando(i + 1)
          else {
            setBuscando(-1)
            setResultados(res)
            setSel(new Set(res.filter((x) => x.afinidad === 'Alta' && !yaEnBase.has(slug(x.nombre))).slice(0, 4).map((x) => x.id)))
            setPaso(1)
          }
        }, ms),
      )
    })
  }

  const prepararCorreos = () => {
    setCorreos((prev) => {
      const out = { ...prev }
      for (const e of elegidas) if (!out[e.id]) out[e.id] = { ...redactarCorreo(e, u.nombre), revisado: false }
      return out
    })
    setAbierto(elegidas[0]?.id ?? null)
    setPaso(2)
  }

  const pasarAProspectos = () => {
    const lista = elegidas.filter((e) => correos[e.id]?.revisado)
    useApp.setState((s) => {
      const nuevosClientes: Cliente[] = lista.map((e) => ({
        id: `c-${e.id}`, nombre: e.nombre, nit: 'Por verificar', sector: e.sector, ciudad: e.municipio, trabajadores: e.trabajadores,
        estado: 'prospecto', origen: 'prospeccion', ultimoContacto: s.hoy, servicios: [],
        contacto: { nombre: 'Por identificar', cargo: 'Empresa', telefono: e.telefono, correo: e.correo },
        proximoPaso: { texto: 'Enviar el correo de presentación revisado', fecha: sumarDias(s.hoy, 1) },
      }))
      const hist: ContactoHistorial[] = lista.map((e) => ({
        id: `hc-${e.id}`, clienteId: `c-${e.id}`, fecha: s.hoy, usuarioId: s.usuarioId, canal: 'correo',
        resumen: `Encontrada en la prospección de ${e.municipio} (${e.zona}). Correo de presentación revisado: «${correos[e.id].asunto}».`,
        pendiente: 'Enviar el correo desde la cuenta del equipo',
      }))
      const ev: Evento = {
        id: `ev-p-${Date.now()}`, fecha: `${s.hoy}T${new Date().toTimeString().slice(0, 8)}`, usuarioId: s.usuarioId, modulo: 2,
        texto: `Pasó ${lista.length} empresas de la prospección por zona a prospectos`,
      }
      return {
        clientes: [...nuevosClientes.filter((c) => !s.clientes.some((x) => x.id === c.id)), ...s.clientes],
        historialContactos: [...hist.filter((h) => !s.historialContactos.some((x) => x.id === h.id)), ...s.historialContactos],
        eventos: [ev, ...s.eventos],
      }
    })
    toast({ titulo: `${lista.length} empresas pasaron a prospectos`, detalle: 'Quedaron en la etapa Prospecto, con el envío del correo como próximo paso.', tono: 'ok' })
    nav('/comercial')
  }

  return (
    <div>
      <div className="rise mb-6">
        <Link to="/comercial" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13.5px] text-ink-soft transition hover:bg-ink/5 hover:text-ink">
          <ArrowLeft size={16} /> Gestión comercial
        </Link>
      </div>
      <PageHeader
        modulo={2}
        titulo="Prospección por zonas"
        descripcion="Busca empresas por zona y sector, completa sus datos y prepara un correo para cada una. El equipo revisa y envía los correos: la app nunca los envía sola."
        acciones={<MarcaEjemplo />}
      />

      <ol className="rise rise-1 mb-6 grid grid-cols-2 gap-2 md:grid-cols-4">
        {PASOS.map((p, i) => (
          <li key={p}>
            <button
              onClick={() => i < paso && setPaso(i as Paso)}
              disabled={i > paso}
              aria-current={i === paso ? 'step' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                i === paso ? 'bg-petrol text-white shadow-[0_14px_30px_-18px_rgba(7,26,69,.9)]' : i < paso ? 'bg-white text-ink ring-1 ring-ink/5 hover:ring-ink/15' : 'bg-ink/[0.03] text-ink-mute',
              )}
            >
              <span className={cn('num grid h-7 w-7 shrink-0 place-items-center rounded-full text-[14px] font-semibold', i === paso ? 'bg-hivis text-petrol' : i < paso ? 'bg-ok text-white' : 'bg-ink/[0.06]')}>
                {i < paso ? <Check size={14} strokeWidth={2.5} /> : i + 1}
              </span>
              <span className="text-[13.5px] leading-tight font-medium">{p}</span>
            </button>
          </li>
        ))}
      </ol>

      {paso === 0 && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Card className="rise rise-2" inner="p-6 md:p-8">
            <div className="grid gap-6 md:grid-cols-2">
              <label>
                <span className="label">Municipio</span>
                <select className="field" value={municipio} onChange={(e) => { setMunicipio(e.target.value); setZona(ZONAS[e.target.value][0]) }}>
                  {Object.keys(ZONAS).map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label>
                <span className="label">Zona</span>
                <select className="field" value={zona} onChange={(e) => setZona(e.target.value)}>
                  {ZONAS[municipio].map((z) => <option key={z}>{z}</option>)}
                </select>
              </label>
            </div>
            <div className="mt-6">
              <span className="label">Sectores</span>
              <div className="flex flex-wrap gap-2">
                {SECTORES.map(({ sector, altoRiesgo }) => {
                  const on = sectores.includes(sector)
                  return (
                    <button
                      key={sector}
                      aria-pressed={on}
                      onClick={() => setSectores((xs) => (on ? xs.filter((x) => x !== sector) : [...xs, sector]))}
                      className={cn(
                        'flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        on ? 'bg-petrol text-white' : 'bg-white text-ink-soft ring-1 ring-ink/10 hover:ring-ink/20',
                      )}
                    >
                      {on && <Check size={14} className="text-hivis" />}
                      {sector}
                      {altoRiesgo && <span className={cn('h-1.5 w-1.5 rounded-full', on ? 'bg-hivis' : 'bg-warn')} title="Sector de alto riesgo" />}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-[12.5px] text-ink-mute">El punto ámbar marca los sectores de alto riesgo, donde el SG-SST pesa más.</p>
            </div>
            <div className="mt-6 max-w-xs">
              <label>
                <span className="label">Trabajadores, como mínimo</span>
                <input type="number" min={1} className="field" value={minTrab} onChange={(e) => setMinTrab(Math.max(1, Number(e.target.value) || 1))} />
              </label>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button variant="primary" icon={Search} disabled={!sectores.length || buscando >= 0} onClick={buscar}>
                {buscando >= 0 ? 'Buscando…' : 'Buscar empresas'}
              </Button>
              <span className="text-[12.5px] text-ink-mute">En la demo los resultados son empresas ficticias.</span>
            </div>
          </Card>

          <Card dark className="rise rise-3" inner="p-6 md:p-7">
            <div className="text-[13px] text-white/55">De dónde salen los datos</div>
            <ul className="mt-4 flex flex-col gap-3">
              {(Object.keys(FUENTES) as (keyof typeof FUENTES)[]).map((k, i) => {
                const f = FUENTES[k]
                const estado = buscando < 0 ? 'idle' : i < buscando ? 'ok' : i === buscando ? 'run' : 'wait'
                return (
                  <li key={k} className={cn('flex items-start gap-3 rounded-2xl px-4 py-3 transition-colors', estado === 'run' ? 'bg-hivis/15' : 'bg-white/[0.04]')}>
                    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', estado === 'ok' ? 'bg-mint text-petrol' : estado === 'run' ? 'pulse-dot bg-hivis text-petrol' : 'bg-white/[0.07] text-white/70')}>
                      {estado === 'ok' ? <Check size={16} strokeWidth={2.5} /> : <f.icon size={16} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[14px] font-medium text-white">
                        {f.nombre} <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-normal text-white/60">simulado</span>
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-white/55">{f.hace}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
            <div className="mt-5 flex gap-3 rounded-2xl bg-white/[0.04] p-4 text-[12.5px] leading-relaxed text-white/60">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-mint" />
              Solo se guardan datos públicos de la empresa (razón social, dirección, teléfono y correo general), con su fuente y fecha de consulta. No se recolectan datos personales sin autorización (Ley 1581 de 2012).
            </div>
          </Card>
        </div>
      )}

      {paso === 1 && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-3">
            <div className="rise flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="text-[14px] text-ink-soft">
                <span className="num text-[22px] font-semibold text-petrol">{nuevos.length}</span> empresas nuevas en {zona}, {municipio}
                {resultados.length > nuevos.length && <span className="text-ink-mute"> · {resultados.length - nuevos.length} ya estaban en la base</span>}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setSel(new Set(nuevos.map((x) => x.id)))}>Elegir todas</Button>
                <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Quitar todas</Button>
              </div>
            </div>
            {resultados.length === 0 && (
              <Card inner="p-8 text-center text-[14px] text-ink-soft">No hay empresas con esos filtros. Baja el mínimo de trabajadores o agrega otro sector.</Card>
            )}
            {resultados.map((e, k) => {
              const repetida = yaEnBase.has(slug(e.nombre))
              const on = sel.has(e.id)
              return (
                <div key={e.id} className={cn('rise shell transition-opacity', `rise-${Math.min(5, k + 1)}`, repetida && 'opacity-55')}>
                  <div className={cn('core flex gap-4 p-5 transition-shadow', on && 'shadow-[inset_0_0_0_2px_var(--color-petrol-3)]')}>
                    <button
                      disabled={repetida}
                      onClick={() => setSel((s) => { const n = new Set(s); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n })}
                      className={cn('mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-lg transition', on ? 'bg-petrol text-hivis' : 'ring-1 ring-ink/20 hover:ring-ink/40')}
                      aria-label={on ? `Quitar ${e.nombre}` : `Elegir ${e.nombre}`}
                      aria-pressed={on}
                    >
                      {on && <Check size={14} strokeWidth={2.5} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[22px] leading-tight font-semibold text-petrol">{e.nombre}</span>
                        {repetida ? <Chip tono="neutral">Ya está en la base</Chip> : <Chip tono={e.afinidad === 'Alta' ? 'ok' : 'info'} dot>Afinidad {e.afinidad.toLowerCase()}</Chip>}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
                        <span className="flex items-center gap-1.5"><Building2 size={14} /> {e.sector}</span>
                        <span className="flex items-center gap-1.5"><MapPin size={14} /> {e.zona}, {e.municipio}</span>
                        <span className="flex items-center gap-1.5"><Users size={14} /> {e.trabajadores} trabajadores aprox.</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-mute">
                        <span className="flex items-center gap-1.5"><Globe size={13} /> {e.sitio}</span>
                        <span className="flex items-center gap-1.5"><Mail size={13} /> {e.correo}</span>
                        <span className="flex items-center gap-1.5"><Phone size={13} /> {e.telefono}</span>
                      </div>
                      <p className="mt-2 text-[13px] text-ink">{e.motivo}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {e.fuentes.map((f) => <Chip key={f} tono="neutral">{FUENTES[f].nombre}</Chip>)}
                        <span className="text-[11.5px] text-ink-mute">consultado el {fmtFecha(hoy)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
            <Mapa resultados={nuevos} sel={sel} zona={zona} municipio={municipio} />
            <Card inner="p-6">
              <div className="num text-[56px] leading-none font-semibold text-petrol">{elegidas.length}</div>
              <div className="mt-1 text-[14px] text-ink">empresas elegidas</div>
              <p className="mt-2 text-[13px] text-ink-soft">Claude redacta un correo para cada una, según su sector y tamaño. Nadie lo envía hasta que el equipo lo revise.</p>
              <Button variant="primary" icon={Sparkles} className="mt-5 w-full justify-between" disabled={!elegidas.length} onClick={prepararCorreos}>
                Preparar {elegidas.length} correos
              </Button>
            </Card>
          </div>
        </div>
      )}

      {paso === 2 && (
        <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex flex-col gap-2">
            {elegidas.map((e) => {
              const c = correos[e.id]
              return (
                <button
                  key={e.id}
                  onClick={() => setAbierto(e.id)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    abierto === e.id ? 'bg-petrol text-white' : 'bg-white ring-1 ring-ink/5 hover:ring-ink/15',
                  )}
                >
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full', c?.revisado ? 'bg-ok text-white' : abierto === e.id ? 'bg-white/10 text-hivis' : 'bg-ink/[0.05] text-ink-soft')}>
                    {c?.revisado ? <Check size={15} strokeWidth={2.5} /> : <Mail size={15} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{e.nombre}</span>
                    <span className={cn('block text-[12px]', abierto === e.id ? 'text-white/55' : 'text-ink-mute')}>{c?.revisado ? 'Revisado' : 'Por revisar'}</span>
                  </span>
                </button>
              )
            })}
            <div className="mt-3 rounded-2xl bg-petrol/[0.05] px-4 py-3 text-[12.5px] leading-relaxed text-ink-soft">
              <span className="num text-[20px] font-semibold text-petrol">{revisados}/{elegidas.length}</span> revisados. Solo las empresas con el correo revisado pasan a prospectos.
            </div>
            <Button variant="primary" icon={UserPlus} className="mt-2 justify-between" disabled={!revisados} onClick={() => setPaso(3)}>
              Continuar con {revisados}
            </Button>
          </div>

          {abierto && correos[abierto] && (() => {
            const e = elegidas.find((x) => x.id === abierto)
            if (!e) return null
            const c = correos[abierto]
            const set = (p: Partial<typeof c>) => setCorreos((x) => ({ ...x, [abierto]: { ...x[abierto], ...p } }))
            return (
              <Card key={abierto} className="rise" inner="p-0 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.06] px-6 py-4">
                  <div className="flex items-center gap-2 text-[13px] text-ink-soft">
                    <Sparkles size={15} className="text-warn" /> Borrador redactado por Claude. Revísalo antes de enviarlo.
                  </div>
                  <Proximamente>Enviar desde Outlook: próximamente</Proximamente>
                </div>
                <div className="flex flex-col gap-4 p-6">
                  <div className="grid gap-3 text-[13.5px] sm:grid-cols-[70px_1fr] sm:items-center">
                    <span className="text-ink-mute">Para</span>
                    <span className="rounded-xl bg-canvas/70 px-3 py-2">{e.correo} <span className="text-ink-mute">· correo general de la empresa</span></span>
                    <span className="text-ink-mute">Asunto</span>
                    <input className="field !py-2" value={c.asunto} onChange={(ev) => set({ asunto: ev.target.value, revisado: false })} aria-label="Asunto" />
                  </div>
                  <textarea className="field min-h-[340px] text-[14.5px] leading-relaxed" value={c.cuerpo} onChange={(ev) => set({ cuerpo: ev.target.value, revisado: false })} aria-label="Cuerpo del correo" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button
                      size="sm"
                      icon={Copy}
                      trailing={false}
                      onClick={() => {
                        void navigator.clipboard?.writeText(`${c.asunto}\n\n${c.cuerpo}`)
                        toast({ titulo: 'Correo copiado', detalle: 'Pégalo en tu correo para enviarlo.', tono: 'info' })
                      }}
                    >
                      Copiar correo
                    </Button>
                    <Button
                      variant={c.revisado ? 'secondary' : 'primary'}
                      icon={c.revisado ? CheckCircle2 : Check}
                      trailing={false}
                      onClick={() => {
                        set({ revisado: !c.revisado })
                        if (!c.revisado) {
                          const sig = elegidas.find((x) => x.id !== abierto && !correos[x.id]?.revisado)
                          if (sig) setAbierto(sig.id)
                        }
                      }}
                    >
                      {c.revisado ? 'Revisado' : 'Marcar como revisado'}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })()}
        </div>
      )}

      {paso === 3 && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <Card className="rise" inner="p-6 md:p-8">
            <h2 className="font-display text-[30px] leading-tight font-semibold text-petrol">Así entran a gestión comercial</h2>
            <p className="mt-1 text-[14px] text-ink-soft">Cada empresa queda en la etapa Prospecto, con su origen, el correo en su historial y el envío como próximo paso.</p>
            <ul className="mt-5 flex flex-col gap-2.5">
              {elegidas.filter((e) => correos[e.id]?.revisado).map((e) => (
                <li key={e.id} className="flex items-center gap-4 rounded-2xl bg-canvas/70 px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-petrol text-hivis"><Building2 size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{e.nombre}</span>
                    <span className="block text-[12.5px] text-ink-mute">{e.sector} · {e.zona}, {e.municipio} · {e.trabajadores} trabajadores</span>
                  </span>
                  <Chip tono="info">Prospecto</Chip>
                </li>
              ))}
            </ul>
          </Card>
          <Card dark className="rise rise-2" inner="p-6 md:p-7">
            <div className="text-[13px] text-white/55">Resumen</div>
            <div className="num mt-3 text-[72px] leading-none font-semibold text-hivis">{revisados}</div>
            <div className="mt-1 text-[14px] text-white/75">empresas nuevas con su correo revisado</div>
            <ul className="mt-5 flex flex-col gap-2 text-[13px] text-white/65">
              <li className="flex gap-2"><FileSearch size={15} className="mt-0.5 shrink-0 text-mint" /> Origen: prospección por zona ({zona}, {municipio})</li>
              <li className="flex gap-2"><Mail size={15} className="mt-0.5 shrink-0 text-mint" /> Próximo paso: enviar el correo revisado, mañana</li>
              <li className="flex gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-mint" /> Ningún correo se envió de forma automática</li>
            </ul>
            <Button variant="hivis" icon={UserPlus} className="mt-6 w-full justify-between" onClick={pasarAProspectos}>
              Pasar {revisados} a prospectos
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}

/* ───────── Mapa esquemático de la zona ───────── */

function Mapa({ resultados, sel, zona, municipio }: { resultados: Hallada[]; sel: Set<string>; zona: string; municipio: string }) {
  return (
    <Card dark inner="p-0 overflow-hidden">
      <div className="relative aspect-[4/3] w-full">
        <svg viewBox="0 0 100 75" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id="cuadricula" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M6 0H0V6" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth=".3" />
            </pattern>
            <radialGradient id="zona-luz" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="rgba(79,163,206,.22)" />
              <stop offset="1" stopColor="rgba(79,163,206,0)" />
            </radialGradient>
          </defs>
          <rect width="100" height="75" fill="url(#cuadricula)" />
          <path d="M-5 60 C 20 52, 30 70, 55 58 S 85 40, 105 46" fill="none" stroke="rgba(90,170,200,.35)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M0 22 L100 30 M30 0 L38 75 M70 0 L64 75" stroke="rgba(255,255,255,.08)" strokeWidth=".6" />
          <ellipse cx="50" cy="38" rx="42" ry="30" fill="url(#zona-luz)" />
        </svg>
        {resultados.map((e) => {
          const on = sel.has(e.id)
          return (
            <span
              key={e.id}
              title={e.nombre}
              className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]', on ? 'pulse-dot h-3.5 w-3.5 bg-hivis ring-4 ring-hivis/20' : 'h-2.5 w-2.5 bg-white/60')}
              style={{ left: `${e.x}%`, top: `${e.y}%` }}
            />
          )
        })}
        <div className="absolute bottom-3 left-3 rounded-full bg-petrol/80 px-3 py-1.5 text-[12px] text-white/80 backdrop-blur">
          <MapPin size={12} className="mr-1 inline" /> {zona}, {municipio} · mapa esquemático
        </div>
      </div>
    </Card>
  )
}
