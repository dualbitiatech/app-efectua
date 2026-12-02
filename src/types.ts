// Modelo de datos único: los cuatro módulos leen y escriben sobre estas entidades.

export type Rol = 'gerencia' | 'coordinacion' | 'asesora' | 'consultor' | 'analista' | 'comercial'

export interface Usuario {
  id: string
  nombre: string
  rol: Rol
  cargo: string
}

export type EstadoCliente = 'prospecto' | 'contactado' | 'seguimiento' | 'propuesta' | 'activo' | 'inactivo'

export interface Cliente {
  id: string
  nombre: string
  nit: string
  sector: string
  ciudad: string
  trabajadores: number
  estado: EstadoCliente
  origen: 'web' | 'referido' | 'directo' | 'prospeccion'
  contacto: { nombre: string; cargo: string; telefono: string; correo: string }
  servicios: string[]
  asesoraId?: string
  ultimoContacto: string // YYYY-MM-DD
  proximoPaso?: { texto: string; fecha: string }
  pilotoInforme?: boolean
}

export interface ContactoHistorial {
  id: string
  clienteId: string
  fecha: string
  usuarioId: string
  canal: 'llamada' | 'correo' | 'visita' | 'reunion' | 'web' | 'whatsapp'
  resumen: string
  pendiente?: string
}

export type TipoVisita = 'auditoria' | 'inspeccion' | 'capacitacion' | 'seguimiento'

export interface Formato {
  id: string
  tipo: TipoVisita
  nombre: string
  items: { id: string; texto: string }[]
  actualizado: string
}

export interface Evidencia {
  id: string
  itemId?: string
  dataUrl: string
  tomadaEn: string // ISO
  ubicacion?: { lat: number; lng: number }
}

export interface Compromiso {
  id: string
  texto: string
  responsable: string
  fecha: string
}

export interface Visita {
  id: string
  clienteId: string
  usuarioId: string
  tipo: TipoVisita
  fecha: string
  hora: string
  respuestas: { itemId: string; estado: 'cumple' | 'no_cumple' | 'na'; nota?: string }[]
  evidencias: Evidencia[]
  compromisos: Compromiso[]
  hallazgos: string
  firma?: string
  firmante?: string
  estadoSync: 'pendiente' | 'sincronizada'
}

export type EstadoTarea = 'pendiente' | 'en_proceso' | 'realizada'

export interface Tarea {
  id: string
  titulo: string
  clienteId?: string
  responsableId: string
  fechaLimite: string
  estado: EstadoTarea
  origen: 'gerencia' | 'compromiso' | 'activacion' | 'observacion' | 'comercial'
  creada: string
  realizadaEn?: string
  evidencia?: string
}

export type TipoActividad =
  | 'capacitacion'
  | 'comite'
  | 'inspeccion'
  | 'epp'
  | 'pausa_activa'
  | 'alto_riesgo'
  | 'accidente'
  | 'ausentismo'

export interface Actividad {
  id: string
  clienteId: string
  periodo: string // YYYY-MM al que se registra
  fecha: string // YYYY-MM-DD en que ocurrió
  tipo: TipoActividad
  descripcion: string
  participantes?: number
  dias?: number
  fechaActa?: string
  origen: 'manual' | 'bitacora'
  visitaId?: string
}

/** Datos del mes que no salen de actividades (base de cálculo Res. 0312/2019). */
export interface DatosMes {
  clienteId: string
  periodo: string
  trabajadores: number
  diasProgramados: number
  diasCargados: number
  casosELNuevos: number
  casosELTotal: number
  atMortales: number
}

/** Historia mensual consolidada (meses ya radicados) para tendencias. */
export interface HistoricoMes {
  clienteId: string
  periodo: string
  trabajadores: number
  accidentes: number
  diasIncapacidadAT: number
  diasAusencia: number
  diasProgramados: number
}

export type EtapaInforme = 'registro' | 'elaboracion' | 'revision' | 'aprobacion' | 'radicado'

export interface Observacion {
  id: string
  texto: string
  autorId: string
  seccion?: string
  estado: 'abierta' | 'cerrada'
  creada: string
  tareaId?: string
  reglaId?: string
}

export interface Informe {
  id: string
  clienteId: string
  periodo: string
  etapa: EtapaInforme
  analistaId: string
  textos: Record<string, string>
  observaciones: Observacion[]
  checklistRevision: Record<string, boolean>
  historial: { fecha: string; etapa: EtapaInforme; usuarioId: string; nota: string }[]
  version: number
}

export interface Regla {
  id: string
  descripcion: string
  patron: string // expresión regular (sin banderas), insensible a mayúsculas
  sugerencia?: string
  origen: string
  creada: string
}

export interface Evento {
  id: string
  fecha: string // ISO
  usuarioId: string
  modulo: 1 | 2 | 3 | 4
  texto: string
  clienteId?: string
}
