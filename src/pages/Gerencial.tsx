import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlarmClock,
  BellRing,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  HeartHandshake,
  Mail,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Send,
} from 'lucide-react'
import { esVencida, porVencer, semaforoDe, useApp, useUsuario, type Semaforo as Sem } from '../store'
import { diaSemana, diasEntre, fmtCorta, fmtFecha, nombrePeriodo, sumarDias } from '../lib/core'
import type { EstadoTarea, Tarea, Usuario } from '../types'
import { Avatar, Button, Card, Chip, cn, Empty, ETQ, Modal, PageHeader, Proximamente, Segmented, Semaforo, type Tono } from '../components/ui'
import { puedeVer, NAV } from '../components/Layout'

/* ───────── Reglas de cálculo ───────── */

type Ventana = 'semana' | 'mes'
type Filtro = 'todas' | 'pendiente' | 'en_proceso' | 'realizada' | 'vencida'

/** Semana: los 7 días que terminan hoy. Mes: del día 1 del periodo hasta hoy. */
function rango(hoy: string, periodo: string, v: Ventana) {
  return v === 'semana' ? { desde: sumarDias(hoy, -6), hasta: hoy } : { desde: `${periodo}-01`, hasta: hoy }
}

/** Cuentan las tareas que vencían en la ventana y las que se adelantaron dentro de ella. */
function cumplimiento(ts: Tarea[], desde: string, hasta: string) {
  const cuenta = ts.filter(
    (t) => (t.fechaLimite >= desde && t.fechaLimite <= hasta) || (t.estado === 'realizada' && !!t.realizadaEn && t.realizadaEn >= desde && t.realizadaEn <= hasta),
  )
  const realizadas = cuenta.filter((t) => t.estado === 'realizada').length
  return { asignadas: cuenta.length, realizadas, pct: cuenta.length ? realizadas / cuenta.length : 1 }
}

const ORIGEN: Record<Tarea['origen'], string> = {
  gerencia: 'Asignada por gerencia',
  compromiso: 'Compromiso de visita',
  activacion: 'Activación de cliente',
  observacion: 'Observación de informe',
  comercial: 'Seguimiento comercial',
}

const SIGUIENTE: Record<EstadoTarea, { estado: EstadoTarea; etiqueta: string }> = {
  pendiente: { estado: 'en_proceso', etiqueta: 'Empezar' },
  en_proceso: { estado: 'realizada', etiqueta: 'Marcar realizada' },
  realizada: { estado: 'pendiente', etiqueta: 'Reabrir' },
}

function vence(t: Tarea, hoy: string): { texto: string; tono: Tono } {
  if (t.estado === 'realizada') return { texto: `Realizada el ${fmtCorta(t.realizadaEn ?? hoy)}`, tono: 'ok' }
  const d = diasEntre(hoy, t.fechaLimite)
  if (d < 0) return { texto: `Venció hace ${-d} ${d === -1 ? 'día' : 'días'}`, tono: 'bad' }
  if (d === 0) return { texto: 'Vence hoy', tono: 'warn' }
  if (d <= 2) return { texto: `Vence en ${d} ${d === 1 ? 'día' : 'días'}`, tono: 'warn' }
  return { texto: `Vence el ${fmtCorta(t.fechaLimite)}`, tono: 'neutral' }
}

const pct = (x: number) => Math.round(x * 100)
const tonoSem = (s: Sem) => (s === 'rojo' ? 'bad' : s === 'amarillo' ? 'warn' : 'ok')
const textoSem: Record<Sem, string> = { verde: 'Al día', amarillo: 'Algo por vencer', rojo: 'Tiene tareas vencidas' }
const corto = (nombre: string) => nombre.replace(/\s+(S\.A\.S\.|S\.A\.|Ltda\.)$/, '')

/* ───────── Página ───────── */

export default function Gerencial() {
  const u = useUsuario()
  return u.rol === 'asesora' ? <MisTareas usuario={u} /> : <Tablero />
}

/* ───────── Tablero de gerencia y coordinación ───────── */

