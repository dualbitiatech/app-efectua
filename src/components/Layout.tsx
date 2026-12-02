import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FileText,
  Gauge,
  Info,
  LayoutGrid,
  Lock,
  Map,
  Menu,
  RotateCcw,
  TriangleAlert,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp, useUsuario } from '../store'
import { fmtFecha, diaSemana } from '../lib/core'
import type { Rol } from '../types'
import { Avatar, Card, cn, ETQ, type Icono } from './ui'

interface Item {
  to: string
  etiqueta: string
  icon: Icono
  modulo?: number
  roles: Rol[] | 'todos'
}

export const NAV: Item[] = [
  { to: '/', etiqueta: 'Inicio', icon: LayoutGrid, roles: 'todos' },
  { to: '/bitacora', etiqueta: 'Bitácora de campo', icon: ClipboardList, modulo: 1, roles: ['gerencia', 'coordinacion', 'asesora', 'consultor', 'analista'] },
  { to: '/comercial', etiqueta: 'Gestión comercial', icon: Briefcase, modulo: 2, roles: ['gerencia', 'comercial'] },
  { to: '/gerencial', etiqueta: 'Seguimiento gerencial', icon: Gauge, modulo: 3, roles: ['gerencia', 'coordinacion', 'asesora'] },
  { to: '/informes', etiqueta: 'Informes mensuales', icon: FileText, modulo: 4, roles: ['gerencia', 'coordinacion', 'analista'] },
  { to: '/formatos', etiqueta: 'Formatos de visita', icon: BookOpenCheck, roles: ['gerencia', 'coordinacion'] },
  { to: '/hoja-de-ruta', etiqueta: 'Hoja de ruta', icon: Map, roles: 'todos' },
]

export const puedeVer = (rol: Rol, item: Item) => item.roles === 'todos' || item.roles.includes(rol)

function Marca() {
  return (
    <div className="flex items-center gap-3.5 px-2">
      <img src={`${import.meta.env.BASE_URL}marca/logo-blanco.png`} alt="Efectuando Procesos HSEQ" className="h-11 w-auto drop-shadow-[0_6px_18px_rgba(245,166,35,.25)]" />
      <div className="leading-tight">
        <div className="font-display text-[20px] font-semibold text-white">Efectuando</div>
        <div className="text-[11.5px] tracking-[0.02em] text-white/55">Procesos HSEQ</div>
      </div>
    </div>
  )
}

