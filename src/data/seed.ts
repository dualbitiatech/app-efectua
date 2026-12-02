// DATOS DE EJEMPLO: empresas, NIT, personas y cifras son ficticios.
import type {
  Actividad,
  Cliente,
  ContactoHistorial,
  DatosMes,
  Evento,
  Formato,
  HistoricoMes,
  Informe,
  Regla,
  Tarea,
  Usuario,
  Visita,
} from '../types'
import { calcular, textosBase } from '../lib/core'

export const HOY = '2026-11-21'
export const PERIODO = '2026-11'

export const usuarios: Usuario[] = [
  { id: 'u-marcela', nombre: 'Marcela', rol: 'gerencia', cargo: 'Gerente general' },
  { id: 'u-jenny', nombre: 'Jenny', rol: 'coordinacion', cargo: 'Coordinadora SST' },
  { id: 'u-laura', nombre: 'Laura Gómez', rol: 'asesora', cargo: 'Asesora inhouse' },
  { id: 'u-diana', nombre: 'Diana Restrepo', rol: 'asesora', cargo: 'Asesora inhouse' },
  { id: 'u-sofia', nombre: 'Sofía Castaño', rol: 'asesora', cargo: 'Asesora inhouse' },
  { id: 'u-andres', nombre: 'Andrés Mejía', rol: 'consultor', cargo: 'Consultor de campo' },
  { id: 'u-paola', nombre: 'Paola Ríos', rol: 'analista', cargo: 'Analista SST' },
  { id: 'u-camilo', nombre: 'Camilo Torres', rol: 'comercial', cargo: 'Ejecutivo comercial' },
]

export const clientes: Cliente[] = [
  {
    id: 'c-andina', nombre: 'Constructora Andina del Valle S.A.S.', nit: '900.000.101-1', sector: 'Construcción', ciudad: 'Cali', trabajadores: 120,
    estado: 'activo', origen: 'referido', asesoraId: 'u-laura', ultimoContacto: '2026-11-19', pilotoInforme: true,
    contacto: { nombre: 'Ing. Ricardo Salazar', cargo: 'Director de obra', telefono: '300 000 0101', correo: 'r.salazar@ejemplo.co' },
    servicios: ['Diseño e implementación SG-SST', 'Informe mensual', 'Asesora inhouse', 'Inspecciones de alturas'],
    proximoPaso: { texto: 'Revisión trimestral del plan de trabajo', fecha: '2026-11-27' },
  },
  {
    id: 'c-ceiba', nombre: 'Alimentos La Ceiba S.A.S.', nit: '900.000.102-2', sector: 'Alimentos', ciudad: 'Palmira', trabajadores: 64,
    estado: 'activo', origen: 'web', asesoraId: 'u-diana', ultimoContacto: '2026-11-18', pilotoInforme: true,
    contacto: { nombre: 'Luisa Fernanda Ortiz', cargo: 'Jefe de talento humano', telefono: '300 000 0102', correo: 'l.ortiz@ejemplo.co' },
    servicios: ['Informe mensual', 'Asesora inhouse', 'Capacitaciones'],
    proximoPaso: { texto: 'Simulacro de evacuación', fecha: '2026-11-28' },
  },
  {
    id: 'c-cauca', nombre: 'Transportes Río Cauca Ltda.', nit: '900.000.103-3', sector: 'Transporte', ciudad: 'Yumbo', trabajadores: 85,
    estado: 'activo', origen: 'directo', asesoraId: 'u-sofia', ultimoContacto: '2026-11-17',
    contacto: { nombre: 'Hernán Vélez', cargo: 'Gerente de operaciones', telefono: '300 000 0103', correo: 'h.velez@ejemplo.co' },
    servicios: ['Plan estratégico de seguridad vial', 'Auditoría SG-SST'],
    proximoPaso: { texto: 'Entrega del informe de auditoría', fecha: '2026-11-25' },
  },
  {
    id: 'c-sonrisa', nombre: 'Clínica Dental Sonrisa Plena', nit: '900.000.104-4', sector: 'Salud', ciudad: 'Cali', trabajadores: 22,
    estado: 'seguimiento', origen: 'web', ultimoContacto: '2026-11-16',
    contacto: { nombre: 'Dra. Natalia Prado', cargo: 'Directora', telefono: '300 000 0104', correo: 'n.prado@ejemplo.co' },
    servicios: [], proximoPaso: { texto: 'Enviar cotización de evaluación inicial', fecha: '2026-11-23' },
  },
  {
    id: 'c-metal', nombre: 'Metalmecánica Industrial del Sur', nit: '900.000.105-5', sector: 'Manufactura', ciudad: 'Jamundí', trabajadores: 140,
    estado: 'propuesta', origen: 'referido', ultimoContacto: '2026-11-14',
    contacto: { nombre: 'Óscar Benítez', cargo: 'Gerente de planta', telefono: '300 000 0105', correo: 'o.benitez@ejemplo.co' },
    servicios: [], proximoPaso: { texto: 'Llamar para resolver dudas de la propuesta', fecha: '2026-11-22' },
  },
  {
    id: 'c-mirador', nombre: 'Hotel Mirador de los Andes', nit: '900.000.106-6', sector: 'Hotelería', ciudad: 'Cali', trabajadores: 48,
    estado: 'contactado', origen: 'prospeccion', ultimoContacto: '2026-11-10',
    contacto: { nombre: 'Catalina Rey', cargo: 'Administradora', telefono: '300 000 0106', correo: 'c.rey@ejemplo.co' },
    servicios: [],
  },
  {
    id: 'c-horizonte', nombre: 'Colegio Nuevo Horizonte', nit: '900.000.107-7', sector: 'Educación', ciudad: 'Palmira', trabajadores: 60,
    estado: 'prospecto', origen: 'prospeccion', ultimoContacto: '2026-11-06',
    contacto: { nombre: 'Rector (por confirmar)', cargo: 'Rectoría', telefono: '300 000 0107', correo: 'rectoria@ejemplo.co' },
    servicios: [],
  },
  {
    id: 'c-eden', nombre: 'Viveros El Edén', nit: '900.000.108-8', sector: 'Agrícola', ciudad: 'Candelaria', trabajadores: 30,
    estado: 'prospecto', origen: 'web', ultimoContacto: '2026-11-20',
    contacto: { nombre: 'Jorge Arango', cargo: 'Propietario', telefono: '300 000 0108', correo: 'j.arango@ejemplo.co' },
    servicios: [],
  },
  {
    id: 'c-trigo', nombre: 'Panificadora Trigo Dorado', nit: '900.000.109-9', sector: 'Alimentos', ciudad: 'Cali', trabajadores: 35,
    estado: 'seguimiento', origen: 'directo', ultimoContacto: '2026-11-12',
    contacto: { nombre: 'Marta Lucía Gil', cargo: 'Gerente', telefono: '300 000 0109', correo: 'm.gil@ejemplo.co' },
    servicios: [], proximoPaso: { texto: 'Visita de diagnóstico', fecha: '2026-11-26' },
  },
  {
    id: 'c-pacifico', nombre: 'Logística Pacífico Express', nit: '900.000.110-0', sector: 'Logística', ciudad: 'Buenaventura', trabajadores: 70,
    estado: 'inactivo', origen: 'directo', ultimoContacto: '2026-08-30',
    contacto: { nombre: 'Andrea Mosquera', cargo: 'Coordinadora HSE', telefono: '300 000 0110', correo: 'a.mosquera@ejemplo.co' },
    servicios: ['Auditoría SG-SST (finalizada)'],
  },
]