function Tablero() {
  const u = useUsuario()
  const tareas = useApp((s) => s.tareas)
  const usuarios = useApp((s) => s.usuarios)
  const clientes = useApp((s) => s.clientes)
  const eventos = useApp((s) => s.eventos)
  const informes = useApp((s) => s.informes)
  const visitas = useApp((s) => s.visitas)
  const hoy = useApp((s) => s.hoy)
  const periodo = useApp((s) => s.periodo)
  const cambiarEstado = useApp((s) => s.cambiarEstadoTarea)
  const reasignar = useApp((s) => s.reasignarTarea)

  const [ventana, setVentana] = useState<Ventana>('semana')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [verTodas, setVerTodas] = useState(false)
  const [asignar, setAsignar] = useState(false)
  const [resumen, setResumen] = useState(false)

  const asesoras = useMemo(() => usuarios.filter((x) => x.rol === 'asesora'), [usuarios])
  const { desde, hasta } = rango(hoy, periodo, ventana)

  const porAsesora = useMemo(
    () =>
      asesoras.map((a) => {
        const suyas = tareas.filter((t) => t.responsableId === a.id)
        return {
          usuario: a,
          ...cumplimiento(suyas, desde, hasta),
          semaforo: semaforoDe(suyas, hoy),
          vencidas: suyas.filter((t) => esVencida(t, hoy)).length,
          porVencer: suyas.filter((t) => porVencer(t, hoy)).length,
        }
      }),
    [asesoras, tareas, desde, hasta, hoy],
  )
  const global = useMemo(() => cumplimiento(tareas.filter((t) => asesoras.some((a) => a.id === t.responsableId)), desde, hasta), [tareas, asesoras, desde, hasta])

  const vencidas = useMemo(() => tareas.filter((t) => esVencida(t, hoy)).sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite)), [tareas, hoy])
  const proximas = useMemo(() => tareas.filter((t) => porVencer(t, hoy)), [tareas, hoy])
  const sinActividad = useMemo(() => clientes.filter((c) => c.estado === 'activo' && diasEntre(c.ultimoContacto, hoy) > 7), [clientes, hoy])

  const conteo = useMemo(
    () => ({
      todas: tareas.length,
      pendiente: tareas.filter((t) => t.estado === 'pendiente' && !esVencida(t, hoy)).length,
      en_proceso: tareas.filter((t) => t.estado === 'en_proceso' && !esVencida(t, hoy)).length,
      realizada: tareas.filter((t) => t.estado === 'realizada').length,
      vencida: vencidas.length,
    }),
    [tareas, vencidas, hoy],
  )

  const filtradas = useMemo(() => {
    const xs = tareas.filter((t) => {
      if (filtro === 'todas') return true
      if (filtro === 'vencida') return esVencida(t, hoy)
      if (filtro === 'realizada') return t.estado === 'realizada'
      return t.estado === filtro && !esVencida(t, hoy)
    })
    const peso = (t: Tarea) => (esVencida(t, hoy) ? 0 : t.estado === 'realizada' ? 2 : 1)
    return xs.sort((a, b) => peso(a) - peso(b) || a.fechaLimite.localeCompare(b.fechaLimite))
  }, [tareas, filtro, hoy])

  const delDia = useMemo(() => eventos.filter((e) => e.fecha.startsWith(hoy)).sort((a, b) => b.fecha.localeCompare(a.fecha)), [eventos, hoy])
  const activos = useMemo(() => clientes.filter((c) => c.estado === 'activo'), [clientes])
  const nombreDe = (id?: string) => usuarios.find((x) => x.id === id)?.nombre ?? 'Sin asignar'
  const clienteDe = (id?: string) => clientes.find((c) => c.id === id)
  const veComercial = puedeVer(u.rol, NAV.find((i) => i.to === '/comercial')!)
  const responsables = usuarios.filter((x) => ['asesora', 'consultor', 'analista', 'comercial'].includes(x.rol))
  const lista = verTodas ? filtradas : filtradas.slice(0, 8)

  return (
    <div>
      <PageHeader
        modulo={3}
        titulo="Seguimiento gerencial"
        descripcion="El avance de lo que se delega, en el momento en que ocurre. Sirve para acompañar al equipo y quitar obstáculos a tiempo, no para vigilarlo."
        acciones={
          <>
            <Button icon={Mail} onClick={() => setResumen(true)}>
              Resumen semanal
            </Button>
            <Button variant="primary" icon={Plus} trailing={false} onClick={() => setAsignar(true)}>
              Asignar tarea
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Cumplimiento: panel protagonista */}
        <Card dark className="rise rise-1 lg:col-span-8" inner="relative overflow-hidden p-7 md:p-9">
          <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-mint/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-hivis/[0.06] blur-3xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="font-display text-[32px] leading-none font-semibold text-white">Cumplimiento del equipo</h2>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-white/55">
                Tareas realizadas frente a asignadas. Sale del mismo trabajo que cada asesora registra: nadie arma un informe aparte.
              </p>
            </div>
            <Segmented
              oscuro
              valor={ventana}
              onChange={setVentana}
              opciones={[
                { valor: 'semana', etiqueta: 'Esta semana' },
                { valor: 'mes', etiqueta: 'Este mes' },
              ]}
            />
          </div>

          <div className="relative mt-8 grid gap-8 md:grid-cols-[auto_1fr] md:items-end">
            <div>
              <div className="num flex items-start leading-[0.8] font-semibold text-white">
                <span className="text-[112px] md:text-[132px]">{pct(global.pct)}</span>
                <span className="mt-3 text-[44px] text-hivis">%</span>
              </div>
              <div className="mt-3 text-[14px] text-white/70">
                <span className="num text-[20px] font-semibold text-white">{global.realizadas}</span> de <span className="num text-[20px] font-semibold text-white">{global.asignadas}</span> tareas
              </div>
              <div className="mt-1 text-[12.5px] text-white/40">
                Del {fmtCorta(desde)} al {fmtCorta(hasta)}
              </div>
            </div>

            <ul className="flex flex-col gap-3">
              {porAsesora.map((a) => (
                <li key={a.usuario.id} className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.06]">
                  <div className="flex items-center gap-3">
                    <Avatar nombre={a.usuario.nombre} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14.5px] font-medium text-white">{a.usuario.nombre}</span>
                        <Semaforo estado={a.semaforo} size={9} />
                      </div>
                      <div className="text-[12px] text-white/45">{textoSem[a.semaforo]}</div>
                    </div>
                    <div className="hidden gap-1.5 sm:flex">
                      {a.vencidas > 0 && <Chip tono="bad" className="!bg-bad/20 !text-[#ff9a8f]">{a.vencidas} vencida{a.vencidas > 1 ? 's' : ''}</Chip>}
                      {a.porVencer > 0 && <Chip tono="warn" className="!bg-warn/20 !text-hivis">{a.porVencer} por vencer</Chip>}
                    </div>
                    <div className="w-[72px] text-right">
                      <div className="num text-[26px] leading-none font-semibold text-white">{pct(a.pct)}%</div>
                      <div className="mt-1 text-[11.5px] text-white/40">
                        {a.realizadas}/{a.asignadas}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className={cn('h-full origin-left rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]', a.semaforo === 'rojo' ? 'bg-bad' : a.semaforo === 'amarillo' ? 'bg-hivis' : 'bg-mint')}
                      style={{ transform: `scaleX(${a.pct})` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        {/* Alertas y resumen */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card className="rise rise-2" inner="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                <BellRing size={17} className="text-bad" /> Alertas
              </div>
              <span className="text-[12px] text-ink-mute">Hoy, {fmtCorta(hoy)}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-bad/[0.06] p-4">
                <div className="num text-[44px] leading-none font-semibold text-bad">{vencidas.length}</div>
                <div className="mt-1.5 text-[12.5px] font-medium text-ink-soft">tareas vencidas</div>
              </div>
              <div className="rounded-2xl bg-warn/[0.08] p-4">
                <div className="num text-[44px] leading-none font-semibold text-warn">{proximas.length}</div>
                <div className="mt-1.5 text-[12.5px] font-medium text-ink-soft">vencen en 2 días</div>
              </div>
            </div>
            <ul className="mt-4 flex flex-col divide-y divide-ink/[0.06]">
              {vencidas.slice(0, 3).map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <Avatar nombre={nombreDe(t.responsableId)} size={26} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] text-ink">{t.titulo}</div>
                    <div className="text-[12px] text-bad">{vence(t, hoy).texto}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-start gap-2.5 rounded-2xl bg-canvas/70 p-3 text-[12.5px] leading-snug text-ink-soft">
              <Building2 size={16} className="mt-0.5 shrink-0 text-petrol-3" />
              {sinActividad.length
                ? `${sinActividad.length} ${sinActividad.length === 1 ? 'cliente activo lleva' : 'clientes activos llevan'} más de 7 días sin actividad: ${sinActividad.map((c) => corto(c.nombre)).join(', ')}.`
                : 'Todos los clientes activos tuvieron actividad en los últimos 7 días.'}
            </div>
          </Card>

          <Card className="rise rise-3" inner="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-petrol text-hivis">
                <Mail size={19} />
              </div>
              <Proximamente>Envío por correo: próximamente</Proximamente>
            </div>
            <h3 className="mt-4 font-display text-[24px] leading-tight font-semibold text-petrol">Resumen semanal automático</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">Llega cada lunes a las 7:00 a. m. a Gerencia, armado con lo que el equipo registró. Nadie lo prepara.</p>
            <Button className="mt-4" size="sm" onClick={() => setResumen(true)} trailing={Send}>
              Ver cómo llega
            </Button>
          </Card>
        </div>

        {/* Lista de tareas */}
        <Card className="rise rise-3 lg:col-span-8" inner="p-0">
          <div className="flex flex-col gap-4 px-6 pt-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-[28px] leading-none font-semibold text-petrol">Tareas del equipo</h2>
              <p className="mt-1.5 text-[13px] text-ink-mute">Cada asesora actualiza el estado desde el celular, con evidencia cuando aplica.</p>
            </div>
          </div>
          <div className="px-6 pt-4">
            <Segmented
              valor={filtro}
              onChange={(v) => {
                setFiltro(v)
                setVerTodas(false)
              }}
              opciones={[
                { valor: 'todas', etiqueta: 'Todas', n: conteo.todas },
                { valor: 'vencida', etiqueta: 'Vencidas', n: conteo.vencida },
                { valor: 'pendiente', etiqueta: 'Pendientes', n: conteo.pendiente },
                { valor: 'en_proceso', etiqueta: 'En proceso', n: conteo.en_proceso },
                { valor: 'realizada', etiqueta: 'Realizadas', n: conteo.realizada },
              ]}
            />
          </div>
          {lista.length ? (
            <ul className="mt-3 divide-y divide-ink/[0.06] px-3 pb-3">
              {lista.map((t) => (
                <FilaTarea
                  key={t.id}
                  tarea={t}
                  hoy={hoy}
                  cliente={clienteDe(t.clienteId)?.nombre}
                  responsable={nombreDe(t.responsableId)}
                  responsables={responsables}
                  onReasignar={(id) => reasignar(t.id, id)}
                  onEstado={(e) => cambiarEstado(t.id, e)}
                />
              ))}
            </ul>
          ) : (
            <Empty icon={CheckCircle2} titulo="Nada en este filtro" texto="Cuando haya tareas en este estado aparecerán aquí." />
          )}
          {filtradas.length > 8 && (
            <div className="border-t border-ink/[0.06] px-6 py-3">
              <button onClick={() => setVerTodas(!verTodas)} className="text-[13px] font-medium text-petrol-3 hover:text-petrol">
                {verTodas ? 'Ver menos' : `Ver las ${filtradas.length} tareas`}
              </button>
            </div>
          )}
        </Card>

        {/* Actividad del día */}
        <Card className="rise rise-4 lg:col-span-4" inner="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[24px] leading-none font-semibold text-petrol">Actividad del día</h2>
            <span className="relative flex h-2.5 w-2.5">
              <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-hivis" />
            </span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-mute">
            {diaSemana(hoy)} {fmtFecha(hoy)}. Se actualiza con cada registro.
          </p>
          {delDia.length ? (
            <ol className="relative mt-5 flex flex-col gap-5 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-ink/10">
              {delDia.slice(0, 8).map((e) => (
                <li key={e.id} className="relative flex gap-3">
                  <span className="num relative z-[1] grid h-8 w-8 shrink-0 place-items-center rounded-full bg-petrol text-[13px] font-semibold text-hivis ring-4 ring-white" title={`Módulo ${e.modulo}`}>
                    {e.modulo}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <div className="text-[13.5px] leading-snug text-ink">
                      <span className="font-medium">{corto(nombreDe(e.usuarioId))}</span> {e.texto.charAt(0).toLowerCase() + e.texto.slice(1)}
                    </div>
                    <div className="mt-0.5 text-[12px] text-ink-mute">
                      {e.fecha.slice(11, 16)}
                      {e.clienteId && clienteDe(e.clienteId) ? `, ${corto(clienteDe(e.clienteId)!.nombre)}` : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <Empty icon={ClipboardList} titulo="Aún no hay registros hoy" texto="Lo que el equipo registre aparecerá aquí al momento." />
          )}
        </Card>

        {/* Vista por cliente */}
        <div className="rise rise-5 lg:col-span-12">
          <div className="mt-6 mb-4 flex items-end justify-between">
            <div>
              <h2 className="font-display text-[30px] leading-none font-semibold text-petrol">Vista por cliente</h2>
              <p className="mt-1.5 text-[13.5px] text-ink-mute">En qué va cada empresa y quién la atiende.</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activos.map((c) => {
              const suyas = tareas.filter((t) => t.clienteId === c.id)
              const abiertas = suyas.filter((t) => t.estado !== 'realizada').sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite))
              const mes = cumplimiento(suyas, `${periodo}-01`, hoy)
              const sem = semaforoDe(suyas, hoy)
              const inf = informes.find((i) => i.clienteId === c.id && i.periodo === periodo)
              const ultVisita = visitas.filter((v) => v.clienteId === c.id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]
              const dias = diasEntre(c.ultimoContacto, hoy)
              const cuerpo = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[15.5px] font-semibold text-ink">{c.nombre}</div>
                      <div className="text-[12.5px] text-ink-mute">
                        {c.sector}, {c.ciudad}
                      </div>
                    </div>
                    <Chip tono={tonoSem(sem)} dot>
                      {textoSem[sem]}
                    </Chip>
                  </div>
                  <div className="mt-5 flex items-end gap-4">
                    <div>
                      <div className="num text-[44px] leading-none font-semibold text-petrol">{pct(mes.pct)}%</div>
                      <div className="mt-1 text-[12px] text-ink-mute">
                        {mes.realizadas} de {mes.asignadas} tareas del mes
                      </div>
                    </div>
                    <div className="flex-1 pb-1.5">
                      <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                        <div className={cn('h-full origin-left rounded-full', sem === 'rojo' ? 'bg-bad' : sem === 'amarillo' ? 'bg-warn' : 'bg-ok')} style={{ transform: `scaleX(${mes.pct})` }} />
                      </div>
                    </div>
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-3 text-[12.5px]">
                    <div className="rounded-2xl bg-canvas/70 p-3">
                      <dt className="text-ink-mute">Próximo vencimiento</dt>
                      <dd className="mt-0.5 truncate font-medium text-ink">{abiertas[0] ? `${fmtCorta(abiertas[0].fechaLimite)}, ${abiertas[0].titulo}` : 'Nada pendiente'}</dd>
                    </div>
                    <div className="rounded-2xl bg-canvas/70 p-3">
                      <dt className="text-ink-mute">Informe de {nombrePeriodo(periodo).split(' ')[0]}</dt>
                      <dd className="mt-0.5 font-medium text-ink">{inf ? ETQ.etapa[inf.etapa] : 'No aplica'}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center gap-2.5 border-t border-ink/[0.06] pt-4">
                    <Avatar nombre={nombreDe(c.asesoraId)} size={28} />
                    <div className="min-w-0 flex-1 text-[12.5px]">
                      <div className="truncate font-medium text-ink">{nombreDe(c.asesoraId)}</div>
                      <div className="text-ink-mute">
                        {dias === 0 ? 'Actividad hoy' : `Última actividad hace ${dias} ${dias === 1 ? 'día' : 'días'}`}
                        {ultVisita ? `, visita de ${ETQ.tipoVisita[ultVisita.tipo].toLowerCase()}` : ''}
                      </div>
                    </div>
                    <span className="num text-[13px] text-ink-mute">{abiertas.length} abiertas</span>
                  </div>
                </>
              )
              return veComercial ? (
                <Link key={c.id} to={`/comercial/${c.id}`} className="block transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1">
                  <Card inner="p-5">{cuerpo}</Card>
                </Link>
              ) : (
                <Card key={c.id} inner="p-5">
                  {cuerpo}
                </Card>
              )
            })}
          </div>
        </div>
      </div>

      <ModalAsignar abierto={asignar} onCerrar={() => setAsignar(false)} responsables={responsables} />
      <ModalResumen abierto={resumen} onCerrar={() => setResumen(false)} />
    </div>
  )
}

/* ───────── Fila de tarea ───────── */

function FilaTarea({
  tarea: t,
  hoy,
  cliente,
  responsable,
  responsables,
  onReasignar,
  onEstado,
}: {
  tarea: Tarea
  hoy: string
  cliente?: string
  responsable: string
  responsables: Usuario[]
  onReasignar: (id: string) => void
  onEstado: (e: EstadoTarea) => void
}) {
  const v = vence(t, hoy)
  const vencida = esVencida(t, hoy)
  const sig = SIGUIENTE[t.estado]
  return (
    <li className="group flex flex-col gap-3 rounded-2xl px-3 py-3.5 transition-colors hover:bg-canvas/60 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className={cn(
            'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full',
            t.estado === 'realizada' ? 'bg-ok text-white' : vencida ? 'bg-bad/10 text-bad' : t.estado === 'en_proceso' ? 'bg-petrol-3/10 text-petrol-3' : 'bg-ink/[0.05] text-ink-mute',
          )}
        >
          {t.estado === 'realizada' ? <Check size={15} /> : vencida ? <AlarmClock size={15} /> : t.estado === 'en_proceso' ? <Play size={13} /> : <CalendarClock size={15} />}
        </span>
        <div className="min-w-0">
          <div className={cn('text-[14.5px] leading-snug', t.estado === 'realizada' ? 'text-ink-mute line-through decoration-ink/20' : 'text-ink')}>{t.titulo}</div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-mute">
            {cliente && <span className="truncate">{cliente}</span>}
            <Chip tono={v.tono} className="!py-0.5">
              {vencida ? 'Vencida. ' : ''}
              {v.texto}
            </Chip>
            <span className="hidden md:inline">{ORIGEN[t.origen]}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 pl-10 md:pl-0">
        <label className="flex items-center gap-2 rounded-full bg-white py-1 pr-1 pl-1 ring-1 ring-ink/10">
          <Avatar nombre={responsable} size={24} />
          <span className="sr-only">Responsable</span>
          <select value={t.responsableId} onChange={(e) => onReasignar(e.target.value)} className="max-w-[130px] cursor-pointer bg-transparent pr-1 text-[12.5px] text-ink outline-none">
            {responsables.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </label>
        <Button size="sm" variant={t.estado === 'en_proceso' ? 'primary' : 'secondary'} trailing={false} icon={t.estado === 'realizada' ? RotateCcw : t.estado === 'en_proceso' ? Check : Play} onClick={() => onEstado(sig.estado)}>
          {sig.etiqueta}
        </Button>
      </div>
    </li>
  )
}

/* ───────── Asignar tarea ───────── */

function ModalAsignar({ abierto, onCerrar, responsables }: { abierto: boolean; onCerrar: () => void; responsables: Usuario[] }) {
  const hoy = useApp((s) => s.hoy)
  const clientes = useApp((s) => s.clientes)
  const crearTarea = useApp((s) => s.crearTarea)
  const toast = useApp((s) => s.toast)
  const [titulo, setTitulo] = useState('')
  const [responsableId, setResponsable] = useState(responsables[0]?.id ?? '')
  const [clienteId, setCliente] = useState('')
  const [fecha, setFecha] = useState(sumarDias(hoy, 3))
  const activos = clientes.filter((c) => c.estado === 'activo')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!titulo.trim()) return
    crearTarea({ titulo: titulo.trim(), responsableId, clienteId: clienteId || undefined, fechaLimite: fecha, origen: 'gerencia' })
    toast({ titulo: 'Tarea asignada', detalle: `${responsables.find((r) => r.id === responsableId)?.nombre} la verá al abrir la app.`, tono: 'ok' })
    setTitulo('')
    onCerrar()
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Asignar tarea" descripcion="Con responsable, cliente y fecha límite. Aparece al instante en el celular de quien la recibe.">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <label>
          <span className="label">Qué hay que hacer</span>
          <input className="field" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Verificar señalización de la bodega 2" autoFocus required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Responsable</span>
            <select className="field" value={responsableId} onChange={(e) => setResponsable(e.target.value)}>
              {responsables.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}, {ETQ.rol[r.rol].toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Fecha límite</span>
            <input type="date" className="field" value={fecha} min={hoy} onChange={(e) => setFecha(e.target.value)} required />
          </label>
        </div>
        <label>
          <span className="label">Cliente</span>
          <select className="field" value={clienteId} onChange={(e) => setCliente(e.target.value)}>
            <option value="">Tarea interna, sin cliente</option>
            {activos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={!titulo.trim()}>
            Asignar tarea
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ───────── Resumen semanal ───────── */

function ModalResumen({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const tareas = useApp((s) => s.tareas)
  const usuarios = useApp((s) => s.usuarios)
  const clientes = useApp((s) => s.clientes)
  const informes = useApp((s) => s.informes)
  const visitas = useApp((s) => s.visitas)
  const hoy = useApp((s) => s.hoy)
  const periodo = useApp((s) => s.periodo)
  const desde = sumarDias(hoy, -6)
  const lunes = sumarDias(hoy, ((8 - new Date(`${hoy}T12:00:00`).getDay()) % 7) || 7)
  const asesoras = usuarios.filter((u) => u.rol === 'asesora')
  const filas = asesoras.map((a) => {
    const suyas = tareas.filter((t) => t.responsableId === a.id)
    return { a, ...cumplimiento(suyas, desde, hoy), sem: semaforoDe(suyas, hoy) }
  })
  const global = cumplimiento(tareas.filter((t) => asesoras.some((a) => a.id === t.responsableId)), desde, hoy)
  const vencidas = tareas.filter((t) => esVencida(t, hoy))
  const visitasSemana = visitas.filter((v) => v.fecha >= desde && v.fecha <= hoy).length
  const nuevos = clientes.filter((c) => c.estado === 'prospecto' && c.ultimoContacto >= desde).length
  const ciclo = informes.filter((i) => i.periodo === periodo)
  const gerente = usuarios.find((u) => u.rol === 'gerencia')

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Resumen semanal" descripcion="Así llegaría el correo a Gerencia. Se arma solo con lo registrado en la semana." ancho={640}>
      <div className="overflow-hidden rounded-[1.4rem] ring-1 ring-ink/10">
        <div className="flex flex-col gap-1 border-b border-ink/[0.07] bg-canvas/60 px-5 py-4 text-[13px]">
          <div className="flex justify-between gap-3">
            <span className="text-ink-mute">
              Para: <span className="text-ink">{gerente?.nombre}, Gerencia</span>
            </span>
            <Proximamente>Envío automático: próximamente</Proximamente>
          </div>
          <div className="text-ink-mute">
            Llega: <span className="text-ink capitalize">{diaSemana(lunes)} {fmtFecha(lunes)}, 7:00 a. m.</span>
          </div>
          <div className="font-medium text-ink">
            Asunto: Semana del {fmtCorta(desde)} al {fmtCorta(hoy)}: {pct(global.pct)} % de cumplimiento
          </div>
        </div>
        <div className="bg-white px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-hivis text-petrol">
              <span className="num text-[20px] font-bold">E</span>
            </div>
            <div className="font-display text-[22px] font-semibold text-petrol">Tu semana en Efectuando</div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { v: `${pct(global.pct)}%`, e: 'cumplimiento' },
              { v: vencidas.length, e: 'tareas vencidas' },
              { v: visitasSemana, e: 'visitas de campo' },
            ].map((x) => (
              <div key={x.e} className="rounded-2xl bg-canvas/70 p-3.5">
                <div className="num text-[32px] leading-none font-semibold text-petrol">{x.v}</div>
                <div className="mt-1 text-[12px] text-ink-soft">{x.e}</div>
              </div>
            ))}
          </div>
          <h4 className="mt-6 text-[13px] font-semibold text-ink">Por asesora</h4>
          <ul className="mt-2 divide-y divide-ink/[0.06] text-[13.5px]">
            {filas.map((f) => (
              <li key={f.a.id} className="flex items-center gap-3 py-2.5">
                <Semaforo estado={f.sem} size={8} />
                <span className="flex-1 text-ink">{f.a.nombre}</span>
                <span className="num text-[16px] text-ink">
                  {f.realizadas}/{f.asignadas}
                </span>
                <span className="num w-12 text-right text-[16px] font-semibold text-petrol">{pct(f.pct)}%</span>
              </li>
            ))}
          </ul>
          <h4 className="mt-5 text-[13px] font-semibold text-ink">Requieren atención</h4>
          <ul className="mt-2 flex flex-col gap-1.5 text-[13.5px] text-ink-soft">
            {vencidas.slice(0, 4).map((t) => (
              <li key={t.id} className="flex gap-2">
                <AlarmClock size={15} className="mt-0.5 shrink-0 text-bad" />
                <span>
                  {t.titulo}, {usuarios.find((u) => u.id === t.responsableId)?.nombre} ({vence(t, hoy).texto.toLowerCase()})
                </span>
              </li>
            ))}
            {!vencidas.length && <li>No hay tareas vencidas. El equipo está al día.</li>}
          </ul>
          <h4 className="mt-5 text-[13px] font-semibold text-ink">Informes de {nombrePeriodo(periodo)}</h4>
          <ul className="mt-2 flex flex-col gap-1.5 text-[13.5px] text-ink-soft">
            {ciclo.map((i) => (
              <li key={i.id} className="flex items-center gap-2">
                <MapPin size={14} className="text-petrol-3" />
                {clientes.find((c) => c.id === i.clienteId)?.nombre}: {ETQ.etapa[i.etapa].toLowerCase()}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[13.5px] text-ink-soft">
            {nuevos} {nuevos === 1 ? 'prospecto nuevo' : 'prospectos nuevos'} esta semana.
          </p>
        </div>
      </div>
    </Modal>
  )
}

/* ───────── Vista de la asesora: mis tareas ───────── */

function MisTareas({ usuario }: { usuario: Usuario }) {
  const navegar = useNavigate()
  const tareas = useApp((s) => s.tareas)
  const clientes = useApp((s) => s.clientes)
  const visitas = useApp((s) => s.visitas)
  const hoy = useApp((s) => s.hoy)
  const cambiarEstado = useApp((s) => s.cambiarEstadoTarea)

  const mias = useMemo(() => tareas.filter((t) => t.responsableId === usuario.id), [tareas, usuario.id])
  const sem = semaforoDe(mias, hoy)
  const semana = cumplimiento(mias, sumarDias(hoy, -6), hoy)
  const grupos = useMemo(() => {
    const abiertas = mias.filter((t) => t.estado !== 'realizada').sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite))
    return [
      { id: 'vencidas', titulo: 'Vencidas', nota: 'Ponte al día o avisa si necesitas apoyo.', xs: abiertas.filter((t) => esVencida(t, hoy)) },
      { id: 'pronto', titulo: 'Hoy y los próximos 3 días', nota: '', xs: abiertas.filter((t) => !esVencida(t, hoy) && t.fechaLimite <= sumarDias(hoy, 3)) },
      { id: 'despues', titulo: 'Más adelante', nota: '', xs: abiertas.filter((t) => t.fechaLimite > sumarDias(hoy, 3)) },
      {
        id: 'hechas',
        titulo: 'Realizadas esta semana',
        nota: '',
        xs: mias.filter((t) => t.estado === 'realizada' && (t.realizadaEn ?? '') >= sumarDias(hoy, -6)).sort((a, b) => (b.realizadaEn ?? '').localeCompare(a.realizadaEn ?? '')),
      },
    ].filter((g) => g.xs.length)
  }, [mias, hoy])
  const compromisos = mias.filter((t) => t.origen === 'compromiso' && t.estado !== 'realizada')
  const misVisitas = visitas.filter((v) => v.usuarioId === usuario.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3)
  const agenda = clientes.filter((c) => c.asesoraId === usuario.id && c.proximoPaso).sort((a, b) => a.proximoPaso!.fecha.localeCompare(b.proximoPaso!.fecha))
  const nombreCliente = (id?: string) => clientes.find((c) => c.id === id)?.nombre
  const nombre = usuario.nombre.split(' ')[0]

  return (
    <div>
      <PageHeader
        modulo={3}
        titulo="Mis tareas"
        descripcion={`${nombre}, esto es lo que tienes para hoy y los próximos días. Lo que marques aquí lo ve gerencia al instante: no tienes que hacer un informe aparte.`}
        acciones={
          <Button variant="primary" icon={ClipboardList} trailing={false} onClick={() => navegar('/bitacora/nueva')}>
            Registrar visita
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
        {/* Marco de celular */}
        <div className="rise rise-1 mx-auto w-full max-w-[440px]">
          <div className="rounded-[2.8rem] bg-petrol p-2.5 shadow-[0_40px_80px_-40px_rgba(7,26,69,.8),0_0_0_1px_rgba(255,255,255,.06)_inset]">
            <div className="overflow-hidden rounded-[calc(2.8rem-0.625rem)] bg-canvas">
              <div className="bg-petrol-2 px-6 pt-5 pb-6 text-white">
                <div className="mx-auto mb-4 h-1.5 w-20 rounded-full bg-white/15" />
                <div className="text-[12.5px] text-white/50 capitalize">
                  {diaSemana(hoy)} {fmtFecha(hoy)}
                </div>
                <div className="mt-1 font-display text-[30px] leading-tight font-semibold">Hola, {nombre}</div>
                <div className="mt-4 flex items-center gap-4">
                  <div className="num text-[54px] leading-none font-semibold">
                    {pct(semana.pct)}
                    <span className="text-[26px] text-hivis">%</span>
                  </div>
                  <div className="text-[12.5px] leading-snug text-white/60">
                    {semana.realizadas} de {semana.asignadas} tareas de la semana
                    <div className="mt-1 flex items-center gap-1.5 text-white/80">
                      <Semaforo estado={sem} size={8} /> {textoSem[sem]}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-5 px-4 py-5">
                {grupos.length === 0 && <Empty icon={CheckCircle2} titulo="Sin tareas asignadas" texto="Cuando gerencia te asigne algo aparecerá aquí." />}
                {grupos.map((g) => (
                  <section key={g.id}>
                    <div className="mb-2 flex items-baseline justify-between px-1">
                      <h3 className={cn('text-[13px] font-semibold', g.id === 'vencidas' ? 'text-bad' : 'text-ink')}>{g.titulo}</h3>
                      <span className="num text-[14px] text-ink-mute">{g.xs.length}</span>
                    </div>
                    {g.nota && <p className="mb-2 px-1 text-[12px] text-ink-mute">{g.nota}</p>}
                    <ul className="flex flex-col gap-2.5">
                      {g.xs.map((t) => {
                        const v = vence(t, hoy)
                        const sig = SIGUIENTE[t.estado]
                        return (
                          <li key={t.id} className="rounded-[1.4rem] bg-white p-4 shadow-[0_0_0_1px_rgba(7,26,69,.05),0_12px_24px_-18px_rgba(7,26,69,.35)]">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className={cn('text-[15px] leading-snug font-medium', t.estado === 'realizada' ? 'text-ink-mute line-through decoration-ink/20' : 'text-ink')}>{t.titulo}</div>
                                <div className="mt-1 text-[12.5px] text-ink-mute">{nombreCliente(t.clienteId) ?? 'Tarea interna'}</div>
                              </div>
                              <Chip tono={t.estado === 'en_proceso' && !esVencida(t, hoy) ? 'info' : v.tono}>{t.estado === 'en_proceso' && !esVencida(t, hoy) ? 'En proceso' : v.texto}</Chip>
                            </div>
                            <div className="mt-1.5 text-[12px] text-ink-mute">{ORIGEN[t.origen]}</div>
                            <button
                              onClick={() => cambiarEstado(t.id, sig.estado)}
                              className={cn(
                                'mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14.5px] font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                                t.estado === 'pendiente' && 'bg-petrol/[0.06] text-petrol hover:bg-petrol/10',
                                t.estado === 'en_proceso' && 'bg-ok text-white shadow-[0_12px_24px_-14px_rgba(35,148,106,.9)] hover:brightness-105',
                                t.estado === 'realizada' && 'bg-transparent text-ink-mute ring-1 ring-ink/10 hover:text-ink',
                              )}
                            >
                              {t.estado === 'pendiente' ? <Play size={16} /> : t.estado === 'en_proceso' ? <Check size={17} /> : <RotateCcw size={15} />}
                              {sig.etiqueta}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Contexto del día */}
        <div className="flex flex-col gap-4">
          <Card dark className="rise rise-2" inner="relative overflow-hidden p-7">
            <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-mint/10 blur-3xl" />
            <div className="relative flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.07] text-mint">
                <HeartHandshake size={22} />
              </div>
              <div>
                <h2 className="font-display text-[26px] leading-tight font-semibold text-white">Así ve gerencia tu avance</h2>
                <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-white/60">
                  Tu semáforo está en <span className="font-medium text-white">{textoSem[sem].toLowerCase()}</span>. Se calcula solo con lo que marcas aquí y sirve para que gerencia te apoye a
                  tiempo, no para vigilarte. La ubicación solo se guarda al tomar una evidencia.
                </p>
              </div>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="rise rise-3" inner="p-6">
              <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                <AlarmClock size={17} className="text-warn" /> Compromisos pendientes
              </div>
              <p className="mt-1 text-[12.5px] text-ink-mute">Acordados con el cliente en tus visitas. Te recordamos antes de que venzan.</p>
              {compromisos.length ? (
                <ul className="mt-4 flex flex-col gap-3">
                  {compromisos.map((t) => (
                    <li key={t.id} className="flex items-start gap-3">
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', esVencida(t, hoy) ? 'bg-bad' : porVencer(t, hoy) ? 'bg-warn' : 'bg-ok')} />
                      <div className="min-w-0">
                        <div className="text-[13.5px] leading-snug text-ink">{t.titulo}</div>
                        <div className="text-[12px] text-ink-mute">
                          {nombreCliente(t.clienteId)}, {vence(t, hoy).texto.toLowerCase()}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[13.5px] text-ink-soft">No tienes compromisos abiertos.</p>
              )}
            </Card>

            <Card className="rise rise-4" inner="p-6">
              <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                <CalendarClock size={17} className="text-petrol-3" /> Tu agenda con clientes
              </div>
              <p className="mt-1 text-[12.5px] text-ink-mute">Próximos pasos de las empresas que atiendes.</p>
              {agenda.length ? (
                <ul className="mt-4 flex flex-col gap-3">
                  {agenda.map((c) => (
                    <li key={c.id} className="flex items-center gap-3">
                      <div className="grid w-12 shrink-0 place-items-center rounded-xl bg-canvas py-1.5 text-center">
                        <span className="num text-[20px] leading-none font-semibold text-petrol">{c.proximoPaso!.fecha.slice(8)}</span>
                        <span className="text-[10.5px] text-ink-mute">{fmtCorta(c.proximoPaso!.fecha).split(' ')[1]}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-medium text-ink">{c.proximoPaso!.texto}</div>
                        <div className="truncate text-[12px] text-ink-mute">{c.nombre}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[13.5px] text-ink-soft">Sin pasos agendados.</p>
              )}
            </Card>
          </div>

          <Card className="rise rise-5" inner="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                <ClipboardList size={17} className="text-petrol-3" /> Tus últimas visitas
              </div>
              <Link to="/bitacora" className="text-[13px] font-medium text-petrol-3 hover:text-petrol">
                Ver bitácora
              </Link>
            </div>
            {misVisitas.length ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-3">
                {misVisitas.map((v) => (
                  <li key={v.id}>
                    <Link to={`/bitacora/${v.id}`} className="block rounded-2xl bg-canvas/70 p-4 transition hover:bg-canvas">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-petrol-3">{ETQ.tipoVisita[v.tipo]}</span>
                        <Chip tono={v.estadoSync === 'pendiente' ? 'warn' : 'ok'} dot className="!py-0.5">
                          {v.estadoSync === 'pendiente' ? 'Por subir' : 'Sincronizada'}
                        </Chip>
                      </div>
                      <div className="mt-2 truncate text-[13.5px] font-medium text-ink">{nombreCliente(v.clienteId)}</div>
                      <div className="text-[12px] text-ink-mute">
                        {fmtCorta(v.fecha)}, {v.compromisos.length} compromisos
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[13.5px] text-ink-soft">Aún no registras visitas este mes.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
