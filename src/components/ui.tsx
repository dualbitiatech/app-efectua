import { useEffect, useRef, type ReactNode, type ComponentType, type ButtonHTMLAttributes } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { EstadoCliente, EstadoTarea, EtapaInforme, Rol, TipoActividad, TipoVisita } from '../types'

export const cn = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(' ')

export type Icono = ComponentType<{ className?: string; size?: number; strokeWidth?: number }>

/* ───────── Etiquetas en lenguaje de usuario ───────── */

export const ETQ = {
  rol: { gerencia: 'Gerencia', coordinacion: 'Coordinación', asesora: 'Asesora inhouse', consultor: 'Consultor', analista: 'Analista', comercial: 'Área comercial' } satisfies Record<Rol, string>,
  estadoCliente: {
    prospecto: 'Prospecto', contactado: 'Contactado', seguimiento: 'En seguimiento', propuesta: 'Propuesta enviada', activo: 'Cliente activo', inactivo: 'Inactivo',
  } satisfies Record<EstadoCliente, string>,
  tipoVisita: { auditoria: 'Auditoría', inspeccion: 'Inspección', capacitacion: 'Capacitación', seguimiento: 'Seguimiento' } satisfies Record<TipoVisita, string>,
  estadoTarea: { pendiente: 'Pendiente', en_proceso: 'En proceso', realizada: 'Realizada' } satisfies Record<EstadoTarea, string>,
  tipoActividad: {
    capacitacion: 'Capacitación', comite: 'Comité COPASST', inspeccion: 'Inspección', epp: 'Entrega de EPP', pausa_activa: 'Pausa activa',
    alto_riesgo: 'Tarea de alto riesgo', accidente: 'Accidente de trabajo', ausentismo: 'Ausentismo',
  } satisfies Record<TipoActividad, string>,
  etapa: { registro: 'Registro', elaboracion: 'Elaboración', revision: 'Revisión de Coordinación', aprobacion: 'Aprobación de Gerencia', radicado: 'Radicado' } satisfies Record<EtapaInforme, string>,
}

export const ESTADOS_CLIENTE: EstadoCliente[] = ['prospecto', 'contactado', 'seguimiento', 'propuesta', 'activo', 'inactivo']

/* ───────── Superficies ───────── */

/** Tarjeta de doble bisel: carcasa exterior y núcleo interior con radios concéntricos. */
export function Card({ children, className, inner, dark }: { children: ReactNode; className?: string; inner?: string; dark?: boolean }) {
  return (
    <div className={cn(dark ? 'shell-dark' : 'shell', className)}>
      <div className={cn(dark ? 'core-dark text-white' : 'core', 'h-full', inner ?? 'p-6')}>{children}</div>
    </div>
  )
}

export function PageHeader({ modulo, titulo, descripcion, acciones }: { modulo?: number; titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <header className="rise mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {modulo && (
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-petrol/[0.06] py-1 pr-3 pl-1 text-[12px] font-medium text-petrol-3">
            <span className="num grid h-5 w-5 place-items-center rounded-full bg-petrol text-[12px] font-semibold text-hivis">{modulo}</span>
            Módulo {modulo}
          </div>
        )}
        <h1 className="font-display text-[44px] leading-[0.95] font-semibold tracking-[-0.01em] text-petrol md:text-[56px]">{titulo}</h1>
        {descripcion && <p className="mt-3 max-w-xl text-[15.5px] leading-relaxed text-ink-soft">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </header>
  )
}

/* ───────── Botones ───────── */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'hivis' | 'danger' | 'dark'
  icon?: Icono
  trailing?: Icono | false
  size?: 'sm' | 'md'
}