export const historialContactos: ContactoHistorial[] = [
  { id: 'hc1', clienteId: 'c-andina', fecha: '2026-11-19', usuarioId: 'u-andres', canal: 'visita', resumen: 'Inspección de herramientas eléctricas en obra. Se acordaron dos compromisos con el residente.' },
  { id: 'hc2', clienteId: 'c-andina', fecha: '2026-11-05', usuarioId: 'u-marcela', canal: 'reunion', resumen: 'Comité de seguimiento con el director de obra. Satisfecho con el servicio; pide reforzar alturas.', pendiente: 'Programar capacitación adicional de alturas' },
  { id: 'hc3', clienteId: 'c-ceiba', fecha: '2026-11-18', usuarioId: 'u-laura', canal: 'visita', resumen: 'Capacitación de manipulación segura de cargas con el turno de la mañana.' },
  { id: 'hc4', clienteId: 'c-sonrisa', fecha: '2026-11-16', usuarioId: 'u-camilo', canal: 'llamada', resumen: 'Interesada en la evaluación inicial de estándares mínimos. Pide cotización.', pendiente: 'Enviar cotización' },
  { id: 'hc5', clienteId: 'c-metal', fecha: '2026-11-14', usuarioId: 'u-marcela', canal: 'correo', resumen: 'Se envió la propuesta de implementación SG-SST para planta de 140 trabajadores.', pendiente: 'Resolver dudas sobre el cronograma' },
  { id: 'hc6', clienteId: 'c-mirador', fecha: '2026-11-10', usuarioId: 'u-camilo', canal: 'whatsapp', resumen: 'Primer contacto. Respondió que lo revisa con el dueño.' },
  { id: 'hc7', clienteId: 'c-horizonte', fecha: '2026-11-06', usuarioId: 'u-camilo', canal: 'correo', resumen: 'Correo de presentación enviado tras búsqueda por zona (Palmira).' },
  { id: 'hc8', clienteId: 'c-eden', fecha: '2026-11-20', usuarioId: 'u-camilo', canal: 'web', resumen: 'Llenó el formulario de la página web: necesita implementar el SG-SST antes de una auditoría de su cliente.' },
  { id: 'hc9', clienteId: 'c-trigo', fecha: '2026-11-12', usuarioId: 'u-camilo', canal: 'llamada', resumen: 'Acepta visita de diagnóstico sin costo.', pendiente: 'Agendar visita' },
  { id: 'hc10', clienteId: 'c-cauca', fecha: '2026-11-17', usuarioId: 'u-diana', canal: 'visita', resumen: 'Auditoría interna del SG-SST en la sede principal.' },
]

