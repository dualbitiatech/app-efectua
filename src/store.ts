import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as seed from './data/seed'
import { calcular, fmtFecha, sumarDias, textosBase, type Arreglo, type Calculo } from './lib/core'
import type {
  Actividad,
  Cliente,
  ContactoHistorial,
  DatosMes,
  EstadoCliente,
  EstadoTarea,
  EtapaInforme,
  Evento,
  Formato,
  HistoricoMes,
  Informe,
  Regla,
  Rol,
  Tarea,
  Usuario,
  Visita,
} from './types'

export interface Toast {
  id: string
  titulo: string
  detalle?: string
  tono?: 'ok' | 'info' | 'warn'
}

interface Datos {
  hoy: string
  periodo: string
  usuarioId: string
  sinSenal: boolean
  usuarios: Usuario[]
  clientes: Cliente[]
  historialContactos: ContactoHistorial[]
  formatos: Formato[]
  visitas: Visita[]
  tareas: Tarea[]
  actividades: Actividad[]
  datosMes: DatosMes[]
  historico: HistoricoMes[]
  informes: Informe[]
  reglas: Regla[]
  eventos: Evento[]
}

interface Acciones {
  toasts: Toast[]
  toast: (t: Omit<Toast, 'id'>) => void
  cerrarToast: (id: string) => void
  setUsuario: (id: string) => void
  setRol: (rol: Rol) => void
  setSinSenal: (v: boolean) => void
  reiniciar: () => void
  registrarVisita: (v: Visita) => void
  sincronizar: () => void
  moverCliente: (id: string, estado: EstadoCliente, asesoraId?: string) => void
  agregarContacto: (h: Omit<ContactoHistorial, 'id'>) => void
  prospectoDesdeWeb: () => string
  crearTarea: (t: Omit<Tarea, 'id' | 'creada' | 'estado'>) => void
  cambiarEstadoTarea: (id: string, estado: EstadoTarea) => void
  reasignarTarea: (id: string, responsableId: string) => void
  actualizarTexto: (informeId: string, seccion: string, texto: string) => void
  aplicarArreglo: (informeId: string, arreglo: Arreglo) => void
  regenerarBorrador: (informeId: string) => void
  agregarActividad: (a: Omit<Actividad, 'id'>) => void
  eliminarActividad: (id: string) => void
  avanzarEtapa: (informeId: string, etapa: EtapaInforme, nota: string) => void
  agregarObservacion: (informeId: string, texto: string, seccion?: string) => void
  cerrarObservacion: (informeId: string, obsId: string) => void
  convertirEnRegla: (informeId: string, obsId: string, regla: Pick<Regla, 'descripcion' | 'patron' | 'sugerencia'>) => void
  toggleChecklist: (informeId: string, clave: string) => void
  guardarFormato: (f: Formato) => void
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`

const inicial = (): Datos => ({
  hoy: seed.HOY,
  periodo: seed.PERIODO,
  usuarioId: 'u-marcela',
  sinSenal: false,
  usuarios: seed.usuarios,
  clientes: seed.clientes,
  historialContactos: seed.historialContactos,
  formatos: seed.formatos,
  visitas: seed.visitas,
  tareas: seed.tareas,
  actividades: seed.actividades,
  datosMes: seed.datosMes,
  historico: seed.historico,
  informes: seed.informes,
  reglas: seed.reglas,
  eventos: seed.eventos,
})

const TIPO_A_ACTIVIDAD: Partial<Record<Visita['tipo'], Actividad['tipo']>> = {
  inspeccion: 'inspeccion',
  capacitacion: 'capacitacion',
  auditoria: 'inspeccion',
}

const PROSPECTOS_WEB = [
  { nombre: 'Laboratorio Clínico Vida Sana', sector: 'Salud', ciudad: 'Cali', trabajadores: 26, contacto: 'Patricia Muñoz', cargo: 'Administradora', msg: 'Necesitamos ayuda con la autoevaluación de estándares mínimos.' },
  { nombre: 'Talleres Automotrices El Cruce', sector: 'Automotriz', ciudad: 'Palmira', trabajadores: 18, contacto: 'Fabio Lozano', cargo: 'Propietario', msg: 'Queremos implementar el SG-SST antes de fin de año.' },
  { nombre: 'Confecciones Alba', sector: 'Textil', ciudad: 'Jamundí', trabajadores: 55, contacto: 'Gloria Cárdenas', cargo: 'Gerente', msg: 'Nos pidieron el SG-SST para un contrato con una cadena.' },
]

export const useApp = create<Datos & Acciones>()(
  persist(
    (set, get) => {
      const evento = (modulo: Evento['modulo'], texto: string, clienteId?: string): Evento => ({
        id: uid('ev'),
        fecha: `${get().hoy}T${new Date().toTimeString().slice(0, 8)}`,
        usuarioId: get().usuarioId,
        modulo,
        texto,
        clienteId,
      })
      const conInforme = (id: string, fn: (i: Informe) => Informe) => set((s) => ({ informes: s.informes.map((i) => (i.id === id ? fn(i) : i)) }))

      return {
        ...inicial(),
        toasts: [],
        toast: (t) => {
          const id = uid('t')
          set((s) => ({ toasts: [...s.toasts, { ...t, id }] }))
          setTimeout(() => get().cerrarToast(id), 4200)
        },
        cerrarToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        setUsuario: (id) => set({ usuarioId: id }),
        setRol: (rol) => {
          const u = get().usuarios.find((x) => x.rol === rol)
          if (u) set({ usuarioId: u.id })
        },
        setSinSenal: (v) => {
          set({ sinSenal: v })
          if (!v && get().visitas.some((x) => x.estadoSync === 'pendiente')) setTimeout(() => { if (!get().sinSenal) get().sincronizar() }, 900)
        },
        reiniciar: () => {
          set({ ...inicial(), toasts: [] })
          get().toast({ titulo: 'Datos de ejemplo restaurados', tono: 'info' })
        },

        registrarVisita: (v) => {
          set((s) => ({ visitas: [{ ...v, estadoSync: 'pendiente' }, ...s.visitas], eventos: [evento(1, `Cerró una visita de ${v.tipo}${s.sinSenal ? ' sin señal' : ''}`, v.clienteId), ...s.eventos] }))
          if (get().sinSenal) get().toast({ titulo: 'Visita guardada en el celular', detalle: 'Se subirá sola cuando vuelva la señal.', tono: 'warn' })
          else setTimeout(() => { if (!get().sinSenal) get().sincronizar() }, 700)
        },

        sincronizar: () => {
          const s = get()
          const pendientes = s.visitas.filter((v) => v.estadoSync === 'pendiente')
          if (!pendientes.length) return
          const nuevasTareas: Tarea[] = []
          const nuevasActs: Actividad[] = []
          const nuevosContactos: ContactoHistorial[] = []
          for (const v of pendientes) {
            const cli = s.clientes.find((c) => c.id === v.clienteId)
            for (const k of v.compromisos) {
              nuevasTareas.push({
                id: uid('t'), titulo: k.texto, clienteId: v.clienteId, responsableId: cli?.asesoraId ?? v.usuarioId,
                fechaLimite: k.fecha, estado: 'pendiente', origen: 'compromiso', creada: s.hoy,
              })
            }
            const tipo = TIPO_A_ACTIVIDAD[v.tipo]
            if (tipo && v.fecha.slice(0, 7) === s.periodo) {
              const formato = s.formatos.find((f) => f.tipo === v.tipo)
              nuevasActs.push({
                id: uid('a'), clienteId: v.clienteId, periodo: s.periodo, fecha: v.fecha, tipo,
                descripcion: formato ? formato.nombre : `Visita de ${v.tipo}`, origen: 'bitacora', visitaId: v.id,
                participantes: tipo === 'capacitacion' ? 10 : undefined,
              })
            }
            nuevosContactos.push({ id: uid('hc'), clienteId: v.clienteId, fecha: v.fecha, usuarioId: v.usuarioId, canal: 'visita', resumen: v.hallazgos || `Visita de ${v.tipo}` })
          }
          const ids = new Set(pendientes.map((v) => v.id))
          const clientesTocados = new Set(pendientes.map((v) => v.clienteId))
          set({
            visitas: s.visitas.map((v) => (ids.has(v.id) ? { ...v, estadoSync: 'sincronizada' } : v)),
            tareas: [...nuevasTareas, ...s.tareas],
            actividades: [...s.actividades, ...nuevasActs],
            historialContactos: [...nuevosContactos, ...s.historialContactos],
            clientes: s.clientes.map((c) => (clientesTocados.has(c.id) ? { ...c, ultimoContacto: s.hoy } : c)),
            eventos: [evento(1, `Sincronizó ${pendientes.length} ${pendientes.length === 1 ? 'visita' : 'visitas'}: ${nuevasTareas.length} tareas nuevas`), ...s.eventos],
          })
          get().toast({
            titulo: `${pendientes.length} ${pendientes.length === 1 ? 'visita sincronizada' : 'visitas sincronizadas'}`,
            detalle: `${nuevasTareas.length} compromisos pasaron a tareas · ${nuevasActs.length} registros entraron al informe del mes`,
            tono: 'ok',
          })
        },

        moverCliente: (id, estado, asesoraId) => {
          const s = get()
          const cli = s.clientes.find((c) => c.id === id)
          if (!cli) return
          const extra: Partial<Datos> = {}
          if (estado === 'activo' && cli.estado !== 'activo') {
            const resp = asesoraId ?? cli.asesoraId ?? 'u-laura'
            const base = [
              ['Evaluación inicial de estándares mínimos', 5],
              ['Levantar matriz de peligros', 12],
              ['Plan de trabajo anual del SG-SST', 20],
            ] as const
            extra.tareas = [
              ...base.map(([titulo, d]) => ({
                id: uid('t'), titulo, clienteId: id, responsableId: resp, fechaLimite: sumarDias(s.hoy, d),
                estado: 'pendiente' as const, origen: 'activacion' as const, creada: s.hoy,
              })),
              ...s.tareas,
            ]
            set({
              ...extra,
              clientes: s.clientes.map((c) => (c.id === id ? { ...c, estado, asesoraId: resp, ultimoContacto: s.hoy, servicios: c.servicios.length ? c.servicios : ['Diseño e implementación SG-SST'] } : c)),
              eventos: [evento(2, `Activó a ${cli.nombre} y le asignó asesora`, id), ...s.eventos],
            })
            const nombre = s.usuarios.find((u) => u.id === resp)?.nombre
            get().toast({ titulo: `${cli.nombre} es cliente activo`, detalle: `Se crearon 3 tareas iniciales para ${nombre}.`, tono: 'ok' })
            return
          }
          set({
            clientes: s.clientes.map((c) => (c.id === id ? { ...c, estado, ultimoContacto: s.hoy } : c)),
            eventos: [evento(2, `Movió a ${cli.nombre} a «${estado}»`, id), ...s.eventos],
          })
        },

        agregarContacto: (h) =>
          set((s) => ({
            historialContactos: [{ ...h, id: uid('hc') }, ...s.historialContactos],
            clientes: s.clientes.map((c) => (c.id === h.clienteId ? { ...c, ultimoContacto: h.fecha } : c)),
            eventos: [evento(2, 'Registró un contacto con el cliente', h.clienteId), ...s.eventos],
          })),

        prospectoDesdeWeb: () => {
          const s = get()
          const libre = PROSPECTOS_WEB.find((p) => !s.clientes.some((c) => c.nombre === p.nombre)) ?? PROSPECTOS_WEB[0]
          const id = uid('c')
          const cli: Cliente = {
            id, nombre: libre.nombre, nit: 'Por confirmar', sector: libre.sector, ciudad: libre.ciudad, trabajadores: libre.trabajadores,
            estado: 'prospecto', origen: 'web', ultimoContacto: s.hoy, servicios: [],
            contacto: { nombre: libre.contacto, cargo: libre.cargo, telefono: '300 000 0000', correo: 'contacto@ejemplo.co' },
            proximoPaso: { texto: 'Llamar en las próximas 24 horas', fecha: sumarDias(s.hoy, 1) },
          }
          set({
            clientes: [cli, ...s.clientes],
            historialContactos: [{ id: uid('hc'), clienteId: id, fecha: s.hoy, usuarioId: 'u-camilo', canal: 'web', resumen: `Formulario web: «${libre.msg}»` }, ...s.historialContactos],
            eventos: [evento(2, 'Entró un prospecto desde la página web', id), ...s.eventos],
          })
          get().toast({ titulo: 'Nuevo prospecto desde la página web', detalle: libre.nombre, tono: 'info' })
          return id
        },

        crearTarea: (t) =>
          set((s) => ({
            tareas: [{ ...t, id: uid('t'), creada: s.hoy, estado: 'pendiente' }, ...s.tareas],
            eventos: [evento(3, `Asignó «${t.titulo}»`, t.clienteId), ...s.eventos],
          })),

        cambiarEstadoTarea: (id, estado) => {
          const s = get()
          const t = s.tareas.find((x) => x.id === id)
          if (!t) return
          set({
            tareas: s.tareas.map((x) => (x.id === id ? { ...x, estado, realizadaEn: estado === 'realizada' ? s.hoy : undefined } : x)),
            eventos: [evento(3, `Marcó «${t.titulo}» como ${estado === 'realizada' ? 'realizada' : estado === 'en_proceso' ? 'en proceso' : 'pendiente'}`, t.clienteId), ...s.eventos],
          })
          if (estado === 'realizada') get().toast({ titulo: 'Tarea realizada', detalle: 'El tablero de gerencia ya refleja el avance.', tono: 'ok' })
        },

        reasignarTarea: (id, responsableId) => set((s) => ({ tareas: s.tareas.map((x) => (x.id === id ? { ...x, responsableId } : x)) })),

        actualizarTexto: (informeId, seccion, texto) => conInforme(informeId, (i) => ({ ...i, textos: { ...i.textos, [seccion]: texto } })),

        aplicarArreglo: (informeId, x) => {
          if (x.tipo === 'texto') conInforme(informeId, (i) => ({ ...i, textos: { ...i.textos, [x.seccion]: (i.textos[x.seccion] ?? '').replace(x.buscar, x.reemplazar) } }))
          if (x.tipo === 'actividad') set((s) => ({ actividades: s.actividades.map((a) => (a.id === x.actividadId ? { ...a, [x.campo]: x.valor } : a)) }))
        },

        regenerarBorrador: (informeId) => {
          const s = get()
          const inf = s.informes.find((i) => i.id === informeId)
          const cli = inf && s.clientes.find((c) => c.id === inf.clienteId)
          if (!inf || !cli) return
          const calc = calculoDe(s, inf.clienteId, inf.periodo)
          conInforme(informeId, (i) => ({ ...i, textos: textosBase(cli, calc), version: i.version + 1 }))
          get().toast({ titulo: 'Borrador regenerado con las cifras del mes', detalle: 'Ajusta la redacción; las cifras ya son las correctas.', tono: 'ok' })
        },

        agregarActividad: (a) =>
          set((s) => ({ actividades: [...s.actividades, { ...a, id: uid('a') }], eventos: [evento(4, `Registró «${a.descripcion}»`, a.clienteId), ...s.eventos] })),

        eliminarActividad: (id) => set((s) => ({ actividades: s.actividades.filter((a) => a.id !== id) })),

        avanzarEtapa: (informeId, etapa, nota) => {
          const s = get()
          conInforme(informeId, (i) => ({ ...i, etapa, version: i.version + 1, historial: [...i.historial, { fecha: s.hoy, etapa, usuarioId: s.usuarioId, nota }] }))
          const inf = s.informes.find((i) => i.id === informeId)
          set((st) => ({ eventos: [evento(4, nota, inf?.clienteId), ...st.eventos] }))
        },

        agregarObservacion: (informeId, texto, seccion) => {
          const s = get()
          const inf = s.informes.find((i) => i.id === informeId)
          if (!inf) return
          const tareaId = uid('t')
          set({
            tareas: [{ id: tareaId, titulo: texto, clienteId: inf.clienteId, responsableId: inf.analistaId, fechaLimite: sumarDias(s.hoy, 1), estado: 'pendiente', origen: 'observacion', creada: s.hoy }, ...s.tareas],
          })
          conInforme(informeId, (i) => ({
            ...i,
            observaciones: [...i.observaciones, { id: uid('o'), texto, seccion, autorId: s.usuarioId, estado: 'abierta', creada: s.hoy, tareaId }],
          }))
          get().toast({ titulo: 'Observación registrada', detalle: 'Quedó como tarea para la analista.', tono: 'info' })
        },

        cerrarObservacion: (informeId, obsId) => {
          const inf = get().informes.find((i) => i.id === informeId)
          const obs = inf?.observaciones.find((o) => o.id === obsId)
          conInforme(informeId, (i) => ({ ...i, observaciones: i.observaciones.map((o) => (o.id === obsId ? { ...o, estado: 'cerrada' } : o)) }))
          if (obs?.tareaId) set((s) => ({ tareas: s.tareas.map((t) => (t.id === obs.tareaId ? { ...t, estado: 'realizada', realizadaEn: s.hoy } : t)) }))
        },

        convertirEnRegla: (informeId, obsId, r) => {
          const s = get()
          const id = uid('r')
          const autor = s.usuarios.find((u) => u.id === s.usuarioId)
          set({ reglas: [...s.reglas, { ...r, id, origen: `${autor?.cargo ?? 'Revisión'}, ${fmtFecha(s.hoy)}`, creada: s.hoy }] })
          conInforme(informeId, (i) => ({ ...i, observaciones: i.observaciones.map((o) => (o.id === obsId ? { ...o, reglaId: id } : o)) }))
          get().toast({ titulo: 'Nueva regla del validador', detalle: 'Se revisará en todos los informes siguientes, de todos los clientes.', tono: 'ok' })
        },

        toggleChecklist: (informeId, clave) => conInforme(informeId, (i) => ({ ...i, checklistRevision: { ...i.checklistRevision, [clave]: !i.checklistRevision[clave] } })),

        guardarFormato: (f) => {
          set((s) => ({ formatos: s.formatos.map((x) => (x.id === f.id ? { ...f, actualizado: s.hoy } : x)) }))
          get().toast({ titulo: 'Formato guardado', detalle: 'Las próximas visitas usarán esta versión.', tono: 'ok' })
        },
      }
    },
    {
      name: 'efectuando-demo-v2',
      partialize: ({ toasts: _t, ...rest }) => {
        void _t
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as Partial<Datos>
      },
    },
  ),
)

/* ───────── Selectores ───────── */

export function calculoDe(s: Datos, clienteId: string, periodo: string): Calculo {
  const datos = s.datosMes.find((d) => d.clienteId === clienteId && d.periodo === periodo) ?? {
    clienteId, periodo, trabajadores: s.clientes.find((c) => c.id === clienteId)?.trabajadores ?? 0, diasProgramados: 0, diasCargados: 0, casosELNuevos: 0, casosELTotal: 0, atMortales: 0,
  }
  return calcular(clienteId, periodo, s.actividades, datos, s.historico, `${periodo}-20`)
}

export const esVencida = (t: Tarea, hoy: string) => t.estado !== 'realizada' && t.fechaLimite < hoy
export const porVencer = (t: Tarea, hoy: string) => t.estado !== 'realizada' && t.fechaLimite >= hoy && t.fechaLimite <= sumarDias(hoy, 2)

export type Semaforo = 'verde' | 'amarillo' | 'rojo'
export function semaforoDe(ts: Tarea[], hoy: string): Semaforo {
  if (ts.some((t) => esVencida(t, hoy))) return 'rojo'
  if (ts.some((t) => porVencer(t, hoy))) return 'amarillo'
  return 'verde'
}

export function useUsuario() {
  const id = useApp((s) => s.usuarioId)
  const usuarios = useApp((s) => s.usuarios)
  return usuarios.find((u) => u.id === id) ?? usuarios[0]
}