function Navegacion({ onNavegar }: { onNavegar?: () => void }) {
  const u = useUsuario()
  const pendientes = useApp((s) => s.visitas.filter((v) => v.estadoSync === 'pendiente').length)
  const visibles = NAV.filter((i) => puedeVer(u.rol, i))
  const grupos = [
    { titulo: null, items: visibles.filter((i) => i.to === '/') },
    { titulo: 'Módulos', items: visibles.filter((i) => i.modulo) },
    { titulo: 'Configuración', items: visibles.filter((i) => !i.modulo && i.to !== '/') },
  ]
  return (
    <nav className="flex flex-col gap-6" aria-label="Navegación principal">
      {grupos.map((g, gi) =>
        g.items.length ? (
          <div key={gi}>
            {g.titulo && <div className="mb-2 px-3 text-[11.5px] font-medium text-white/35">{g.titulo}</div>}
            <ul className="flex flex-col gap-1">
              {g.items.map((i) => (
                <li key={i.to}>
                  <NavLink
                    to={i.to}
                    end={i.to === '/'}
                    onClick={onNavegar}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        isActive ? 'bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.06)]' : 'text-white/55 hover:bg-white/[0.04] hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute top-1/2 -left-[13px] h-6 w-1 -translate-y-1/2 rounded-r-full bg-hivis" />}
                        {i.modulo ? (
                          <span className={cn('num grid h-6 w-6 place-items-center rounded-full text-[13px] font-semibold transition', isActive ? 'bg-hivis text-petrol' : 'bg-white/[0.07] text-white/60')}>
                            {i.modulo}
                          </span>
                        ) : (
                          <i.icon size={18} className="mx-[3px]" />
                        )}
                        <span className="flex-1">{i.etiqueta}</span>
                        {i.to === '/bitacora' && pendientes > 0 && <span className="num rounded-full bg-hivis px-2 text-[12px] font-semibold text-petrol">{pendientes}</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </nav>
  )
}

function SelectorRol() {
  const u = useUsuario()
  const usuarios = useApp((s) => s.usuarios)
  const setUsuario = useApp((s) => s.setUsuario)
  return (
    <div className="shell-dark">
      <div className="core-dark p-3">
        <div className="flex items-center gap-3">
          <Avatar nombre={u.nombre} size={38} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-medium text-white">{u.nombre}</div>
            <div className="truncate text-[12px] text-white/50">{u.cargo}</div>
          </div>
        </div>
        <label className="mt-3 block">
          <span className="sr-only">Ver la app como</span>
          <select
            value={u.id}
            onChange={(e) => setUsuario(e.target.value)}
            className="w-full cursor-pointer rounded-xl bg-white/[0.06] px-3 py-2 text-[13px] text-white/85 ring-1 ring-white/10 outline-none focus:ring-hivis/60"
          >
            {usuarios.map((x) => (
              <option key={x.id} value={x.id} className="text-ink">
                {x.nombre} · {ETQ.rol[x.rol]}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 px-1 text-[11.5px] leading-snug text-white/40">Cambia de persona para ver lo que cada rol puede ver.</p>
      </div>
    </div>
  )
}

function BarraSuperior({ onMenu }: { onMenu: () => void }) {
  const hoy = useApp((s) => s.hoy)
  const sinSenal = useApp((s) => s.sinSenal)
  const setSinSenal = useApp((s) => s.setSinSenal)
  const reiniciar = useApp((s) => s.reiniciar)
  const pendientes = useApp((s) => s.visitas.filter((v) => v.estadoSync === 'pendiente').length)
  const sincronizar = useApp((s) => s.sincronizar)
  const dia = diaSemana(hoy)
  return (
    <div className="no-print sticky top-0 z-30 px-4 pt-4 md:px-8">
      <div className="flex items-center gap-2 rounded-full bg-white/70 p-1.5 shadow-[0_0_0_1px_rgba(7,26,69,.06),0_18px_40px_-24px_rgba(7,26,69,.35)] backdrop-blur-xl">
        <button onClick={onMenu} className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-ink/5 lg:hidden" aria-label="Abrir menú">
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] text-ink-soft">
          <span className="hidden sm:inline">Fecha de la demostración:</span>
          <span className="inline-block font-medium text-ink first-letter:uppercase">
            {dia} {fmtFecha(hoy)}
          </span>
        </div>
        <span className="hidden rounded-full bg-hivis/20 px-3 py-1 text-[12px] font-medium text-[#7a5600] md:inline">Datos de ejemplo</span>
        <div className="flex-1" />
        {pendientes > 0 && !sinSenal && (
          <button onClick={sincronizar} className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-[13px] text-petrol-3 hover:bg-petrol/5 sm:flex">
            <RotateCcw size={15} /> Sincronizar {pendientes}
          </button>
        )}
        <button
          onClick={() => setSinSenal(!sinSenal)}
          className={cn(
            'flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
            sinSenal ? 'bg-petrol text-white' : 'bg-ok/10 text-ok hover:bg-ok/15',
          )}
          aria-pressed={sinSenal}
          title="Simula la pérdida de señal en campo"
        >
          {sinSenal ? <WifiOff size={15} /> : <Wifi size={15} />}
          {sinSenal ? (
            <>
              Sin señal
              {pendientes > 0 && <span className="pulse-dot num rounded-full bg-hivis px-1.5 text-[12px] text-petrol">{pendientes} por subir</span>}
            </>
          ) : (
            'En línea'
          )}
        </button>
        <button onClick={reiniciar} className="grid h-9 w-9 place-items-center rounded-full text-ink-mute hover:bg-ink/5 hover:text-ink" title="Restaurar los datos de ejemplo" aria-label="Restaurar los datos de ejemplo">
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  )
}

function Toasts() {
  const toasts = useApp((s) => s.toasts)
  const cerrar = useApp((s) => s.cerrarToast)
  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => {
        const Ic = t.tono === 'warn' ? TriangleAlert : t.tono === 'info' ? Info : CheckCircle2
        return (
          <div key={t.id} className="rise pointer-events-auto rounded-[1.4rem] bg-petrol p-1.5 shadow-[0_24px_50px_-20px_rgba(7,26,69,.7)]">
            <div className="flex items-start gap-3 rounded-[calc(1.4rem-0.375rem)] bg-petrol-2 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.06)]">
              <Ic size={18} className={cn('mt-0.5 shrink-0', t.tono === 'warn' ? 'text-hivis' : t.tono === 'info' ? 'text-white/70' : 'text-mint')} />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-white">{t.titulo}</div>
                {t.detalle && <div className="mt-0.5 text-[12.5px] leading-snug text-white/60">{t.detalle}</div>}
              </div>
              <button onClick={() => cerrar(t.id)} className="text-white/40 hover:text-white" aria-label="Cerrar aviso">
                <X size={15} />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function SinAcceso() {
  const u = useUsuario()
  return (
    <div className="mx-auto mt-16 max-w-md">
      <Card inner="p-10 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-petrol/[0.06] text-petrol-3">
          <Lock size={24} />
        </div>
        <h1 className="font-display text-[30px] font-semibold text-petrol">Esta sección no es para tu rol</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">
          Como {ETQ.rol[u.rol].toLowerCase()}, {u.nombre} solo ve la información que le corresponde (Ley 1581 de 2012). Cambia de persona en el menú para revisar otra vista.
        </p>
      </Card>
    </div>
  )
}

export default function Layout() {
  const [menu, setMenu] = useState(false)
  const u = useUsuario()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const item = [...NAV].sort((a, b) => b.to.length - a.to.length).find((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to)))
  const permitido = !item || puedeVer(u.rol, item)

  return (
    <div className="grain min-h-[100dvh] lg:pl-[284px]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[284px] flex-col bg-[linear-gradient(180deg,#0b2160_0%,#071a45_45%,#051236_100%)] px-5 pt-7 pb-5 lg:flex">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-mint/10 blur-3xl" />
          <div className="absolute bottom-10 -right-24 h-64 w-64 rounded-full bg-hivis/[0.07] blur-3xl" />
        </div>
        <div className="relative flex h-full flex-col">
          <Marca />
          <div className="mt-10 flex-1 overflow-y-auto pr-1 [scrollbar-width:none]">
            <Navegacion />
          </div>
          <SelectorRol />
        </div>
      </aside>

      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-petrol/50 backdrop-blur-md" onClick={() => setMenu(false)} aria-label="Cerrar menú" />
          <aside className="rise absolute inset-y-0 left-0 flex w-[86vw] max-w-[320px] flex-col bg-petrol px-5 pt-6 pb-5">
            <Marca />
            <div className="mt-8 flex-1 overflow-y-auto">
              <Navegacion onNavegar={() => setMenu(false)} />
            </div>
            <SelectorRol />
          </aside>
        </div>
      )}

      <BarraSuperior onMenu={() => setMenu(true)} />
      <main className="relative z-[2] mx-auto max-w-[1360px] px-4 pt-8 pb-24 md:px-8 md:pt-10">{permitido ? <Outlet /> : <SinAcceso />}</main>
      <Toasts />
    </div>
  )
}