export const formatos: Formato[] = [
  {
    id: 'f-insp', tipo: 'inspeccion', nombre: 'Inspección de seguridad en obra', actualizado: '2026-10-02',
    items: [
      { id: 'i1', texto: 'Señalización y demarcación de áreas de trabajo' },
      { id: 'i2', texto: 'Andamios y plataformas con barandas y rodapiés' },
      { id: 'i3', texto: 'Extintores vigentes, señalizados y accesibles' },
      { id: 'i4', texto: 'Uso correcto de EPP por el personal' },
      { id: 'i5', texto: 'Herramientas eléctricas con guardas y cables en buen estado' },
      { id: 'i6', texto: 'Orden y aseo en frentes de trabajo' },
    ],
  },
  {
    id: 'f-aud', tipo: 'auditoria', nombre: 'Auditoría de estándares mínimos', actualizado: '2026-09-15',
    items: [
      { id: 'a1', texto: 'Política y objetivos del SG-SST firmados y divulgados' },
      { id: 'a2', texto: 'Matriz de peligros actualizada' },
      { id: 'a3', texto: 'Plan de trabajo anual con avance documentado' },
      { id: 'a4', texto: 'COPASST conformado y con actas al día' },
      { id: 'a5', texto: 'Plan de emergencias y brigada capacitada' },
    ],
  },
  {
    id: 'f-cap', tipo: 'capacitacion', nombre: 'Registro de capacitación', actualizado: '2026-08-20',
    items: [
      { id: 'k1', texto: 'Lista de asistencia firmada' },
      { id: 'k2', texto: 'Material entregado a los participantes' },
      { id: 'k3', texto: 'Evaluación de conocimientos aplicada' },
      { id: 'k4', texto: 'Registro fotográfico de la sesión' },
    ],
  },
  {
    id: 'f-seg', tipo: 'seguimiento', nombre: 'Seguimiento de compromisos', actualizado: '2026-10-28',
    items: [
      { id: 's1', texto: 'Compromisos de la visita anterior revisados' },
      { id: 's2', texto: 'Acciones correctivas con evidencia de cierre' },
      { id: 's3', texto: 'Nuevos hallazgos documentados' },
    ],
  },
]

