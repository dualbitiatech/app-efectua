import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Briefcase, Camera, Check, ClipboardList, FileText, Gauge, Map, MapPin, WifiOff } from 'lucide-react'
import { esVencida, useApp, useUsuario } from '../store'
import { diaSemana, diasEntre, fmtCorta, fmtFecha, nombrePeriodo, sumarDias } from '../lib/core'
import type { EtapaInforme, Tarea } from '../types'
import { Card, Chip, cn, ETQ, type Icono } from '../components/ui'
import { NAV, puedeVer } from '../components/Layout'

const corto = (nombre: string) => nombre.replace(/\s+(S\.A\.S\.|S\.A\.|Ltda\.)$/, '')

function cumplimientoMes(ts: Tarea[], desde: string, hasta: string) {
  const cuenta = ts.filter(
    (t) => (t.fechaLimite >= desde && t.fechaLimite <= hasta) || (t.estado === 'realizada' && !!t.realizadaEn && t.realizadaEn >= desde && t.realizadaEn <= hasta),
  )
  return cuenta.length ? cuenta.filter((t) => t.estado === 'realizada').length / cuenta.length : 1
}

const CICLO: { etapa: EtapaInforme; dia: number; titulo: string; quien: string; hace: string }[] = [
  { etapa: 'registro', dia: 20, titulo: 'Registro', quien: 'Analistas y campo', hace: 'Todo el mes. Cierra el 20.' },
  { etapa: 'elaboracion', dia: 21, titulo: 'Elaboración', quien: 'Analista', hace: 'Se genera el informe y corre el validador.' },
  { etapa: 'revision', dia: 22, titulo: 'Revisión', quien: 'Coordinación', hace: 'Lista de chequeo; cada observación es una tarea.' },
  { etapa: 'aprobacion', dia: 23, titulo: 'Aprobación', quien: 'Gerencia', hace: 'Solo llega con todo cerrado.' },
  { etapa: 'radicado', dia: 24, titulo: 'Radicación', quien: 'Gerencia', hace: 'Se archiva la versión aprobada.' },
]
const ORDEN: EtapaInforme[] = CICLO.map((c) => c.etapa)

