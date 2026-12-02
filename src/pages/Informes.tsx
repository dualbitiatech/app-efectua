import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Archive,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Check,
  CircleAlert,
  CloudUpload,
  Download,
  FileDown,
  FileText,
  History,
  ListChecks,
  Lock,
  MessageSquarePlus,
  PenLine,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react'
import { calculoDe, useApp, useUsuario } from '../store'
import {
  CATEGORIAS,
  criticos,
  diaSemana,
  ENCABEZADOS,
  f0,
  f1,
  filasIndicadores,
  filasTabla,
  fmtCorta,
  fmtFecha,
  nombrePeriodo,
  numeracion,
  PLANTILLA,
  validar,
  type Calculo,
  type Categoria,
  type Hallazgo,
} from '../lib/core'
import { columnasSvg, lineasSvg } from '../lib/charts'
import { exportarWord } from '../lib/exportar'
import type { Actividad, EtapaInforme, Informe, TipoActividad } from '../types'
import { Avatar, Button, Card, Chip, cn, Empty, ETQ, MarcaEjemplo, Modal, PageHeader, Proximamente, Segmented, Svg } from '../components/ui'

/* ───────── Ciclo de etapas con fechas fijas ───────── */

const ETAPAS: { etapa: EtapaInforme; dia: number; titulo: string; corto: string; hace: string }[] = [
  { etapa: 'registro', dia: 20, titulo: 'Registro', corto: 'Registro', hace: 'Las actividades se cargan cuando ocurren; cierre el 20' },
  { etapa: 'elaboracion', dia: 21, titulo: 'Elaboración', corto: 'Elaboración', hace: 'Genera el informe y corre las validaciones' },
  { etapa: 'revision', dia: 22, titulo: 'Revisión de Coordinación', corto: 'Revisión', hace: 'Lista de chequeo; cada observación es una tarea' },
  { etapa: 'aprobacion', dia: 23, titulo: 'Aprobación de Gerencia', corto: 'Aprobación', hace: 'Solo llega con las observaciones cerradas' },
  { etapa: 'radicado', dia: 24, titulo: 'Radicación', corto: 'Radicación', hace: 'Archiva la versión aprobada con su historial' },
]
const idx = (e: EtapaInforme) => ETAPAS.findIndex((x) => x.etapa === e)
const fechaEtapa = (periodo: string, dia: number) => `${periodo}-${dia}`

function useInformeVivo(inf: Informe | undefined) {
  const s = useApp()
  return useMemo(() => {
    if (!inf) return null
    const calc = calculoDe(s, inf.clienteId, inf.periodo)
    const hallazgos = inf.etapa === 'radicado' && !Object.keys(inf.textos).length ? [] : validar(inf, calc, s.actividades, s.reglas)
    return { calc, hallazgos, criticos: criticos(hallazgos) }
  }, [inf, s])
}