/** Fotografía de ejemplo generada (no es una foto real). */
function fotoEjemplo(titulo: string, h: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='480'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${h},32%,38%)'/><stop offset='1' stop-color='hsl(${h + 30},38%,18%)'/></linearGradient></defs><rect width='640' height='480' fill='url(#g)'/><g fill='none' stroke='rgba(255,255,255,.18)' stroke-width='2'><path d='M0 360 L180 250 L320 320 L470 200 L640 290'/><rect x='420' y='70' width='150' height='110' rx='10'/></g><text x='32' y='430' fill='white' font-family='sans-serif' font-size='26' font-weight='600'>${titulo}</text><text x='32' y='462' fill='rgba(255,255,255,.7)' font-family='sans-serif' font-size='16'>Imagen de ejemplo</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const visitas: Visita[] = [
  {
    id: 'v1', clienteId: 'c-andina', usuarioId: 'u-andres', tipo: 'inspeccion', fecha: '2026-11-19', hora: '09:40', estadoSync: 'sincronizada',
    respuestas: [
      { itemId: 'i1', estado: 'cumple' }, { itemId: 'i2', estado: 'no_cumple', nota: 'Placa piso 4 sin baranda perimetral' },
      { itemId: 'i3', estado: 'no_cumple', nota: 'Extintor del almacén vencido' }, { itemId: 'i4', estado: 'cumple' },
      { itemId: 'i5', estado: 'cumple' }, { itemId: 'i6', estado: 'cumple' },
    ],
    evidencias: [
      { id: 'e1', itemId: 'i2', dataUrl: fotoEjemplo('Placa piso 4', 190), tomadaEn: '2026-11-19T09:52:00', ubicacion: { lat: 3.4372, lng: -76.5225 } },
      { id: 'e2', itemId: 'i3', dataUrl: fotoEjemplo('Extintor almacén', 12), tomadaEn: '2026-11-19T10:05:00', ubicacion: { lat: 3.4373, lng: -76.5221 } },
    ],
    compromisos: [
      { id: 'k1', texto: 'Instalar baranda perimetral en placa del piso 4', responsable: 'Ing. residente', fecha: '2026-11-26' },
      { id: 'k2', texto: 'Recargar el extintor del almacén', responsable: 'Almacenista', fecha: '2026-11-24' },
    ],
    hallazgos: 'Dos no conformidades: baranda faltante en placa del piso 4 y extintor vencido en el almacén. El personal usa sus EPP.',
    firmante: 'Ing. Ricardo Salazar',
  },
  {
    id: 'v2', clienteId: 'c-ceiba', usuarioId: 'u-laura', tipo: 'capacitacion', fecha: '2026-11-18', hora: '07:30', estadoSync: 'sincronizada',
    respuestas: [{ itemId: 'k1', estado: 'cumple' }, { itemId: 'k2', estado: 'cumple' }, { itemId: 'k3', estado: 'cumple' }, { itemId: 'k4', estado: 'cumple' }],
    evidencias: [{ id: 'e3', itemId: 'k4', dataUrl: fotoEjemplo('Capacitación turno A', 150), tomadaEn: '2026-11-18T08:10:00', ubicacion: { lat: 3.5394, lng: -76.3036 } }],
    compromisos: [], hallazgos: 'Sesión completa con el turno de la mañana. Evaluación aprobada por 14 de 15 participantes.', firmante: 'Luisa Fernanda Ortiz',
  },
  {
    id: 'v3', clienteId: 'c-cauca', usuarioId: 'u-diana', tipo: 'auditoria', fecha: '2026-11-17', hora: '14:00', estadoSync: 'sincronizada',
    respuestas: [{ itemId: 'a1', estado: 'cumple' }, { itemId: 'a2', estado: 'no_cumple', nota: 'Sin actualizar desde 2025' }, { itemId: 'a3', estado: 'cumple' }, { itemId: 'a4', estado: 'cumple' }, { itemId: 'a5', estado: 'na' }],
    evidencias: [], compromisos: [{ id: 'k3', texto: 'Actualizar la matriz de peligros de la sede principal', responsable: 'Coordinador HSE', fecha: '2026-11-30' }],
    hallazgos: 'Matriz de peligros desactualizada. Resto de estándares en cumplimiento.',
  },
  {
    id: 'v4', clienteId: 'c-andina', usuarioId: 'u-laura', tipo: 'seguimiento', fecha: '2026-11-12', hora: '11:15', estadoSync: 'sincronizada',
    respuestas: [{ itemId: 's1', estado: 'cumple' }, { itemId: 's2', estado: 'cumple' }, { itemId: 's3', estado: 'cumple' }],
    evidencias: [], compromisos: [], hallazgos: 'Compromisos de octubre cerrados con evidencia.',
  },
  {
    id: 'v5', clienteId: 'c-cauca', usuarioId: 'u-andres', tipo: 'inspeccion', fecha: '2026-11-21', hora: '06:50', estadoSync: 'pendiente',
    respuestas: [{ itemId: 'i1', estado: 'cumple' }, { itemId: 'i3', estado: 'cumple' }, { itemId: 'i4', estado: 'no_cumple', nota: 'Conductor sin chaleco reflectivo' }],
    evidencias: [{ id: 'e4', itemId: 'i4', dataUrl: fotoEjemplo('Patio de buses', 40), tomadaEn: '2026-11-21T07:02:00' }],
    compromisos: [{ id: 'k4', texto: 'Dotar de chalecos reflectivos a los conductores del turno de madrugada', responsable: 'Jefe de patio', fecha: '2026-11-25' }],
    hallazgos: 'Inspección de patio en la madrugada, sin señal en la zona. Un conductor sin chaleco.',
  },
]

const t = (
  id: string, titulo: string, responsableId: string, fechaLimite: string, estado: Tarea['estado'], clienteId?: string,
  origen: Tarea['origen'] = 'gerencia', realizadaEn?: string,
): Tarea => ({ id, titulo, responsableId, fechaLimite, estado, clienteId, origen, creada: '2026-11-03', realizadaEn })