export function Button({ variant = 'secondary', icon: Ic, trailing, size = 'md', className, children, ...rest }: BtnProps) {
  const Tr = trailing === undefined ? (variant === 'primary' || variant === 'hivis' ? ArrowUpRight : false) : trailing
  const estilos = {
    primary: 'bg-petrol text-white shadow-[0_10px_30px_-12px_rgba(7,26,69,.7)] hover:bg-petrol-2',
    hivis: 'bg-hivis text-petrol shadow-[0_10px_30px_-12px_rgba(245,166,35,.8)] hover:brightness-105',
    secondary: 'bg-white text-ink ring-1 ring-ink/10 hover:ring-ink/20',
    ghost: 'text-ink-soft hover:bg-ink/[0.05] hover:text-ink',
    danger: 'bg-bad text-white hover:brightness-110',
    dark: 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15',
  }[variant]
  const circulo = {
    primary: 'bg-white/12 text-hivis',
    hivis: 'bg-petrol/10',
    secondary: 'bg-ink/[0.05]',
    ghost: 'bg-ink/[0.05]',
    danger: 'bg-white/15',
    dark: 'bg-white/10',
  }[variant]
  return (
    <button
      {...rest}
      className={cn(
        'group inline-flex items-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-9 px-3.5 text-[13px]' : 'h-11 px-5 text-[14px]',
        Tr && (size === 'sm' ? 'pr-1' : 'pr-1.5'),
        estilos,
        className,
      )}
    >
      {Ic && <Ic size={size === 'sm' ? 15 : 17} />}
      {children}
      {Tr && (
        <span
          className={cn(
            'grid place-items-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px group-hover:scale-105',
            size === 'sm' ? 'h-7 w-7' : 'h-8 w-8',
            circulo,
          )}
        >
          <Tr size={size === 'sm' ? 14 : 16} />
        </span>
      )}
    </button>
  )
}

/* ───────── Indicadores pequeños ───────── */

export type Tono = 'ok' | 'warn' | 'bad' | 'info' | 'neutral' | 'dark' | 'hivis'

export function Chip({ tono = 'neutral', children, dot, className }: { tono?: Tono; children: ReactNode; dot?: boolean; className?: string }) {
  const t = {
    ok: 'bg-ok/10 text-ok',
    warn: 'bg-warn/12 text-[#9a6b00]',
    bad: 'bg-bad/10 text-bad',
    info: 'bg-petrol-3/10 text-petrol-3',
    neutral: 'bg-ink/[0.06] text-ink-soft',
    dark: 'bg-white/10 text-white/80',
    hivis: 'bg-hivis text-petrol',
  }[tono]
  const d = { ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad', info: 'bg-petrol-3', neutral: 'bg-ink-mute', dark: 'bg-white/60', hivis: 'bg-petrol' }[tono]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap', t, className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', d)} />}
      {children}
    </span>
  )
}

export function Semaforo({ estado, size = 10 }: { estado: 'verde' | 'amarillo' | 'rojo'; size?: number }) {
  const c = { verde: 'bg-ok shadow-[0_0_0_4px_rgba(35,148,106,.14)]', amarillo: 'bg-warn shadow-[0_0_0_4px_rgba(217,154,0,.16)]', rojo: 'bg-bad shadow-[0_0_0_4px_rgba(207,58,44,.14)]' }[estado]
  return <span role="img" aria-label={`Semáforo ${estado}`} className={cn('inline-block shrink-0 rounded-full', c)} style={{ width: size, height: size }} />
}