function CicloEtapas({ periodo, hoy, etapa, compacto }: { periodo: string; hoy: string; etapa?: EtapaInforme; compacto?: boolean }) {
  const actual = etapa ? idx(etapa) : -1
  return (
    <ol className={cn('grid gap-2', compacto ? 'grid-cols-5' : 'grid-cols-1 sm:grid-cols-5')}>
      {ETAPAS.map((e, i) => {
        const f = fechaEtapa(periodo, e.dia)
        const esHoy = f === hoy
        const hecha = etapa ? i < actual || etapa === 'radicado' : f < hoy
        const enCurso = etapa ? i === actual && etapa !== 'radicado' : esHoy
        const vencida = etapa && enCurso && hoy > f
        return (
          <li
            key={e.etapa}
            className={cn(
              cn('relative rounded-2xl transition-colors', compacto ? 'px-2.5 py-2.5' : 'px-3.5 py-3'),
              enCurso ? (vencida ? 'bg-bad text-white' : 'bg-hivis text-petrol') : hecha ? 'bg-white/[0.08] text-white' : 'bg-white/[0.03] text-white/45',
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="num text-[30px] leading-none font-semibold">{e.dia}</span>
              {hecha ? <Check size={16} className="text-mint" /> : esHoy ? <span className="text-[11px] font-semibold">Hoy</span> : null}
            </div>
            <div className={cn('mt-1.5 leading-tight font-medium', compacto ? 'truncate text-[11px]' : 'text-[13px]')}>{compacto ? e.corto : e.titulo}</div>
            {!compacto && <div className={cn('mt-1 text-[11.5px] leading-snug', enCurso ? 'opacity-75' : 'opacity-60')}>{e.hace}</div>}
          </li>
        )
      })}
    </ol>
  )
}

/* ═════════════════════════ Lista de informes ═════════════════════════ */

export function Informes() {
  const s = useApp()
  const nav = useNavigate()
  const delCiclo = s.informes.filter((i) => i.periodo === s.periodo)
  const anteriores = s.informes.filter((i) => i.periodo !== s.periodo)
  const obsAnteriores = anteriores.reduce((n, i) => n + i.observaciones.length, 0)

  return (
    <div>
      <PageHeader
        modulo={4}
        titulo="Informes mensuales"
        descripcion="El informe sale de lo que se registró durante el mes. La app calcula los indicadores, arma tablas y gráficas, y no deja avanzar un informe con errores críticos."
        acciones={<MarcaEjemplo />}
      />

      <Card dark className="rise rise-1 mb-6" inner="p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[13px] text-white/55">Ciclo de {nombrePeriodo(s.periodo)}</div>
            <div className="font-display text-[34px] leading-tight font-semibold">
              Hoy es {diaSemana(s.hoy)} {Number(s.hoy.slice(8))}: día de {ETAPAS.find((e) => fechaEtapa(s.periodo, e.dia) === s.hoy)?.titulo.toLowerCase() ?? 'registro'}
            </div>
          </div>
          <p className="max-w-sm text-[13.5px] leading-relaxed text-white/60">
            Si una etapa no se cumple en su fecha, la app avisa ese mismo día a la responsable y a la gerencia. Lo que se registre entre el 20 y el 24 entra igual y el informe se regenera completo.
          </p>
        </div>
        <CicloEtapas periodo={s.periodo} hoy={s.hoy} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          {delCiclo.map((inf, k) => (
            <TarjetaInforme key={inf.id} inf={inf} className={`rise rise-${k + 2}`} onAbrir={() => nav(`/informes/${inf.id}`)} />
          ))}
        </div>

        <div className="flex flex-col gap-6">
          <Card className="rise rise-3" inner="p-6">
            <div className="flex items-center gap-2 text-[13px] text-ink-soft">
              <History size={16} /> Ciclo anterior, sin la app
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <div className="num text-[44px] leading-none font-semibold text-bad">{obsAnteriores}</div>
                <div className="mt-1.5 text-[13px] text-ink-soft">observaciones en revisión</div>
              </div>
              <div>
                <div className="num text-[44px] leading-none font-semibold text-bad">24</div>
                <div className="mt-1.5 text-[13px] text-ink-soft">día en que llegaron a revisión</div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              {anteriores.map((i) => (
                <Link key={i.id} to={`/informes/${i.id}`} className="flex items-center justify-between rounded-2xl bg-canvas/70 px-4 py-3 text-[13.5px] transition hover:bg-canvas">
                  <span className="truncate">{s.clientes.find((c) => c.id === i.clienteId)?.nombre}</span>
                  <Chip tono="neutral">{nombrePeriodo(i.periodo)}</Chip>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="rise rise-4" inner="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] text-ink-soft">
                <ShieldCheck size={16} /> Reglas aprendidas de revisiones
              </div>
              <span className="num text-[26px] font-semibold text-petrol">{s.reglas.length}</span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">Cada observación de Coordinación o Gerencia se vuelve una regla que se revisa en todos los informes siguientes, de todos los clientes.</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {s.reglas.map((r) => (
                <li key={r.id} className="rounded-2xl bg-canvas/70 px-4 py-3">
                  <div className="text-[13.5px] leading-snug text-ink">{r.descripcion}</div>
                  <div className="mt-1 text-[12px] text-ink-mute">{r.origen}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

function TarjetaInforme({ inf, onAbrir, className }: { inf: Informe; onAbrir: () => void; className?: string }) {
  const s = useApp()
  const vivo = useInformeVivo(inf)
  const cli = s.clientes.find((c) => c.id === inf.clienteId)
  const analista = s.usuarios.find((u) => u.id === inf.analistaId)
  const i = idx(inf.etapa)
  const nCrit = vivo?.criticos.length ?? 0
  const obsAbiertas = inf.observaciones.filter((o) => o.estado === 'abierta').length
  return (
    <Card className={className} inner="p-0 overflow-hidden">
      <div className="grid md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="p-6 md:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tono="info">{nombrePeriodo(inf.periodo)}</Chip>
            <Chip tono={inf.etapa === 'radicado' ? 'ok' : 'neutral'} dot>
              {ETQ.etapa[inf.etapa]}
            </Chip>
            {cli?.pilotoInforme && <Chip tono="hivis">Cliente piloto</Chip>}
          </div>
          <h3 className="mt-3 font-display text-[30px] leading-tight font-semibold text-petrol">{cli?.nombre}</h3>
          <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-soft">
            {analista && <Avatar nombre={analista.nombre} size={22} />} Elabora {analista?.nombre} · versión {inf.version}
          </div>
          <div className="mt-5 flex gap-1.5">
            {ETAPAS.map((e, k) => (
              <div key={e.etapa} className={cn('h-1.5 flex-1 rounded-full', k < i || inf.etapa === 'radicado' ? 'bg-ok' : k === i ? 'bg-hivis' : 'bg-ink/10')} title={e.titulo} />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={onAbrir}>
              Abrir informe
            </Button>
            {obsAbiertas > 0 && <Chip tono="warn">{obsAbiertas} observación abierta</Chip>}
          </div>
        </div>
        <div className={cn('flex flex-col justify-center gap-1 p-6 md:p-7', nCrit ? 'bg-bad/[0.06]' : 'bg-ok/[0.07]')}>
          <div className={cn('num text-[64px] leading-none font-semibold', nCrit ? 'text-bad' : 'text-ok')}>{nCrit}</div>
          <div className="text-[13.5px] font-medium text-ink">{nCrit === 1 ? 'error crítico' : 'errores críticos'}</div>
          <div className="text-[12.5px] text-ink-soft">{nCrit ? 'El envío a revisión está bloqueado' : 'Validado: puede avanzar'}</div>
        </div>
      </div>
    </Card>
  )
}

/* ═════════════════════════ Detalle del informe ═════════════════════════ */

type Vista = 'documento' | 'registro' | 'indicadores' | 'historial'

export function InformeDetalle() {
  const { id } = useParams()
  const s = useApp()
  const inf = s.informes.find((i) => i.id === id)
  const vivo = useInformeVivo(inf)
  const [vista, setVista] = useState<Vista>('documento')
  const [registroTipo, setRegistroTipo] = useState<TipoActividad | null>(null)
  const [exportando, setExportando] = useState(false)
  const [foco, setFoco] = useState<string | null>(null)

  if (!inf || !vivo) return <Empty icon={FileText} titulo="No encontramos ese informe" accion={<Link to="/informes" className="text-petrol-3 underline">Volver a informes</Link>} />
  const cli = s.clientes.find((c) => c.id === inf.clienteId)!
  const analista = s.usuarios.find((u) => u.id === inf.analistaId)
  const archivado = inf.etapa === 'radicado' && !Object.keys(inf.textos).length
  const nActs = s.actividades.filter((a) => a.clienteId === inf.clienteId && a.periodo === inf.periodo).length

  const descargarWord = async () => {
    setExportando(true)
    try {
      await exportarWord({ cliente: cli, informe: inf, calc: vivo.calc, analista })
      s.toast({ titulo: 'Informe descargado en Word', detalle: 'Generado con la plantilla de ejemplo.', tono: 'ok' })
    } catch {
      s.toast({ titulo: 'No se pudo generar el Word', detalle: 'Intenta de nuevo o descarga el PDF.', tono: 'warn' })
    } finally {
      setExportando(false)
    }
  }

  return (
    <div>
      <div className="no-print rise mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/informes" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13.5px] text-ink-soft transition hover:bg-ink/5 hover:text-ink">
          <ArrowLeft size={16} /> Informes del ciclo
        </Link>
        {!archivado && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={FileDown} onClick={descargarWord} disabled={exportando}>
              {exportando ? 'Generando…' : 'Descargar Word'}
            </Button>
            <Button size="sm" icon={Download} onClick={() => { setVista('documento'); setTimeout(() => window.print(), 80) }}>
              Descargar PDF
            </Button>
          </div>
        )}
      </div>

      <header className="no-print rise rise-1 mb-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_470px] xl:items-end">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-petrol/[0.06] py-1 pr-3 pl-1 text-[12px] font-medium text-petrol-3">
              <span className="num grid h-5 w-5 place-items-center rounded-full bg-petrol text-[12px] font-semibold text-hivis">4</span>
              Informe de {nombrePeriodo(inf.periodo)}
            </span>
            <MarcaEjemplo />
          </div>
          <h1 className="font-display text-[44px] leading-[0.95] font-semibold text-petrol md:text-[48px]">{cli.nombre}</h1>
          <p className="mt-2 text-[14.5px] text-ink-soft">
            {PLANTILLA.nombre} · elabora {analista?.nombre} · versión {inf.version}
          </p>
        </div>
        <div className="rounded-[1.6rem] bg-petrol p-2">
          <CicloEtapas periodo={inf.periodo} hoy={s.hoy} etapa={inf.etapa} compacto />
        </div>
      </header>

      {archivado ? (
        <Archivado inf={inf} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
              <Segmented<Vista>
                valor={vista}
                onChange={setVista}
                opciones={[
                  { valor: 'documento', etiqueta: 'Documento' },
                  { valor: 'registro', etiqueta: 'Registro del mes', n: nActs },
                  { valor: 'indicadores', etiqueta: 'Indicadores' },
                  { valor: 'historial', etiqueta: 'Historial' },
                ]}
              />
              {vista === 'documento' && inf.etapa === 'elaboracion' && (
                <span className="flex items-center gap-1.5 text-[12.5px] text-ink-mute">
                  <PenLine size={14} /> Toca un párrafo para ajustar la redacción
                </span>
              )}
            </div>
            {vista === 'documento' && <Documento inf={inf} calc={vivo.calc} hallazgos={vivo.hallazgos} foco={foco} editable={inf.etapa === 'elaboracion' || inf.etapa === 'revision'} />}
            {vista === 'registro' && <Registro inf={inf} hallazgos={vivo.hallazgos} onAgregar={setRegistroTipo} />}
            {vista === 'indicadores' && <Indicadores calc={vivo.calc} />}
            {vista === 'historial' && <Historial inf={inf} />}
          </div>

          <aside className="no-print flex flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
            {inf.etapa === 'elaboracion' && (
              <PanelValidador
                inf={inf}
                hallazgos={vivo.hallazgos}
                onRegistrar={(t) => { setVista('registro'); setRegistroTipo(t) }}
                onFoco={(h) => { setVista('documento'); setFoco(h.id); setTimeout(() => document.getElementById(`sec-${h.seccion}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60) }}
              />
            )}
            {inf.etapa === 'revision' && <PanelRevision inf={inf} nCriticos={vivo.criticos.length} />}
            {inf.etapa === 'aprobacion' && <PanelAprobacion inf={inf} nCriticos={vivo.criticos.length} />}
            {inf.etapa === 'radicado' && <PanelRadicado inf={inf} />}
          </aside>
        </div>
      )}

      <ModalActividad tipo={registroTipo} inf={inf} onCerrar={() => setRegistroTipo(null)} />
    </div>
  )
}

/* ───────── Documento vivo ───────── */

function resaltar(texto: string, marcas: { txt: string; n: number; critico: boolean }[]): ReactNode[] {
  const piezas: { a: number; b: number; n: number; critico: boolean }[] = []
  for (const m of marcas) {
    const i = texto.indexOf(m.txt)
    if (i < 0 || piezas.some((p) => i < p.b && i + m.txt.length > p.a)) continue
    piezas.push({ a: i, b: i + m.txt.length, n: m.n, critico: m.critico })
  }
  piezas.sort((x, y) => x.a - y.a)
  const out: ReactNode[] = []
  let k = 0
  for (const p of piezas) {
    out.push(texto.slice(k, p.a))
    out.push(
      <mark key={p.a} className={cn('relative rounded-[5px] px-0.5 decoration-2 underline-offset-4', p.critico ? 'bg-bad/[0.09] text-bad underline decoration-wavy decoration-bad/70' : 'bg-warn/15 text-[#8a5f00]')}>
        {texto.slice(p.a, p.b)}
        <sup className={cn('no-print num ml-0.5 rounded-full px-1 text-[10px] font-bold text-white', p.critico ? 'bg-bad' : 'bg-warn')}>{p.n}</sup>
      </mark>,
    )
    k = p.b
  }
  out.push(texto.slice(k))
  return out
}

function Documento({ inf, calc, hallazgos, foco, editable }: { inf: Informe; calc: Calculo; hallazgos: Hallazgo[]; foco: string | null; editable: boolean }) {
  const s = useApp()
  const cli = s.clientes.find((c) => c.id === inf.clienteId)!
  const num = numeracion()
  const [editando, setEditando] = useState<string | null>(null)
  const et = calc.tendencia.map((x) => x.etiqueta)
  const nro = new Map(hallazgos.map((h, i) => [h.id, i + 1]))

  return (
    <div className="doc-page doc rounded-[1.75rem] bg-white p-7 shadow-[0_0_0_1px_rgba(7,26,69,.06),0_40px_80px_-40px_rgba(7,26,69,.4)] md:p-12">
      {/* Portada */}
      <section className="relative overflow-hidden rounded-[1.3rem] bg-petrol px-8 py-10 text-white md:px-10 md:py-12">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-hivis/15 blur-2xl" />
        <img src={`${import.meta.env.BASE_URL}marca/logo-blanco.png`} alt="" className="pointer-events-none absolute -right-10 -bottom-12 h-64 w-auto opacity-[0.09]" />
        <div className="relative">
          <div className="flex items-center gap-3"><img src={`${import.meta.env.BASE_URL}marca/logo-blanco.png`} alt="" className="h-10 w-auto" /><span className="text-[13px] font-medium text-hivis">Efectuando Procesos HSEQ</span></div>
          <div className="mt-6 font-display text-[40px] leading-[0.95] font-semibold md:text-[48px]">
            Informe mensual
            <br />
            de gestión del SG-SST
          </div>
          <div className="mt-6 text-[17px] text-white/85">{cli.nombre}</div>
          <div className="mt-1 text-[13.5px] text-white/55">
            NIT {cli.nit} · {cli.ciudad} · {calc.trabajadores} trabajadores
          </div>
          <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[13px]">
            <div>
              <div className="text-white/50">Periodo</div>
              <div className="font-medium first-letter:uppercase">{nombrePeriodo(inf.periodo)}</div>
            </div>
            <div>
              <div className="text-white/50">Corte de datos</div>
              <div className="font-medium">{fmtFecha(calc.corte)}</div>
            </div>
            <div>
              <div className="text-white/50">Versión</div>
              <div className="font-medium">{inf.version}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Índice automático */}
      <section className="mt-10">
        <div className="text-[12.5px] font-medium text-ink-mute">Contenido</div>
        <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-[14px] sm:grid-cols-2">
          {PLANTILLA.secciones.map((sec, i) => (
            <li key={sec.id} className="flex gap-3 border-b border-dashed border-ink/10 py-1.5">
              <span className="num w-5 font-semibold text-petrol-3">{i + 1}</span>
              <span className="text-ink">{sec.titulo}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[12px] text-ink-mute">
          Índice y numeración generados solos: {num.totalTablas} tablas y {num.totalGraficas} gráficas.
        </p>
      </section>

      {PLANTILLA.secciones.map((sec, i) => {
        const hs = hallazgos.filter((h) => h.seccion === sec.id && h.coincidencia)
        const marcas = hs.map((h) => ({ txt: h.coincidencia!, n: nro.get(h.id)!, critico: h.severidad === 'critico' }))
        const texto = inf.textos[sec.id] ?? ''
        const enFoco = hs.some((h) => h.id === foco) || hallazgos.some((h) => h.id === foco && h.seccion === sec.id)
        return (
          <section key={sec.id} id={`sec-${sec.id}`} className={cn('mt-10 scroll-mt-28', i > 1 && 'doc-break-avoid')}>
            <h2>
              <span className="mr-2 text-petrol-3/60">{i + 1}.</span>
              {sec.titulo}
            </h2>
            {editando === sec.id ? (
              <textarea
                autoFocus
                defaultValue={texto}
                onBlur={(e) => { s.actualizarTexto(inf.id, sec.id, e.target.value); setEditando(null) }}
                className="field mt-3 min-h-[140px] text-[14.5px] leading-relaxed"
              />
            ) : (
              <p
                onClick={() => editable && setEditando(sec.id)}
                className={cn(
                  'mt-3 rounded-xl text-[14.5px] leading-[1.75] text-[#22343a] transition-all duration-500',
                  editable && 'cursor-text hover:bg-petrol/[0.03] hover:shadow-[0_0_0_8px_rgba(43,109,159,.03)]',
                  enFoco && 'bg-hivis/10 shadow-[0_0_0_8px_rgba(245,166,35,.1)]',
                )}
              >
                {texto ? resaltar(texto, marcas) : <span className="text-ink-mute italic">Sin análisis todavía.</span>}
              </p>
            )}

            {sec.tablas.map((t) => {
              const filas = filasTabla(t.id, calc)
              return (
                <figure key={t.id} className="mt-5">
                  <div className="overflow-x-auto rounded-xl ring-1 ring-ink/[0.06]">
                    <table>
                      <thead>
                        <tr>{ENCABEZADOS[t.id].map((h) => <th key={h}>{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {filas.length ? (
                          filas.map((f, k) => (
                            <tr key={k}>
                              {f.map((c, j) => (
                                <td key={j} className={cn(j === f.length - 1 && t.id === 'indicadores' && 'num text-[15px] font-semibold text-petrol', c === 'Bitácora de campo' && 'text-petrol-3')}>
                                  {c}
                                </td>
                              ))}
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={ENCABEZADOS[t.id].length} className="!py-5 text-center text-bad">
                              Tabla vacía: no hay registros del periodo
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <figcaption className="caption">
                    Tabla {num.tablas[t.id]}. {t.titulo}
                  </figcaption>
                </figure>
              )
            })}

            {sec.graficas.map((g) => (
              <figure key={g.id} className="mt-6">
                <div className="rounded-xl p-3 ring-1 ring-ink/[0.06]">
                  {g.id === 'tendencia' ? (
                    <>
                      <Svg
                        html={lineasSvg({
                          etiquetas: et,
                          series: [
                            { nombre: 'Frecuencia', color: '#2b6d9f', valores: calc.tendencia.map((x) => x.frecuencia) },
                            { nombre: 'Severidad', color: '#f07a1e', valores: calc.tendencia.map((x) => x.severidad) },
                          ],
                        })}
                      />
                      <div className="flex gap-4 px-2 pb-1 text-[12px] text-ink-soft">
                        <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-[#2b6d9f]" /> Frecuencia</span>
                        <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-[#f07a1e]" /> Severidad</span>
                      </div>
                    </>
                  ) : (
                    <Svg html={columnasSvg({ etiquetas: et, valores: calc.tendencia.map((x) => x.ausentismo), color: '#4fa3ce', sufijo: ' %' })} />
                  )}
                </div>
                <figcaption className="caption">
                  Gráfica {num.graficas[g.id]}. {g.titulo}
                </figcaption>
              </figure>
            ))}
          </section>
        )
      })}

      <footer className="mt-12 border-t border-ink/10 pt-4 text-[11.5px] text-ink-mute">
        Generado desde los registros del mes con la {PLANTILLA.nombre.toLowerCase()}. Datos de ejemplo.
      </footer>
    </div>
  )
}

/* ───────── Validador ───────── */

function PanelValidador({ inf, hallazgos, onRegistrar, onFoco }: { inf: Informe; hallazgos: Hallazgo[]; onRegistrar: (t: TipoActividad) => void; onFoco: (h: Hallazgo) => void }) {
  const s = useApp()
  const crit = criticos(hallazgos)
  const avisos = hallazgos.filter((h) => h.severidad === 'aviso')
  const porCat = (c: Categoria) => crit.filter((h) => h.categoria === c).length
  const automaticos = crit.filter((h) => h.arreglo && h.arreglo.tipo !== 'registro')
  const nro = new Map(hallazgos.map((h, i) => [h.id, i + 1]))
  const [verTodo, setVerTodo] = useState(false)
  const lista = verTodo ? crit : crit.slice(0, 6)

  const corregirTodo = () => {
    for (const h of automaticos) if (h.arreglo) s.aplicarArreglo(inf.id, h.arreglo)
    s.toast({ titulo: `${automaticos.length} correcciones aplicadas`, detalle: 'Las cifras y fechas ahora coinciden con los registros del mes.', tono: 'ok' })
  }

  return (
    <>
      <Card dark inner="p-0 overflow-hidden">
        <div className="relative p-6">
          <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full blur-3xl" style={{ background: crit.length ? 'rgba(207,58,44,.35)' : 'rgba(79,163,206,.3)' }} />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[13px] text-white/60">
                <ShieldCheck size={16} /> Validador del informe
              </div>
              <div className="mt-3 flex items-baseline gap-3">
                <span className={cn('num text-[72px] leading-none font-semibold', crit.length ? 'text-[#ff8a7d]' : 'text-mint')}>{crit.length}</span>
                <span className="text-[15px] leading-tight text-white/80">
                  {crit.length === 1 ? 'error crítico' : 'errores críticos'}
                  <br />
                  <span className="text-white/50">{avisos.length} {avisos.length === 1 ? 'aviso' : 'avisos'}</span>
                </span>
              </div>
            </div>
            {crit.length === 0 && (
              <div className="stamp mt-2 rounded-xl border-[3px] border-mint px-3 py-1.5 text-center font-display text-[22px] leading-none font-bold tracking-wide text-mint">
                Validado
                <div className="text-[10px] font-medium tracking-normal">{fmtCorta(s.hoy)}</div>
              </div>
            )}
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-1.5">
            {(Object.keys(CATEGORIAS) as Categoria[]).map((c) => {
              const n = porCat(c)
              return (
                <div key={c} title={CATEGORIAS[c].revisa} className={cn('flex items-center justify-between rounded-xl px-3 py-2 text-[12.5px]', n ? 'bg-bad/20 text-white' : 'bg-white/[0.05] text-white/65')}>
                  <span>{CATEGORIAS[c].nombre}</span>
                  {n ? <span className="num rounded-full bg-bad px-1.5 text-[12px] font-semibold">{n}</span> : <Check size={14} className="text-mint" />}
                </div>
              )
            })}
          </div>

          <div className="relative mt-5 flex flex-col gap-2">
            {crit.length > 0 ? (
              <>
                {automaticos.length > 0 && (
                  <Button variant="hivis" icon={Wand2} onClick={corregirTodo} className="w-full justify-between">
                    Corregir {automaticos.length} automáticamente
                  </Button>
                )}
                <div className="flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2.5 text-[13px] text-white/70">
                  <Lock size={15} className="text-[#ff8a7d]" /> El envío a revisión está bloqueado
                </div>
              </>
            ) : (
              <Button variant="hivis" icon={Send} className="w-full justify-between" onClick={() => s.avanzarEtapa(inf.id, 'revision', 'Enviado a revisión de Coordinación sin errores críticos')}>
                Enviar a revisión de Coordinación
              </Button>
            )}
            <Button variant="dark" size="sm" icon={RefreshCw} trailing={false} onClick={() => s.regenerarBorrador(inf.id)}>
              Regenerar borrador con las cifras del mes
            </Button>
          </div>
        </div>
      </Card>

      {crit.length > 0 && (
        <div className="flex flex-col gap-3">
          {lista.map((h) => (
            <TarjetaHallazgo key={h.id} h={h} n={nro.get(h.id)!} inf={inf} onRegistrar={onRegistrar} onFoco={onFoco} />
          ))}
          {crit.length > 6 && (
            <button onClick={() => setVerTodo(!verTodo)} className="rounded-full py-2 text-[13px] font-medium text-petrol-3 hover:bg-petrol/5">
              {verTodo ? 'Ver menos' : `Ver los ${crit.length - 6} restantes`}
            </button>
          )}
        </div>
      )}
      {avisos.map((h) => (
        <TarjetaHallazgo key={h.id} h={h} n={nro.get(h.id)!} inf={inf} onRegistrar={onRegistrar} onFoco={onFoco} />
      ))}
    </>
  )
}

function TarjetaHallazgo({ h, n, inf, onRegistrar, onFoco }: { h: Hallazgo; n: number; inf: Informe; onRegistrar: (t: TipoActividad) => void; onFoco: (h: Hallazgo) => void }) {
  const s = useApp()
  const critico = h.severidad === 'critico'
  const aplicar = () => {
    if (!h.arreglo) return
    if (h.arreglo.tipo === 'registro') onRegistrar(h.arreglo.tipoActividad)
    else s.aplicarArreglo(inf.id, h.arreglo)
  }
  return (
    <div className="rise shell">
      <div className="core p-4">
        <div className="flex items-start gap-3">
          <span className={cn('num grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white', critico ? 'bg-bad' : 'bg-warn')}>{n}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip tono={critico ? 'bad' : 'warn'}>{CATEGORIAS[h.categoria].nombre}</Chip>
              {!critico && <span className="text-[12px] text-ink-mute">No bloquea</span>}
            </div>
            <p className="mt-2 text-[13.5px] leading-snug text-ink">{h.mensaje}</p>
            {h.fragmento && (
              <button onClick={() => onFoco(h)} className="mt-2 block w-full rounded-xl bg-canvas/80 px-3 py-2 text-left text-[12.5px] leading-snug text-ink-soft transition hover:bg-canvas">
                {h.coincidencia ? resaltar(h.fragmento, [{ txt: h.coincidencia, n, critico }]) : h.fragmento}
              </button>
            )}
            {h.arreglo && (
              <button
                onClick={aplicar}
                className="group mt-3 inline-flex items-center gap-2 rounded-full bg-petrol px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-petrol-2 active:scale-[0.97]"
              >
                {h.arreglo.tipo === 'registro' ? <Plus size={14} /> : <Sparkles size={14} className="text-hivis" />}
                {h.etiquetaArreglo}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ───────── Revisión, aprobación y radicación ───────── */

const CHECKLIST = [
  { clave: 'portada', texto: 'Portada, periodo y datos del cliente correctos' },
  { clave: 'cifras', texto: 'Cifras coherentes entre texto, tablas y gráficas' },
  { clave: 'analisis', texto: 'Análisis claro y con recomendaciones' },
  { clave: 'evidencias', texto: 'Evidencias del mes completas' },
  { clave: 'redaccion', texto: 'Redacción y ortografía revisadas' },
]

function PanelRevision({ inf, nCriticos }: { inf: Informe; nCriticos: number }) {
  const s = useApp()
  const u = useUsuario()
  const [texto, setTexto] = useState('')
  const [seccion, setSeccion] = useState('')
  const [regla, setRegla] = useState<string | null>(null)
  const abiertas = inf.observaciones.filter((o) => o.estado === 'abierta')
  const completo = CHECKLIST.every((c) => inf.checklistRevision[c.clave])
  const puede = abiertas.length === 0 && completo && nCriticos === 0
  const marcados = CHECKLIST.filter((c) => inf.checklistRevision[c.clave]).length

  return (
    <>
      <Card dark inner="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13px] text-white/60">
            <ListChecks size={16} /> Revisión de Coordinación · día 22
          </div>
          {u.rol !== 'coordinacion' && <Chip tono="dark">Le corresponde a Coordinación</Chip>}
        </div>
        <div className="mt-4 flex items-baseline gap-3">
          <span className="num text-[56px] leading-none font-semibold text-hivis">{marcados}/{CHECKLIST.length}</span>
          <span className="text-[14px] text-white/70">puntos de la lista de chequeo</span>
        </div>
        <ul className="mt-4 flex flex-col gap-1.5">
          {CHECKLIST.map((c) => {
            const ok = !!inf.checklistRevision[c.clave]
            return (
              <li key={c.clave}>
                <button onClick={() => s.toggleChecklist(inf.id, c.clave)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] transition', ok ? 'bg-white/[0.08] text-white' : 'bg-white/[0.03] text-white/60 hover:bg-white/[0.06]')}>
                  <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-md transition', ok ? 'bg-mint text-petrol' : 'ring-1 ring-white/25')}>{ok && <Check size={13} strokeWidth={2.5} />}</span>
                  {c.texto}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-5 flex flex-col gap-2">
          <Button variant="hivis" icon={Send} className="w-full justify-between" disabled={!puede} onClick={() => s.avanzarEtapa(inf.id, 'aprobacion', 'Revisado por Coordinación y enviado a aprobación')}>
            Enviar a aprobación de Gerencia
          </Button>
          {!puede && (
            <p className="px-1 text-[12.5px] text-white/50">
              {nCriticos > 0 ? `Hay ${nCriticos} errores críticos. ` : ''}
              {abiertas.length ? (abiertas.length === 1 ? 'Falta 1 observación por cerrar. ' : `Faltan ${abiertas.length} observaciones por cerrar. `) : ''}
              {!completo ? 'Completa la lista de chequeo.' : ''}
            </p>
          )}
          <Button variant="dark" size="sm" icon={Undo2} trailing={false} onClick={() => s.avanzarEtapa(inf.id, 'elaboracion', 'Devuelto a la analista para ajustes')}>
            Devolver a la analista
          </Button>
        </div>
      </Card>

      <Card inner="p-6">
        <div className="flex items-center gap-2 text-[13px] text-ink-soft">
          <MessageSquarePlus size={16} /> Observaciones
        </div>
        <p className="mt-1 text-[12.5px] text-ink-mute">Cada observación queda como tarea por cerrar para la analista.</p>
        <div className="mt-4 flex flex-col gap-2">
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: el análisis de capacitaciones no menciona la evaluación de eficacia" className="field min-h-[78px] text-[14px]" />
          <div className="flex gap-2">
            <select value={seccion} onChange={(e) => setSeccion(e.target.value)} className="field !py-2 text-[13.5px]">
              <option value="">Todo el informe</option>
              {PLANTILLA.secciones.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}
            </select>
            <Button size="sm" variant="primary" trailing={false} icon={Plus} disabled={!texto.trim()} onClick={() => { s.agregarObservacion(inf.id, texto.trim(), seccion || undefined); setTexto('') }}>
              Agregar
            </Button>
          </div>
        </div>
        <ul className="mt-4 flex flex-col gap-2.5">
          {inf.observaciones.map((o) => {
            const autor = s.usuarios.find((x) => x.id === o.autorId)
            return (
              <li key={o.id} className={cn('rounded-2xl px-4 py-3', o.estado === 'abierta' ? 'bg-warn/[0.09]' : 'bg-canvas/70')}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-[13.5px] leading-snug', o.estado === 'cerrada' && 'text-ink-mute line-through')}>{o.texto}</div>
                    <div className="mt-1 text-[12px] text-ink-mute">
                      {autor?.nombre} · {o.seccion ? PLANTILLA.secciones.find((x) => x.id === o.seccion)?.titulo : 'Todo el informe'}
                      {o.reglaId && ' · ya es regla'}
                    </div>
                  </div>
                  <Chip tono={o.estado === 'abierta' ? 'warn' : 'ok'}>{o.estado === 'abierta' ? 'Abierta' : 'Cerrada'}</Chip>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {o.estado === 'abierta' && (
                    <button onClick={() => s.cerrarObservacion(inf.id, o.id)} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12.5px] font-medium text-ok ring-1 ring-ok/20 hover:bg-ok/5">
                      <Check size={13} /> Marcar corregida
                    </button>
                  )}
                  {!o.reglaId && (
                    <button onClick={() => setRegla(o.id)} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12.5px] font-medium text-petrol-3 ring-1 ring-petrol-3/20 hover:bg-petrol/5">
                      <ShieldCheck size={13} /> Convertir en regla
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
      <ModalRegla inf={inf} obsId={regla} onCerrar={() => setRegla(null)} />
    </>
  )
}

function ModalRegla({ inf, obsId, onCerrar }: { inf: Informe; obsId: string | null; onCerrar: () => void }) {
  const s = useApp()
  const obs = inf.observaciones.find((o) => o.id === obsId)
  const [detectar, setDetectar] = useState('')
  const [sugerencia, setSugerencia] = useState('')
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return (
    <Modal abierto={!!obs} onCerrar={onCerrar} titulo="Convertir en regla" descripcion="La regla se revisará en todos los informes siguientes, de todos los clientes.">
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-canvas/70 px-4 py-3 text-[14px]">{obs?.texto}</div>
        <label>
          <span className="label">Texto que el validador debe detectar</span>
          <input className="field" value={detectar} onChange={(e) => setDetectar(e.target.value)} placeholder="Ej.: salud ocupacional" />
        </label>
        <label>
          <span className="label">Reemplazo sugerido (opcional)</span>
          <input className="field" value={sugerencia} onChange={(e) => setSugerencia(e.target.value)} placeholder="Ej.: seguridad y salud en el trabajo" />
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCerrar}>Cancelar</Button>
          <Button
            variant="primary"
            icon={ShieldCheck}
            trailing={false}
            disabled={!detectar.trim() || !obs}
            onClick={() => {
              if (!obs) return
              s.convertirEnRegla(inf.id, obs.id, { descripcion: obs.texto, patron: esc(detectar.trim()), sugerencia: sugerencia.trim() || undefined })
              setDetectar('')
              setSugerencia('')
              onCerrar()
            }}
          >
            Crear regla
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function PanelAprobacion({ inf, nCriticos }: { inf: Informe; nCriticos: number }) {
  const s = useApp()
  const u = useUsuario()
  const cerradas = inf.observaciones.filter((o) => o.estado === 'cerrada').length
  return (
    <Card dark inner="p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13px] text-white/60">
          <BadgeCheck size={16} /> Aprobación de Gerencia · día 23
        </div>
        {u.rol !== 'gerencia' && <Chip tono="dark">Le corresponde a Gerencia</Chip>}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <div className="num text-[48px] leading-none font-semibold text-mint">{nCriticos}</div>
          <div className="mt-1 text-[13px] text-white/65">errores críticos</div>
        </div>
        <div>
          <div className="num text-[48px] leading-none font-semibold text-white">{cerradas}</div>
          <div className="mt-1 text-[13px] text-white/65">observaciones cerradas</div>
        </div>
      </div>
      <p className="mt-4 text-[13.5px] leading-relaxed text-white/65">El informe llegó con todas las observaciones cerradas y la lista de chequeo completa. Al aprobarlo se archiva esta versión con su historial.</p>
      <div className="mt-5 flex flex-col gap-2">
        <Button variant="hivis" icon={BadgeCheck} className="w-full justify-between" disabled={nCriticos > 0} onClick={() => { s.avanzarEtapa(inf.id, 'radicado', 'Aprobado por Gerencia y radicado'); s.toast({ titulo: 'Informe aprobado y radicado', detalle: 'La versión aprobada quedó archivada con su historial.', tono: 'ok' }) }}>
          Aprobar y radicar
        </Button>
        <Button variant="dark" size="sm" icon={Undo2} trailing={false} onClick={() => s.avanzarEtapa(inf.id, 'revision', 'Devuelto a revisión por Gerencia')}>
          Devolver a revisión
        </Button>
      </div>
    </Card>
  )
}

function PanelRadicado({ inf }: { inf: Informe }) {
  const s = useApp()
  const ult = inf.historial.at(-1)
  return (
    <Card dark inner="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[13px] text-white/60">
            <Archive size={16} /> Versión radicada
          </div>
          <div className="mt-3 font-display text-[30px] leading-tight font-semibold">Versión {inf.version} archivada</div>
          <div className="mt-1 text-[13px] text-white/55">{ult ? `${fmtFecha(ult.fecha)} · ${s.usuarios.find((u) => u.id === ult.usuarioId)?.nombre}` : ''}</div>
        </div>
        <div className="stamp rounded-xl border-[3px] border-hivis px-3 py-1.5 text-center font-display text-[22px] leading-none font-bold text-hivis">
          Radicado
          <div className="text-[10px] font-medium">{ult ? fmtCorta(ult.fecha) : ''}</div>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/[0.05] px-4 py-3 text-[13px]">
        <span className="flex items-center gap-2 text-white/75">
          <CloudUpload size={16} /> Guardar en SharePoint del cliente
        </span>
        <Proximamente />
      </div>
    </Card>
  )
}

function Archivado({ inf }: { inf: Informe }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card inner="p-8">
        <div className="flex items-center gap-2 text-[13px] text-ink-soft">
          <History size={16} /> Ciclo anterior a la app
        </div>
        <h2 className="mt-3 font-display text-[32px] leading-tight font-semibold text-petrol">Así llegó este informe a revisión</h2>
        <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-ink-soft">Se armó en Word copiando el del mes anterior. Llegó a revisión el mismo día de la radicación y estas fueron las observaciones. Las que se repiten ya son reglas del validador.</p>
        <ul className="mt-6 flex flex-col gap-2.5">
          {inf.observaciones.map((o, i) => (
            <li key={o.id} className="flex items-start gap-3 rounded-2xl bg-bad/[0.05] px-4 py-3">
              <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-bad text-[12px] font-bold text-white">{i + 1}</span>
              <span className="flex-1 text-[14px] leading-snug">{o.texto}</span>
              {o.reglaId && <Chip tono="ok">Ya es regla</Chip>}
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex flex-col gap-6">
        <PanelRadicado inf={inf} />
        <Card inner="p-6">
          <Historial inf={inf} compacto />
        </Card>
      </div>
    </div>
  )
}

/* ───────── Registro del mes ───────── */

const ORDEN_TIPOS: TipoActividad[] = ['capacitacion', 'inspeccion', 'alto_riesgo', 'epp', 'pausa_activa', 'comite', 'accidente', 'ausentismo']

function Registro({ inf, hallazgos, onAgregar }: { inf: Informe; hallazgos: Hallazgo[]; onAgregar: (t: TipoActividad) => void }) {
  const s = useApp()
  const acts = s.actividades.filter((a) => a.clienteId === inf.clienteId && a.periodo === inf.periodo)
  const conError = new Set(hallazgos.flatMap((h) => (h.arreglo?.tipo === 'actividad' ? [h.arreglo.actividadId] : [])))
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.4rem] bg-petrol/[0.05] px-5 py-4">
        <p className="max-w-lg text-[13.5px] leading-relaxed text-ink-soft">
          La analista registra cada actividad cuando ocurre, con sus evidencias. Lo que llega de la bitácora de campo entra solo.
        </p>
        <Button variant="primary" icon={Plus} trailing={false} onClick={() => onAgregar('capacitacion')}>
          Registrar actividad
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {ORDEN_TIPOS.map((t) => {
          const xs = acts.filter((a) => a.tipo === t).sort((a, b) => a.fecha.localeCompare(b.fecha))
          return (
            <Card key={t} inner="p-5">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-medium text-ink">{ETQ.tipoActividad[t]}</div>
                <div className="flex items-center gap-2">
                  <span className={cn('num text-[26px] leading-none font-semibold', xs.length ? 'text-petrol' : 'text-bad')}>{xs.length}</span>
                  <button onClick={() => onAgregar(t)} className="grid h-8 w-8 place-items-center rounded-full bg-ink/[0.05] text-ink-soft transition hover:bg-petrol hover:text-white" aria-label={`Registrar ${ETQ.tipoActividad[t]}`}>
                    <Plus size={15} />
                  </button>
                </div>
              </div>
              {xs.length === 0 ? (
                <p className="mt-3 rounded-xl bg-bad/[0.05] px-3 py-2.5 text-[12.5px] text-bad">Sin registros este mes: la tabla del informe saldría vacía.</p>
              ) : (
                <ul className="mt-3 flex flex-col">
                  {xs.map((a) => (
                    <li key={a.id} className="group flex items-center gap-3 border-t border-ink/[0.06] py-2.5 text-[13px] first:border-t-0">
                      <span className={cn('num w-12 shrink-0 text-[14px] font-semibold', conError.has(a.id) ? 'text-bad' : 'text-petrol-3')}>{fmtCorta(a.fecha)}</span>
                      <span className="min-w-0 flex-1 truncate">{a.descripcion}</span>
                      {a.participantes ? <span className="text-ink-mute">{a.participantes} pers.</span> : null}
                      {a.dias ? <span className="text-ink-mute">{a.dias} días</span> : null}
                      {a.origen === 'bitacora' && <Chip tono="info">Bitácora</Chip>}
                      {conError.has(a.id) && <CircleAlert size={15} className="text-bad" />}
                      <button onClick={() => s.eliminarActividad(a.id)} className="text-ink-mute opacity-0 transition group-hover:opacity-100 hover:text-bad" aria-label="Eliminar registro">
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function ModalActividad({ tipo, inf, onCerrar }: { tipo: TipoActividad | null; inf: Informe; onCerrar: () => void }) {
  const s = useApp()
  const [form, setForm] = useState<Partial<Actividad>>({})
  const ultimoTipo = useRef<TipoActividad | null>(null)
  if (tipo && ultimoTipo.current !== tipo) {
    ultimoTipo.current = tipo
    setForm({ tipo, fecha: s.hoy > `${inf.periodo}-20` ? `${inf.periodo}-20` : s.hoy, descripcion: '' })
  }
  if (!tipo && ultimoTipo.current) ultimoTipo.current = null
  const t = form.tipo ?? 'capacitacion'
  const conPersonas = ['capacitacion', 'epp', 'pausa_activa'].includes(t)
  const conDias = ['accidente', 'ausentismo'].includes(t)
  const guardar = () => {
    s.agregarActividad({
      clienteId: inf.clienteId, periodo: inf.periodo, fecha: form.fecha!, tipo: t, descripcion: form.descripcion!.trim(),
      participantes: conPersonas ? Number(form.participantes) || 0 : undefined,
      dias: conDias ? Number(form.dias) || 0 : undefined,
      fechaActa: t === 'comite' ? form.fechaActa || form.fecha : undefined,
      origen: 'manual',
    })
    s.toast({ titulo: 'Actividad registrada', detalle: 'El informe y sus indicadores se recalcularon.', tono: 'ok' })
    onCerrar()
  }
  return (
    <Modal abierto={!!tipo} onCerrar={onCerrar} titulo="Registrar actividad" descripcion={`Entra al informe de ${nombrePeriodo(inf.periodo)} y recalcula indicadores, tablas y gráficas.`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="label">Tipo</span>
          <select className="field" value={t} onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoActividad })}>
            {ORDEN_TIPOS.map((x) => <option key={x} value={x}>{ETQ.tipoActividad[x]}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="label">Descripción</span>
          <input className="field" value={form.descripcion ?? ''} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder={t === 'pausa_activa' ? 'Ej.: Pausa activa frente de obra' : 'Describe la actividad'} />
        </label>
        <label>
          <span className="label">Fecha</span>
          <input type="date" className="field" value={form.fecha ?? ''} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
        </label>
        {conPersonas && (
          <label>
            <span className="label">{t === 'epp' ? 'Trabajadores' : 'Participantes'}</span>
            <input type="number" min={0} className="field" value={form.participantes ?? ''} onChange={(e) => setForm({ ...form, participantes: Number(e.target.value) })} />
          </label>
        )}
        {conDias && (
          <label>
            <span className="label">Días de incapacidad</span>
            <input type="number" min={0} className="field" value={form.dias ?? ''} onChange={(e) => setForm({ ...form, dias: Number(e.target.value) })} />
          </label>
        )}
        {t === 'comite' && (
          <label>
            <span className="label">Fecha del acta</span>
            <input type="date" className="field" value={form.fechaActa ?? form.fecha ?? ''} onChange={(e) => setForm({ ...form, fechaActa: e.target.value })} />
          </label>
        )}
        <div className="flex items-center justify-between gap-2 sm:col-span-2">
          <span className="flex items-center gap-1.5 text-[12.5px] text-ink-mute">
            <CalendarClock size={14} /> Evidencias adjuntas: <Proximamente>desde la bitácora</Proximamente>
          </span>
          <Button variant="primary" icon={Check} trailing={false} disabled={!form.descripcion?.trim() || !form.fecha} onClick={guardar}>
            Guardar registro
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/* ───────── Indicadores ───────── */

function Indicadores({ calc }: { calc: Calculo }) {
  const filas = filasIndicadores(calc)
  const et = calc.tendencia.map((x) => x.etiqueta)
  const ant = calc.tendencia.at(-2)
  const delta = (a: number, b?: number) => (b === undefined ? null : a - b)
  const dF = delta(calc.frecuencia, ant?.frecuencia)
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <Card dark inner="p-7">
          <div className="text-[13px] text-white/55">Frecuencia de accidentalidad</div>
          <div className="mt-2 flex items-end gap-4">
            <span className="num text-[96px] leading-[0.85] font-semibold text-white">{f1(calc.frecuencia)}</span>
            {dF !== null && (
              <span className={cn('mb-2 rounded-full px-2.5 py-1 text-[13px] font-medium', dF <= 0 ? 'bg-mint/15 text-mint' : 'bg-bad/25 text-[#ffb3a9]')}>
                {dF <= 0 ? '↓' : '↑'} {f1(Math.abs(dF))} frente al mes anterior
              </span>
            )}
          </div>
          <div className="mt-2 text-[13px] text-white/50">
            {calc.accidentes} accidentes de trabajo · {calc.trabajadores} trabajadores · {calc.diasSinAccidentes} días sin accidentes al corte
          </div>
          <div className="mt-5">
            <Svg html={lineasSvg({ etiquetas: et, oscuro: true, series: [{ nombre: 'Frecuencia', color: '#4fa3ce', valores: calc.tendencia.map((x) => x.frecuencia) }] })} />
          </div>
        </Card>
        <Card inner="p-7">
          <div className="text-[13px] text-ink-soft">Ausentismo por causa médica</div>
          <div className="num mt-2 text-[72px] leading-[0.9] font-semibold text-petrol">{f1(calc.ausentismo)} %</div>
          <div className="mt-2 text-[13px] text-ink-mute">
            {calc.diasAusencia} días de ausencia de {f0(calc.diasProgramados)} programados
          </div>
          <div className="mt-4">
            <Svg html={columnasSvg({ etiquetas: et, valores: calc.tendencia.map((x) => x.ausentismo), color: '#4fa3ce', sufijo: ' %' })} />
          </div>
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filas.map((f) => (
          <Card key={f.nombre} inner="p-5">
            <div className="text-[13px] font-medium text-ink">{f.nombre}</div>
            <div className="num mt-2 text-[44px] leading-none font-semibold text-petrol">{f.valor}</div>
            <div className="mt-2 text-[12px] leading-snug text-ink-mute">{f.formula}</div>
          </Card>
        ))}
      </div>
      <p className="text-[12.5px] text-ink-mute">Indicadores mínimos del SG-SST según el artículo 30 de la Resolución 0312 de 2019. Las fórmulas se validarán con Coordinación en el piloto.</p>
    </div>
  )
}

/* ───────── Historial ───────── */

function Historial({ inf, compacto }: { inf: Informe; compacto?: boolean }) {
  const s = useApp()
  const items = [...inf.historial].reverse()
  const contenido = (
    <ol className="relative flex flex-col gap-5 pl-6 before:absolute before:top-1 before:bottom-1 before:left-[7px] before:w-px before:bg-ink/10">
      {items.map((h, i) => {
        const u = s.usuarios.find((x) => x.id === h.usuarioId)
        return (
          <li key={i} className="relative">
            <span className={cn('absolute top-1 -left-6 h-3.5 w-3.5 rounded-full ring-4 ring-white', i === 0 ? 'bg-hivis' : 'bg-petrol-3/50')} />
            <div className="text-[12.5px] text-ink-mute">
              {fmtFecha(h.fecha)} · {ETQ.etapa[h.etapa]}
            </div>
            <div className="mt-0.5 text-[14px] text-ink">{h.nota}</div>
            <div className="mt-0.5 text-[12.5px] text-ink-soft">{u?.nombre}</div>
          </li>
        )
      })}
    </ol>
  )
  if (compacto) return contenido
  return <Card inner="p-7">{contenido}</Card>
}

// Evita advertencias de importación no usada en compilaciones parciales.
export const __iconos = { Fragment }