export const tareas: Tarea[] = [
  t('t1', 'Actualizar matriz de peligros de la obra', 'u-laura', '2026-11-10', 'realizada', 'c-andina', 'gerencia', '2026-11-09'),
  t('t2', 'Investigar accidente del 13 de noviembre', 'u-laura', '2026-11-18', 'realizada', 'c-andina', 'gerencia', '2026-11-17'),
  t('t3', 'Programar capacitación adicional de alturas', 'u-laura', '2026-11-19', 'pendiente', 'c-andina'),
  t('t4', 'Revisar permisos de trabajo en caliente', 'u-laura', '2026-11-24', 'en_proceso', 'c-andina'),
  t('t5', 'Entregar cronograma de diciembre', 'u-laura', '2026-11-14', 'realizada', 'c-andina', 'gerencia', '2026-11-14'),
  t('t6', 'Cargar soportes de EPP del mes', 'u-laura', '2026-11-20', 'realizada', 'c-andina', 'gerencia', '2026-11-20'),
  t('t7', 'Simulacro de evacuación: plan y libreto', 'u-diana', '2026-11-22', 'pendiente', 'c-ceiba'),
  t('t8', 'Seguimiento a incapacidades de octubre', 'u-diana', '2026-11-18', 'pendiente', 'c-ceiba'),
  t('t9', 'Informe de auditoría interna', 'u-diana', '2026-11-28', 'en_proceso', 'c-cauca'),
  t('t10', 'Inducción a personal nuevo', 'u-diana', '2026-11-13', 'realizada', 'c-ceiba', 'gerencia', '2026-11-12'),
  t('t11', 'Revisar botiquines de la planta', 'u-diana', '2026-11-16', 'realizada', 'c-ceiba', 'gerencia', '2026-11-16'),
  t('t12', 'Plan estratégico de seguridad vial: avance', 'u-sofia', '2026-11-12', 'realizada', 'c-cauca', 'gerencia', '2026-11-11'),
  t('t13', 'Capacitación de manejo defensivo', 'u-sofia', '2026-11-15', 'realizada', 'c-cauca', 'gerencia', '2026-11-15'),
  t('t14', 'Inspección preoperacional de flota', 'u-sofia', '2026-11-19', 'realizada', 'c-cauca', 'gerencia', '2026-11-19'),
  t('t15', 'Cargar pruebas de alcoholimetría', 'u-sofia', '2026-11-20', 'realizada', 'c-cauca', 'gerencia', '2026-11-20'),
  t('t16', 'Reunión de cierre de mes con operaciones', 'u-sofia', '2026-11-30', 'pendiente', 'c-cauca'),
  t('t17', 'Instalar baranda perimetral en placa del piso 4', 'u-laura', '2026-11-26', 'pendiente', 'c-andina', 'compromiso'),
  t('t18', 'Recargar el extintor del almacén', 'u-laura', '2026-11-24', 'pendiente', 'c-andina', 'compromiso'),
  t('t19', 'Actualizar la matriz de peligros de la sede principal', 'u-sofia', '2026-11-30', 'pendiente', 'c-cauca', 'compromiso'),
  t('t20', 'Enviar cotización de evaluación inicial', 'u-camilo', '2026-11-23', 'pendiente', 'c-sonrisa', 'comercial'),
  t('t21', 'Incluir avance de la matriz de peligros en conclusiones', 'u-paola', '2026-11-23', 'pendiente', 'c-ceiba', 'observacion'),
]

const a = (
  id: string, clienteId: string, fecha: string, tipo: Actividad['tipo'], descripcion: string,
  extra: Partial<Actividad> = {},
): Actividad => ({ id, clienteId, periodo: PERIODO, fecha, tipo, descripcion, origen: 'manual', ...extra })