export default function Inicio() {
  const u = useUsuario()
  const visitas = useApp((s) => s.visitas)
  const actividades = useApp((s) => s.actividades)
  const historialContactos = useApp((s) => s.historialContactos)
  const tareas = useApp((s) => s.tareas)
  const clientes = useApp((s) => s.clientes)
  const informes = useApp((s) => s.informes)
  const usuarios = useApp((s) => s.usuarios)
  const hoy = useApp((s) => s.hoy)
  const periodo = useApp((s) => s.periodo)

  const hora = new Date().getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'
  const nombre = u.nombre.split(' ')[0]
  const mes = nombrePeriodo(periodo).split(' ')[0]

  const d = useMemo(() => {
    const ultima = [...visitas].sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`))[0]
    const asesoras = usuarios.filter((x) => x.rol === 'asesora').map((x) => x.id)
    const enGestion = ['prospecto', 'contactado', 'seguimiento', 'propuesta']
    return {
      ultima,
      pendientes: visitas.filter((v) => v.estadoSync === 'pendiente').length,
      visitasMes: visitas.filter((v) => v.fecha.startsWith(periodo)).length,
      desdeCampo: actividades.filter((a) => a.periodo === periodo && a.origen === 'bitacora').length,
      enFichas: historialContactos.filter((h) => h.canal === 'visita' && h.fecha.startsWith(periodo)).length,
      compromisos: tareas.filter((t) => t.origen === 'compromiso' && t.estado !== 'realizada').length,
      cumplimiento: cumplimientoMes(tareas.filter((t) => asesoras.includes(t.responsableId)), `${periodo}-01`, hoy),
      vencidas: tareas.filter((t) => esVencida(t, hoy)).length,
      atencion: clientes.filter((c) => enGestion.includes(c.estado) && diasEntre(c.ultimoContacto, hoy) > 7).length,
      prospectos: clientes.filter((c) => enGestion.includes(c.estado)).length,
      ciclo: informes.filter((i) => i.periodo === periodo),
    }
  }, [visitas, actividades, historialContactos, tareas, clientes, informes, usuarios, hoy, periodo])

  const clienteUltima = clientes.find((c) => c.id === d.ultima?.clienteId)
  const dia = Number(hoy.slice(8, 10))
  const idxHoy = dia <= 20 ? 0 : Math.min(4, dia - 20)
  const etapasCiclo = d.ciclo.map((i) => ORDEN.indexOf(i.etapa))
  const resumenEtapas = Object.entries(
    d.ciclo.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.etapa]: (acc[i.etapa] ?? 0) + 1 }), {}),
  )
    .map(([e, n]) => `${n} en ${ETQ.etapa[e as EtapaInforme].toLowerCase()}`)
    .join(', ')

  const destinos = [
    { n: d.desdeCampo, etiqueta: `registros de campo en los informes de ${mes}`, modulo: 4 },
    { n: d.enFichas, etiqueta: 'visitas ya anotadas en la ficha de cada cliente', modulo: 2 },
    { n: d.compromisos, etiqueta: 'compromisos que se volvieron tareas con fecha', modulo: 1 },
    { n: `${Math.round(d.cumplimiento * 100)}%`, etiqueta: 'de cumplimiento del mes en el tablero de gerencia', modulo: 3 },
  ]

  const modulos: { to: string; icon: Icono; titulo: string; texto: string; cifra: string | number; etiqueta: string; alerta?: boolean }[] = [
    {
      to: '/bitacora', icon: ClipboardList, titulo: 'Bitácora de campo', texto: 'Visitas, evidencias y compromisos, con o sin señal.',
      cifra: d.pendientes, etiqueta: d.pendientes === 1 ? 'visita guardada sin señal, por subir' : 'visitas guardadas sin señal, por subir', alerta: d.pendientes > 0,
    },
    {
      to: '/comercial', icon: Briefcase, titulo: 'Gestión comercial', texto: 'Clientes y prospectos en una sola base, con sus próximos pasos.',
      cifra: d.atencion, etiqueta: `de ${d.prospectos} prospectos llevan más de 7 días sin contacto`, alerta: d.atencion > 0,
    },
    {
      to: '/gerencial', icon: Gauge, titulo: 'Seguimiento gerencial', texto: 'El avance de lo que se delega, en el momento en que ocurre.',
      cifra: d.vencidas, etiqueta: d.vencidas === 1 ? 'tarea vencida para acompañar hoy' : 'tareas vencidas para acompañar hoy', alerta: d.vencidas > 0,
    },
    {
      to: '/informes', icon: FileText, titulo: 'Informes mensuales', texto: 'Generados desde los datos del mes y validados antes de revisión.',
      cifra: d.ciclo.length, etiqueta: `informes de ${mes}: ${resumenEtapas || 'sin iniciar'}`,
    },
  ].filter((m) => {
    const item = NAV.find((i) => i.to === m.to)
    return item ? puedeVer(u.rol, item) : false
  })

  const spans = modulos.length === 4 ? ['md:col-span-7', 'md:col-span-5', 'md:col-span-5', 'md:col-span-7'] : modulos.length === 3 ? ['md:col-span-7', 'md:col-span-5', 'md:col-span-12'] : modulos.length === 2 ? ['md:col-span-6', 'md:col-span-6'] : ['md:col-span-12']

  return (
    <div>
      <style>{`@keyframes flujo-e { to { stroke-dashoffset: -28; } } .flujo-e { stroke-dasharray: 4 10; animation: flujo-e 1.6s linear infinite; }`}</style>

      {/* Hero: un registro, cuatro usos */}
      <Card dark className="rise" inner="relative overflow-hidden p-0">
        <div className="pointer-events-none absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-mint/[0.09] blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -bottom-40 h-[26rem] w-[26rem] rounded-full bg-hivis/[0.07] blur-3xl" />
        <div className="relative grid gap-10 p-7 md:p-10 2xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] 2xl:items-center 2xl:gap-12 xl:p-12">
          <div>
            <div className="text-[15px] text-white/55">
              {saludo}, {nombre}. Hoy es <span className="text-white/80">{diaSemana(hoy)} {fmtFecha(hoy)}</span>.
            </div>
            <h1 className="mt-5 font-display text-[56px] leading-[0.92] font-semibold tracking-[-0.02em] text-white md:text-[78px]">
              Un registro,
              <br />
              cuatro usos.
            </h1>
            <p className="mt-6 max-w-md text-[16px] leading-relaxed text-white/60">
              Una visita registrada en campo, aunque no haya señal, alimenta el informe del mes, la ficha del cliente, las tareas de los compromisos y el cumplimiento que ve gerencia. Nadie vuelve a
              digitar lo mismo.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <div className="num text-[44px] leading-none font-semibold text-white">{d.visitasMes}</div>
                <div className="mt-1.5 text-[13px] text-white/50">visitas registradas en {mes}</div>
              </div>
              <div>
                <div className="num text-[44px] leading-none font-semibold text-hivis">0</div>
                <div className="mt-1.5 text-[13px] text-white/50">veces que se digitó el mismo dato</div>
              </div>
            </div>
          </div>

          {/* Diagrama vivo */}
          <div className="grid items-center gap-4 md:grid-cols-[minmax(0,0.9fr)_64px_minmax(0,1.15fr)] md:gap-0">
            {d.ultima && (
              <div className="rounded-[1.6rem] bg-white/[0.06] p-1.5 ring-1 ring-white/10">
                <div className="rounded-[calc(1.6rem-0.375rem)] bg-petrol p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-white/45">Última visita de campo</span>
                    {d.ultima.estadoSync === 'pendiente' ? (
                      <Chip tono="hivis" className="!py-0.5">
                        <WifiOff size={12} /> Por subir
                      </Chip>
                    ) : (
                      <Chip tono="dark" dot className="!bg-mint/15 !py-0.5 !text-mint">
                        Sincronizada
                      </Chip>
                    )}
                  </div>
                  <div className="mt-3 font-display text-[26px] leading-tight font-semibold text-white">{ETQ.tipoVisita[d.ultima.tipo]}</div>
                  <div className="mt-0.5 text-[13.5px] text-white/65">{clienteUltima ? corto(clienteUltima.nombre) : ''}</div>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-white/50">
                    <span className="flex items-center gap-1.5">
                      <Camera size={13} /> {d.ultima.evidencias.length} {d.ultima.evidencias.length === 1 ? "evidencia" : "evidencias"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Check size={13} /> {d.ultima.compromisos.length} {d.ultima.compromisos.length === 1 ? "compromiso" : "compromisos"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={13} /> {fmtCorta(d.ultima.fecha)}, {d.ultima.hora}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <svg className="hidden h-[388px] w-full md:block" viewBox="0 0 64 388" preserveAspectRatio="none" aria-hidden="true">
              {[44, 144, 244, 344].map((y) => (
                <g key={y}>
                  <path d={`M0,194 C32,194 32,${y} 64,${y}`} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  <path d={`M0,194 C32,194 32,${y} 64,${y}`} fill="none" stroke="#f5a623" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="flujo-e" strokeLinecap="round" />
                </g>
              ))}
            </svg>

            <ul className="flex flex-col gap-3">
              {destinos.map((x, i) => (
                <li key={i} className="flex h-[88px] items-center gap-4 rounded-[1.4rem] bg-white/[0.05] px-5 ring-1 ring-white/[0.08]">
                  <div className="num w-[78px] shrink-0 text-[40px] leading-none font-semibold text-white">{x.n}</div>
                  <div className="min-w-0 flex-1 text-[13px] leading-snug text-white/65">{x.etiqueta}</div>
                  <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[0.08] text-[13px] font-semibold text-hivis" title={`Módulo ${x.modulo}`}>
                    {x.modulo}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* Accesos a los módulos */}
      {modulos.length > 0 && (
        <div className="mt-4 grid gap-4 md:grid-cols-12">
          {modulos.map((m, i) => {
            const n = NAV.find((x) => x.to === m.to)?.modulo
            return (
              <Link
                key={m.to}
                to={m.to}
                className={cn('group rise block transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1', spans[i], `rise-${Math.min(5, i + 1)}`)}
              >
                <Card className="h-full" inner="relative flex min-h-[232px] flex-col overflow-hidden p-7">
                  <span className="num pointer-events-none absolute -top-6 right-4 text-[168px] leading-none font-bold text-petrol/[0.045] transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-1">
                    {n}
                  </span>
                  <div className="relative flex items-center gap-3">
                    <span className="num grid h-8 w-8 place-items-center rounded-full bg-petrol text-[15px] font-semibold text-hivis">{n}</span>
                    <span className="text-[13px] font-medium text-ink-mute">Módulo {n}</span>
                  </div>
                  <h2 className="relative mt-5 font-display text-[32px] leading-none font-semibold text-petrol">{m.titulo}</h2>
                  <p className="relative mt-2 max-w-sm text-[14px] leading-relaxed text-ink-soft">{m.texto}</p>
                  <div className="relative mt-auto flex items-end justify-between gap-4 pt-6">
                    <div className="flex items-end gap-3">
                      <span className={cn('num text-[52px] leading-[0.85] font-semibold', m.alerta ? 'text-bad' : 'text-petrol')}>{m.cifra}</span>
                      <span className="max-w-[220px] pb-1 text-[13px] leading-snug text-ink-soft">{m.etiqueta}</span>
                    </div>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-petrol text-white transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                      <ArrowUpRight size={18} />
                    </span>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}

      {/* Ciclo de informes */}
      <Card className="rise rise-5 mt-4" inner="p-7 md:p-9">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-[34px] leading-none font-semibold text-petrol">Ciclo de informes de {mes}</h2>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink-soft">
              Fechas fijas, del 20 al 24. Si una etapa no se cumple en su fecha, la app avisa ese mismo día al responsable y a gerencia. Lo que se registre después del 20 entra igual y el informe se
              vuelve a generar completo.
            </p>
          </div>
          <Link to="/hoja-de-ruta" className="inline-flex items-center gap-2 text-[13.5px] font-medium text-petrol-3 hover:text-petrol">
            <Map size={16} /> Ver la hoja de ruta
          </Link>
        </div>

        <ol className="relative mt-9 grid gap-4 md:grid-cols-5 md:gap-3">
          <div className="pointer-events-none absolute top-[27px] right-[10%] left-[10%] hidden h-px bg-ink/10 md:block" />
          <div
            className="pointer-events-none absolute top-[27px] left-[10%] hidden h-px origin-left bg-ok transition-transform duration-1000 md:block"
            style={{ width: '80%', transform: `scaleX(${idxHoy / 4})` }}
          />
          {CICLO.map((c, i) => {
            const pasado = i < idxHoy
            const actual = i === idxHoy
            const aqui = d.ciclo.filter((inf) => inf.etapa === c.etapa)
            return (
              <li key={c.etapa} className="relative flex flex-row items-start gap-4 md:flex-col md:items-center md:text-center">
                <div
                  className={cn(
                    'num relative z-[1] grid h-14 w-14 shrink-0 place-items-center rounded-full text-[24px] font-semibold ring-[6px] ring-white',
                    actual ? 'bg-hivis text-petrol shadow-[0_12px_30px_-10px_rgba(245,166,35,.9)]' : pasado ? 'bg-ok text-white' : 'bg-canvas text-ink-mute',
                  )}
                >
                  {pasado ? <Check size={22} /> : c.dia}
                </div>
                <div className="md:mt-3">
                  <div className="flex items-center gap-2 md:justify-center">
                    <span className="text-[15px] font-semibold text-ink">{c.titulo}</span>
                    {actual && <Chip tono="hivis" className="!py-0.5">Hoy</Chip>}
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-ink-mute">
                    Día {c.dia}, {c.quien.toLowerCase()}
                  </div>
                  <div className="mt-1.5 text-[12.5px] leading-snug text-ink-soft">{c.hace}</div>
                  {aqui.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 md:justify-center">
                      {aqui.map((inf) => {
                        const idx = ORDEN.indexOf(inf.etapa)
                        const cli = clientes.find((x) => x.id === inf.clienteId)
                        return (
                          <Chip key={inf.id} tono={idx < idxHoy ? 'bad' : idx > idxHoy ? 'ok' : 'info'} dot>
                            {cli ? corto(cli.nombre) : 'Informe'}
                            {idx > idxHoy ? ', adelantado' : idx < idxHoy ? ', atrasado' : ''}
                          </Chip>
                        )
                      })}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        {etapasCiclo.length > 0 && (
          <p className="mt-7 border-t border-ink/[0.06] pt-5 text-[13px] text-ink-mute">
            Radicación prevista: {diaSemana(`${periodo}-24`)} {fmtFecha(`${periodo}-24`)}. {d.ciclo.length} informes en el ciclo; quedan {Math.max(0, diasEntre(hoy, `${periodo}-24`))} días.
            {sumarDias(hoy, 0) > `${periodo}-24` ? ' El ciclo ya cerró.' : ''}
          </p>
        )}
      </Card>
    </div>
  )
}