export function Avatar({ nombre, size = 32, className }: { nombre: string; size?: number; className?: string }) {
  const ini = nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  let h = 0
  for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) % 360
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(140deg, hsl(${(h % 60) + 160} 38% 34%), hsl(${(h % 60) + 190} 45% 22%))` }}
    >
      {ini}
    </span>
  )
}

export function Stat({ valor, etiqueta, sub, tono, grande }: { valor: ReactNode; etiqueta: string; sub?: ReactNode; tono?: 'ok' | 'warn' | 'bad'; grande?: boolean }) {
  const c = tono === 'ok' ? 'text-ok' : tono === 'warn' ? 'text-warn' : tono === 'bad' ? 'text-bad' : 'text-petrol'
  return (
    <div>
      <div className={cn('num leading-none font-semibold', grande ? 'text-[64px]' : 'text-[40px]', c)}>{valor}</div>
      <div className="mt-2 text-[13px] font-medium text-ink">{etiqueta}</div>
      {sub && <div className="mt-0.5 text-[12.5px] text-ink-mute">{sub}</div>}
    </div>
  )
}

export function Progress({ valor, tono = 'ok', className }: { valor: number; tono?: 'ok' | 'warn' | 'bad' | 'hivis'; className?: string }) {
  const c = { ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad', hivis: 'bg-hivis' }[tono]
  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-ink/[0.07]', className)}>
      <div className={cn('h-full origin-left rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]', c)} style={{ transform: `scaleX(${Math.max(0, Math.min(1, valor))})` }} />
    </div>
  )
}

/* ───────── Controles ───────── */

export function Segmented<T extends string>({ opciones, valor, onChange, oscuro }: { opciones: { valor: T; etiqueta: string; n?: number }[]; valor: T; onChange: (v: T) => void; oscuro?: boolean }) {
  return (
    <div className={cn('inline-flex flex-wrap rounded-full p-1', oscuro ? 'bg-white/[0.06] ring-1 ring-white/10' : 'bg-ink/[0.05] ring-1 ring-ink/5')}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          onClick={() => onChange(o.valor)}
          aria-pressed={valor === o.valor}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
            valor === o.valor
              ? 'bg-white text-petrol shadow-[0_4px_14px_-6px_rgba(7,26,69,.35)]'
              : oscuro ? 'text-white/60 hover:text-white' : 'text-ink-soft hover:text-ink',
          )}
        >
          {o.etiqueta}
          {o.n !== undefined && <span className={cn('num rounded-full px-1.5 text-[12px]', valor === o.valor ? 'bg-petrol/10' : 'bg-ink/10')}>{o.n}</span>}
        </button>
      ))}
    </div>
  )
}

export function Modal({ abierto, onCerrar, titulo, descripcion, children, ancho = 560 }: { abierto: boolean; onCerrar: () => void; titulo: string; descripcion?: string; children: ReactNode; ancho?: number }) {
  const caja = useRef<HTMLDivElement>(null)
  const cerrarRef = useRef(onCerrar)
  cerrarRef.current = onCerrar
  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement as HTMLElement | null
    if (!caja.current?.contains(document.activeElement)) caja.current?.focus()
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrarRef.current()
      if (e.key !== 'Tab' || !caja.current) return
      // Mantiene el foco dentro del diálogo
      const xs = caja.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      if (!xs.length) return
      const primero = xs[0]
      const ultimo = xs[xs.length - 1]
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
    }
    window.addEventListener('keydown', f)
    return () => {
      window.removeEventListener('keydown', f)
      previo?.focus?.()
    }
  }, [abierto])
  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={titulo}>
      <button aria-label="Cerrar" tabIndex={-1} className="absolute inset-0 bg-petrol/40 backdrop-blur-md" onClick={onCerrar} />
      <div ref={caja} tabIndex={-1} className="rise relative w-full outline-none" style={{ maxWidth: ancho }}>
        <Card inner="p-0 max-h-[88dvh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-2">
            <div>
              <h2 className="font-display text-[28px] leading-tight font-semibold text-petrol">{titulo}</h2>
              {descripcion && <p className="mt-1 text-[14px] text-ink-soft">{descripcion}</p>}
            </div>
            <button onClick={onCerrar} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/[0.05] text-ink-soft transition hover:bg-ink/10" aria-label="Cerrar">
              <X size={17} />
            </button>
          </div>
          <div className="px-7 pt-3 pb-7">{children}</div>
        </Card>
      </div>
    </div>
  )
}

export function Empty({ icon: Ic, titulo, texto, accion }: { icon: Icono; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-petrol/[0.06] text-petrol-3">
        <Ic size={24} />
      </div>
      <div className="font-display text-[22px] font-semibold text-petrol">{titulo}</div>
      {texto && <p className="mt-1 max-w-sm text-[14px] text-ink-soft">{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}

/** Inserta una gráfica SVG generada como texto (ver lib/charts.ts). */
export function Svg({ html, className }: { html: string; className?: string }) {
  return <div className={cn('[&>svg]:h-auto [&>svg]:w-full', className)} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Aviso de que la información es de ejemplo. */
export function MarcaEjemplo({ className }: { className?: string }) {
  return <Chip tono="hivis" className={className}>Datos de ejemplo</Chip>
}

/** Marca discreta para funciones previstas que aún no están conectadas. */
export function Proximamente({ children = 'Próximamente' }: { children?: ReactNode }) {
  return <Chip tono="info" className="!bg-petrol-3/[0.08]">{children}</Chip>
}