export const actividades: Actividad[] = [
  // Constructora Andina · noviembre 2026 (con errores típicos sembrados)
  a('a1', 'c-andina', '2026-11-04', 'capacitacion', 'Trabajo seguro en alturas', { participantes: 32 }),
  a('a2', 'c-andina', '2026-11-10', 'capacitacion', 'Uso y cuidado de EPP', { participantes: 28 }),
  a('a3', 'c-andina', '2026-11-13', 'capacitacion', 'Primeros auxilios básicos', { participantes: 20 }),
  a('a4', 'c-andina', '2026-11-18', 'capacitacion', 'Orden y aseo en obra', { participantes: 14 }),
  a('a5', 'c-andina', '2026-11-05', 'inspeccion', 'Andamios de la torre B'),
  a('a6', 'c-andina', '2026-11-12', 'inspeccion', 'Extintores y gabinetes'),
  a('a7', 'c-andina', '2026-11-19', 'inspeccion', 'Herramientas eléctricas', { origen: 'bitacora', visitaId: 'v1' }),
  a('a8', 'c-andina', '2025-11-08', 'inspeccion', 'Botiquines y camillas'),
  a('a9', 'c-andina', '2026-11-06', 'alto_riesgo', 'Trabajo en alturas en fachada norte'),
  a('a10', 'c-andina', '2026-11-11', 'alto_riesgo', 'Espacio confinado en tanque de reserva'),
  a('a11', 'c-andina', '2026-11-17', 'alto_riesgo', 'Trabajo en caliente en estructura metálica'),
  a('a12', 'c-andina', '2026-11-03', 'epp', 'Botas dieléctricas', { participantes: 25 }),
  a('a13', 'c-andina', '2026-11-14', 'epp', 'Arnés de cuerpo completo', { participantes: 12 }),
  a('a14', 'c-andina', '2026-11-12', 'comite', 'Reunión ordinaria del COPASST', { fechaActa: '2026-11-10' }),
  a('a15', 'c-andina', '2026-11-07', 'accidente', 'Golpe en mano con herramienta manual', { dias: 3 }),
  a('a16', 'c-andina', '2026-11-13', 'accidente', 'Caída a nivel en zona de acopio', { dias: 6 }),
  a('a17', 'c-andina', '2026-11-16', 'accidente', 'Esguince de tobillo al descender escalera', { dias: 5 }),
  a('a18', 'c-andina', '2026-11-09', 'ausentismo', 'Incapacidad por enfermedad general', { dias: 12 }),
  a('a19', 'c-andina', '2026-11-15', 'ausentismo', 'Incapacidad por enfermedad general', { dias: 8 }),
  a('a20', 'c-andina', '2026-11-18', 'ausentismo', 'Incapacidad por enfermedad general', { dias: 4 }),

  // Alimentos La Ceiba · noviembre 2026 (registro completo)
  a('b1', 'c-ceiba', '2026-11-06', 'capacitacion', 'Manipulación higiénica de alimentos', { participantes: 18 }),
  a('b2', 'c-ceiba', '2026-11-12', 'capacitacion', 'Riesgo químico en limpieza', { participantes: 15 }),
  a('b3', 'c-ceiba', '2026-11-18', 'capacitacion', 'Manipulación segura de cargas', { participantes: 12, origen: 'bitacora', visitaId: 'v2' }),
  a('b4', 'c-ceiba', '2026-11-09', 'inspeccion', 'Cuartos fríos y equipos de refrigeración'),
  a('b5', 'c-ceiba', '2026-11-16', 'inspeccion', 'Instalaciones eléctricas de la planta'),
  a('b6', 'c-ceiba', '2026-11-13', 'alto_riesgo', 'Mantenimiento de caldera'),
  a('b7', 'c-ceiba', '2026-11-04', 'epp', 'Guantes de nitrilo y tapabocas', { participantes: 64 }),
  a('b8', 'c-ceiba', '2026-11-03', 'pausa_activa', 'Pausa activa turno A', { participantes: 30 }),
  a('b9', 'c-ceiba', '2026-11-10', 'pausa_activa', 'Pausa activa turno B', { participantes: 28 }),
  a('b10', 'c-ceiba', '2026-11-17', 'pausa_activa', 'Pausa activa turno A', { participantes: 31 }),
  a('b11', 'c-ceiba', '2026-11-10', 'comite', 'Reunión ordinaria del COPASST', { fechaActa: '2026-11-11' }),
  a('b12', 'c-ceiba', '2026-11-05', 'accidente', 'Quemadura leve en área de cocción', { dias: 2 }),
  a('b13', 'c-ceiba', '2026-11-11', 'ausentismo', 'Incapacidad por enfermedad general', { dias: 5 }),
  a('b14', 'c-ceiba', '2026-11-19', 'ausentismo', 'Incapacidad por enfermedad general', { dias: 3 }),
]

export const datosMes: DatosMes[] = [
  { clienteId: 'c-andina', periodo: PERIODO, trabajadores: 120, diasProgramados: 2880, diasCargados: 0, casosELNuevos: 0, casosELTotal: 1, atMortales: 0 },
  { clienteId: 'c-ceiba', periodo: PERIODO, trabajadores: 64, diasProgramados: 1536, diasCargados: 0, casosELNuevos: 0, casosELTotal: 0, atMortales: 0 },
]

const hm = (clienteId: string, periodo: string, trabajadores: number, accidentes: number, diasIncapacidadAT: number, diasAusencia: number): HistoricoMes => ({
  clienteId, periodo, trabajadores, accidentes, diasIncapacidadAT, diasAusencia, diasProgramados: trabajadores * 24,
})

export const historico: HistoricoMes[] = [
  hm('c-andina', '2026-01', 110, 2, 9, 40), hm('c-andina', '2026-02', 112, 3, 14, 44), hm('c-andina', '2026-03', 115, 1, 4, 38),
  hm('c-andina', '2026-04', 118, 2, 10, 45), hm('c-andina', '2026-05', 118, 4, 21, 55), hm('c-andina', '2026-06', 120, 4, 18, 52),
  hm('c-andina', '2026-07', 120, 3, 11, 43), hm('c-andina', '2026-08', 120, 5, 25, 60), hm('c-andina', '2026-09', 120, 2, 6, 35),
  hm('c-andina', '2026-10', 120, 4, 16, 46),
  hm('c-ceiba', '2026-01', 60, 1, 3, 20), hm('c-ceiba', '2026-02', 60, 0, 0, 14), hm('c-ceiba', '2026-03', 62, 1, 4, 22),
  hm('c-ceiba', '2026-04', 62, 0, 0, 12), hm('c-ceiba', '2026-05', 62, 2, 7, 26), hm('c-ceiba', '2026-06', 64, 1, 3, 18),
  hm('c-ceiba', '2026-07', 64, 0, 0, 11), hm('c-ceiba', '2026-08', 64, 2, 6, 24), hm('c-ceiba', '2026-09', 64, 1, 2, 15),
  hm('c-ceiba', '2026-10', 64, 1, 4, 17),
]

export const reglas: Regla[] = [
  { id: 'r1', descripcion: 'No dejar marcadores de plantilla sin completar.', patron: '\\[(COMPLETAR|PENDIENTE)[^\\]]*\\]', origen: 'Coordinación, informe de agosto', creada: '2026-08-22' },
  { id: 'r2', descripcion: 'El sistema se escribe «SG-SST», con guion.', patron: '\\bSGSST\\b', sugerencia: 'SG-SST', origen: 'Gerencia, informe de septiembre', creada: '2026-09-23' },
  { id: 'r3', descripcion: 'El comité se llama COPASST; «COPASO» es la denominación derogada.', patron: '\\bCOPASO\\b', sugerencia: 'COPASST', origen: 'Coordinación, informe de septiembre', creada: '2026-09-22' },
  { id: 'r4', descripcion: 'El término normativo es «accidentes de trabajo», no «accidentes laborales».', patron: 'accidentes laborales', sugerencia: 'accidentes de trabajo', origen: 'Coordinación, informe de octubre', creada: '2026-10-22' },
]

// Borrador de noviembre de la Constructora: copiado del informe de octubre, con los errores típicos.
const textosAndina: Record<string, string> = {
  resumen:
    'Durante el mes de octubre de 2026 se ejecutaron las actividades del plan de trabajo anual del SGSST de Constructora Andina del Valle S.A.S. La frecuencia de accidentalidad fue de 3,3 y la obra completó 45 días sin accidentes. Se realizaron 4 capacitaciones con una cobertura del 78 % de los trabajadores.',
  indicadores:
    'En el periodo se presentaron 3 accidentes de trabajo, con una severidad de 11,7 días de incapacidad por cada 100 trabajadores. El ausentismo por causa médica fue de 1,3 %, frente a octubre, cuando se ubicó en 1,6 %. El detalle se presenta en la Tabla 9.',
  capacitaciones:
    'Se desarrollaron 4 capacitaciones: trabajo seguro en alturas, uso y cuidado de EPP, primeros auxilios básicos y orden y aseo en obra. [COMPLETAR: evaluación de eficacia]',
  inspecciones:
    'Se realizaron 4 inspecciones planeadas a andamios, extintores, herramientas eléctricas y botiquines, y se gestionaron 3 permisos para tareas de alto riesgo.',
  epp: 'Se registraron 2 entregas de elementos de protección personal, que cubrieron a 37 trabajadores: botas dieléctricas y arneses de cuerpo completo.',
  pausas: 'Las pausas activas se ejecutaron según el cronograma con buena participación de los frentes de obra.',
  comite: 'El COPASO se reunió el martes 12 de noviembre de 2026 y revisó los accidentes del periodo y el avance del plan de trabajo.',
  conclusiones:
    'Durante octubre se evidenció mejora en el orden y aseo de la obra. Se recomienda reforzar las inspecciones preoperacionales de herramientas y el programa de prevención de caídas.',
}

const ceiba = clientes.find((c) => c.id === 'c-ceiba')!
const calcCeiba = calcular('c-ceiba', PERIODO, actividades, datosMes[1], historico, `${PERIODO}-20`)

export const informes: Informe[] = [
  {
    id: 'inf-andina-11', clienteId: 'c-andina', periodo: PERIODO, etapa: 'elaboracion', analistaId: 'u-paola', textos: textosAndina,
    observaciones: [], checklistRevision: {}, version: 1,
    historial: [
      { fecha: '2026-11-20', etapa: 'registro', usuarioId: 'u-paola', nota: 'Registro del mes cerrado: 20 actividades' },
      { fecha: '2026-11-21', etapa: 'elaboracion', usuarioId: 'u-paola', nota: 'Borrador generado desde la plantilla' },
    ],
  },
  {
    id: 'inf-ceiba-11', clienteId: 'c-ceiba', periodo: PERIODO, etapa: 'revision', analistaId: 'u-paola', textos: textosBase(ceiba, calcCeiba),
    checklistRevision: { portada: true, cifras: true },
    observaciones: [
      { id: 'o1', texto: 'Incluir en conclusiones el avance de la matriz de peligros', autorId: 'u-jenny', seccion: 'conclusiones', estado: 'abierta', creada: '2026-11-21', tareaId: 't21' },
    ],
    version: 2,
    historial: [
      { fecha: '2026-11-20', etapa: 'registro', usuarioId: 'u-paola', nota: 'Registro del mes cerrado: 14 actividades' },
      { fecha: '2026-11-20', etapa: 'elaboracion', usuarioId: 'u-paola', nota: 'Informe generado y validado sin errores críticos' },
      { fecha: '2026-11-21', etapa: 'revision', usuarioId: 'u-paola', nota: 'Enviado a revisión de Coordinación' },
    ],
  },
  {
    id: 'inf-andina-10', clienteId: 'c-andina', periodo: '2026-10', etapa: 'radicado', analistaId: 'u-paola', textos: {}, checklistRevision: {}, version: 4,
    observaciones: [
      { id: 'o2', texto: 'El resumen menciona septiembre', autorId: 'u-jenny', estado: 'cerrada', creada: '2026-10-24' },
      { id: 'o3', texto: 'El ausentismo del texto no coincide con la gráfica', autorId: 'u-jenny', estado: 'cerrada', creada: '2026-10-24' },
      { id: 'o4', texto: 'Escribir «accidentes de trabajo», no «accidentes laborales»', autorId: 'u-jenny', estado: 'cerrada', creada: '2026-10-24', reglaId: 'r4' },
      { id: 'o5', texto: 'La Tabla 4 está vacía', autorId: 'u-marcela', estado: 'cerrada', creada: '2026-10-24' },
    ],
    historial: [
      { fecha: '2026-10-24', etapa: 'revision', usuarioId: 'u-jenny', nota: 'Llegó a revisión el mismo día de la radicación' },
      { fecha: '2026-10-24', etapa: 'radicado', usuarioId: 'u-marcela', nota: 'Radicado con 4 observaciones corregidas a última hora' },
    ],
  },
  {
    id: 'inf-ceiba-10', clienteId: 'c-ceiba', periodo: '2026-10', etapa: 'radicado', analistaId: 'u-paola', textos: {}, checklistRevision: {}, version: 3,
    observaciones: [
      { id: 'o6', texto: 'Fecha del acta anterior a la reunión', autorId: 'u-jenny', estado: 'cerrada', creada: '2026-10-24' },
      { id: 'o7', texto: 'Quedó un [COMPLETAR] en capacitaciones', autorId: 'u-jenny', estado: 'cerrada', creada: '2026-10-24' },
    ],
    historial: [
      { fecha: '2026-10-24', etapa: 'revision', usuarioId: 'u-jenny', nota: 'Llegó a revisión el mismo día de la radicación' },
      { fecha: '2026-10-24', etapa: 'radicado', usuarioId: 'u-marcela', nota: 'Radicado con 2 observaciones' },
    ],
  },
]

export const eventos: Evento[] = [
  { id: 'ev1', fecha: '2026-11-21T07:02:00', usuarioId: 'u-andres', modulo: 1, texto: 'Registró una inspección sin señal en el patio de buses', clienteId: 'c-cauca' },
  { id: 'ev2', fecha: '2026-11-21T08:15:00', usuarioId: 'u-paola', modulo: 4, texto: 'Generó el borrador del informe de noviembre', clienteId: 'c-andina' },
  { id: 'ev3', fecha: '2026-11-21T08:40:00', usuarioId: 'u-paola', modulo: 4, texto: 'Envió a revisión el informe de noviembre', clienteId: 'c-ceiba' },
  { id: 'ev4', fecha: '2026-11-21T09:05:00', usuarioId: 'u-jenny', modulo: 4, texto: 'Dejó 1 observación en la revisión', clienteId: 'c-ceiba' },
  { id: 'ev5', fecha: '2026-11-20T16:30:00', usuarioId: 'u-sofia', modulo: 3, texto: 'Marcó como realizada «Cargar pruebas de alcoholimetría»', clienteId: 'c-cauca' },
  { id: 'ev6', fecha: '2026-11-20T15:10:00', usuarioId: 'u-camilo', modulo: 2, texto: 'Entró un prospecto desde la página web', clienteId: 'c-eden' },
  { id: 'ev7', fecha: '2026-11-20T11:20:00', usuarioId: 'u-laura', modulo: 3, texto: 'Marcó como realizada «Cargar soportes de EPP del mes»', clienteId: 'c-andina' },
  { id: 'ev8', fecha: '2026-11-19T10:30:00', usuarioId: 'u-andres', modulo: 1, texto: 'Cerró la inspección de herramientas con 2 compromisos', clienteId: 'c-andina' },
]
