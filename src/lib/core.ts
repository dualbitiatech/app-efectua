import type { Actividad, Cliente, DatosMes, HistoricoMes, Informe, Regla, TipoActividad } from '../types'

/* ───────────────────────── Fechas ───────────────────────── */

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const toDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const toIso = (d: Date) => d.toISOString().slice(0, 10)

export const diaSemana = (s: string) => DIAS[toDate(s).getUTCDay()]
export const diasEntre = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000)
export const sumarDias = (s: string, n: number) => {
  const d = toDate(s)
  d.setUTCDate(d.getUTCDate() + n)
  return toIso(d)
}
export const fmtFecha = (s: string) => {
  const d = toDate(s)
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`
}
export const fmtCorta = (s: string) => {
  const d = toDate(s)
  return `${d.getUTCDate()} ${MESES_CORTOS[d.getUTCMonth()]}`
}
export const nombrePeriodo = (p: string) => {
  const [y, m] = p.split('-').map(Number)
  return `${MESES[m - 1]} de ${y}`
}
export const etiquetaPeriodo = (p: string) => {
  const [y, m] = p.split('-').map(Number)
  return `${MESES_CORTOS[m - 1]} ${String(y).slice(2)}`
}
export const periodoAnterior = (p: string) => {
  const [y, m] = p.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
}
export const enPeriodo = (fecha: string, periodo: string) => fecha.slice(0, 7) === periodo

/* ───────────────────────── Números ───────────────────────── */

const nf1 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nf0 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })
export const f1 = (n: number) => nf1.format(n)
export const f0 = (n: number) => nf0.format(n)

/* ─────────────────── Plantilla del informe ─────────────────── */

export type TablaId = 'indicadores' | 'capacitaciones' | 'inspecciones' | 'alto_riesgo' | 'epp' | 'pausas' | 'comite'

export interface SeccionPlantilla {
  id: string
  titulo: string
  tablas: { id: TablaId; titulo: string }[]
  graficas: { id: 'tendencia' | 'ausentismo'; titulo: string }[]
}

export const PLANTILLA: { id: string; nombre: string; secciones: SeccionPlantilla[] } = {
  id: 'sgsst-ejemplo',
  nombre: 'Plantilla SG-SST de ejemplo',
  secciones: [
    { id: 'resumen', titulo: 'Resumen ejecutivo', tablas: [], graficas: [] },
    {
      id: 'indicadores',
      titulo: 'Indicadores de accidentalidad y ausentismo',
      tablas: [{ id: 'indicadores', titulo: 'Indicadores mínimos del SG-SST (Res. 0312 de 2019)' }],
      graficas: [
        { id: 'tendencia', titulo: 'Frecuencia y severidad de la accidentalidad, últimos seis meses' },
        { id: 'ausentismo', titulo: 'Ausentismo por causa médica (%), últimos seis meses' },
      ],
    },
    { id: 'capacitaciones', titulo: 'Capacitaciones', tablas: [{ id: 'capacitaciones', titulo: 'Capacitaciones del periodo' }], graficas: [] },
    {
      id: 'inspecciones',
      titulo: 'Inspecciones y tareas de alto riesgo',
      tablas: [
        { id: 'inspecciones', titulo: 'Inspecciones planeadas' },
        { id: 'alto_riesgo', titulo: 'Permisos de tareas de alto riesgo' },
      ],
      graficas: [],
    },
    { id: 'epp', titulo: 'Entrega de elementos de protección personal', tablas: [{ id: 'epp', titulo: 'Entregas de EPP' }], graficas: [] },
    { id: 'pausas', titulo: 'Pausas activas', tablas: [{ id: 'pausas', titulo: 'Jornadas de pausas activas' }], graficas: [] },
    { id: 'comite', titulo: 'Comité paritario (COPASST)', tablas: [{ id: 'comite', titulo: 'Reuniones del COPASST y actas' }], graficas: [] },
    { id: 'conclusiones', titulo: 'Conclusiones y recomendaciones', tablas: [], graficas: [] },
  ],
}

/** Numeración automática y consecutiva de tablas y gráficas. */
export function numeracion() {
  const tablas: Record<string, number> = {}
  const graficas: Record<string, number> = {}
  let t = 0
  let g = 0
  for (const s of PLANTILLA.secciones) {
    for (const x of s.tablas) tablas[x.id] = ++t
    for (const x of s.graficas) graficas[x.id] = ++g
  }
  return { tablas, graficas, totalTablas: t, totalGraficas: g }
}

/* ───────────────── Indicadores (Res. 0312 de 2019) ───────────────── */

export interface PuntoTendencia {
  periodo: string
  etiqueta: string
  frecuencia: number
  severidad: number
  ausentismo: number
}

export interface Calculo {
  periodo: string
  corte: string
  trabajadores: number
  accidentes: number
  diasIncapacidadAT: number
  diasCargados: number
  diasAusencia: number
  diasProgramados: number
  frecuencia: number
  severidad: number
  mortalidad: number
  prevalencia: number
  incidencia: number
  ausentismo: number
  atAnio: number
  atMortalesAnio: number
  casosELNuevos: number
  casosELTotal: number
  participaciones: number
  cobertura: number
  diasSinAccidentes: number
  porTipo: Record<TipoActividad, Actividad[]>
  tendencia: PuntoTendencia[]
}

const TIPOS: TipoActividad[] = ['capacitacion', 'comite', 'inspeccion', 'epp', 'pausa_activa', 'alto_riesgo', 'accidente', 'ausentismo']

export function calcular(
  clienteId: string,
  periodo: string,
  actividades: Actividad[],
  datos: DatosMes,
  historico: HistoricoMes[],
  corte: string,
): Calculo {
  const delMes = actividades.filter((a) => a.clienteId === clienteId && a.periodo === periodo)
  const porTipo = Object.fromEntries(
    TIPOS.map((t) => [t, delMes.filter((a) => a.tipo === t).sort((a, b) => a.fecha.localeCompare(b.fecha))]),
  ) as Record<TipoActividad, Actividad[]>
  const suma = (xs: Actividad[], k: 'dias' | 'participantes') => xs.reduce((s, a) => s + (a[k] ?? 0), 0)

  const w = datos.trabajadores || 1
  const accidentes = porTipo.accidente.length
  const diasIncapacidadAT = suma(porTipo.accidente, 'dias')
  const diasAusencia = diasIncapacidadAT + suma(porTipo.ausentismo, 'dias')
  const participaciones = suma(porTipo.capacitacion, 'participantes')

  const hist = historico.filter((h) => h.clienteId === clienteId && h.periodo < periodo).sort((a, b) => a.periodo.localeCompare(b.periodo))
  const anio = periodo.slice(0, 4)
  const atAnio = hist.filter((h) => h.periodo.startsWith(anio)).reduce((s, h) => s + h.accidentes, 0) + accidentes

  const ultimoAT = actividades
    .filter((a) => a.clienteId === clienteId && a.tipo === 'accidente' && a.fecha <= corte)
    .map((a) => a.fecha)
    .sort()
    .pop()
  const diasSinAccidentes = ultimoAT ? diasEntre(ultimoAT, corte) : diasEntre(`${anio}-01-01`, corte)

  const frecuencia = (accidentes / w) * 100
  const severidad = ((diasIncapacidadAT + datos.diasCargados) / w) * 100
  const ausentismo = datos.diasProgramados ? (diasAusencia / datos.diasProgramados) * 100 : 0

  const tendencia: PuntoTendencia[] = [
    ...hist.slice(-5).map((h) => ({
      periodo: h.periodo,
      etiqueta: etiquetaPeriodo(h.periodo),
      frecuencia: (h.accidentes / h.trabajadores) * 100,
      severidad: (h.diasIncapacidadAT / h.trabajadores) * 100,
      ausentismo: (h.diasAusencia / h.diasProgramados) * 100,
    })),
    { periodo, etiqueta: etiquetaPeriodo(periodo), frecuencia, severidad, ausentismo },
  ]

  return {
    periodo,
    corte,
    trabajadores: datos.trabajadores,
    accidentes,
    diasIncapacidadAT,
    diasCargados: datos.diasCargados,
    diasAusencia,
    diasProgramados: datos.diasProgramados,
    frecuencia,
    severidad,
    mortalidad: atAnio ? (datos.atMortales / atAnio) * 100 : 0,
    prevalencia: (datos.casosELTotal / w) * 100_000,
    incidencia: (datos.casosELNuevos / w) * 100_000,
    ausentismo,
    atAnio,
    atMortalesAnio: datos.atMortales,
    casosELNuevos: datos.casosELNuevos,
    casosELTotal: datos.casosELTotal,
    participaciones,
    cobertura: (participaciones / w) * 100,
    diasSinAccidentes,
    porTipo,
    tendencia,
  }
}

export function filasIndicadores(c: Calculo) {
  return [
    { nombre: 'Frecuencia de accidentalidad', formula: 'AT del mes ÷ trabajadores × 100', valor: f1(c.frecuencia) },
    { nombre: 'Severidad de accidentalidad', formula: '(días incapacidad AT + días cargados) ÷ trabajadores × 100', valor: f1(c.severidad) },
    { nombre: 'Proporción de AT mortales', formula: 'AT mortales del año ÷ AT del año × 100', valor: `${f1(c.mortalidad)} %` },
    { nombre: 'Prevalencia de enfermedad laboral', formula: 'casos EL ÷ trabajadores × 100.000', valor: f1(c.prevalencia) },
    { nombre: 'Incidencia de enfermedad laboral', formula: 'casos nuevos EL ÷ trabajadores × 100.000', valor: f1(c.incidencia) },
    { nombre: 'Ausentismo por causa médica', formula: 'días de ausencia ÷ días programados × 100', valor: `${f1(c.ausentismo)} %` },
  ]
}

/** Filas de cada tabla del informe, generadas desde los registros del mes. */
export function filasTabla(id: TablaId, c: Calculo): string[][] {
  const t = c.porTipo
  switch (id) {
    case 'indicadores':
      return filasIndicadores(c).map((f) => [f.nombre, f.formula, f.valor])
    case 'capacitaciones':
      return t.capacitacion.map((a) => [fmtCorta(a.fecha), a.descripcion, String(a.participantes ?? 0)])
    case 'inspecciones':
      return t.inspeccion.map((a) => [fmtCorta(a.fecha), a.descripcion, a.origen === 'bitacora' ? 'Bitácora de campo' : 'Registro manual'])
    case 'alto_riesgo':
      return t.alto_riesgo.map((a) => [fmtCorta(a.fecha), a.descripcion])
    case 'epp':
      return t.epp.map((a) => [fmtCorta(a.fecha), a.descripcion, String(a.participantes ?? 0)])
    case 'pausas':
      return t.pausa_activa.map((a) => [fmtCorta(a.fecha), a.descripcion, String(a.participantes ?? 0)])
    case 'comite':
      return t.comite.map((a) => [fmtCorta(a.fecha), a.descripcion, a.fechaActa ? fmtCorta(a.fechaActa) : 'Sin acta'])
  }
}

export const ENCABEZADOS: Record<TablaId, string[]> = {
  indicadores: ['Indicador', 'Fórmula', 'Resultado'],
  capacitaciones: ['Fecha', 'Tema', 'Participantes'],
  inspecciones: ['Fecha', 'Inspección', 'Origen del registro'],
  alto_riesgo: ['Fecha', 'Permiso'],
  epp: ['Fecha', 'Elemento entregado', 'Trabajadores'],
  pausas: ['Fecha', 'Jornada', 'Participantes'],
  comite: ['Reunión', 'Tema', 'Acta'],
}

/* ───────────── Borrador de análisis con las cifras correctas ───────────── */

export function textosBase(cliente: Cliente, c: Calculo): Record<string, string> {
  const n = numeracion()
  const per = nombrePeriodo(c.periodo)
  const at = c.accidentes
  const atTxt =
    at === 0 ? 'no se presentaron accidentes de trabajo' : at === 1 ? 'se presentó 1 accidente de trabajo' : `se presentaron ${at} accidentes de trabajo`
  const caps = c.porTipo.capacitacion
  const com = c.porTipo.comite[0]
  const pausas = c.porTipo.pausa_activa
  const epp = c.porTipo.epp
  return {
    resumen: `Durante ${per} se ejecutaron las actividades del plan de trabajo anual del SG-SST de ${cliente.nombre}. La frecuencia de accidentalidad fue de ${f1(c.frecuencia)} y se completaron ${c.diasSinAccidentes} días sin accidentes al corte del ${fmtFecha(c.corte)}. Se realizaron ${caps.length} capacitaciones con una cobertura del ${f0(c.cobertura)} % de los trabajadores.`,
    indicadores: `En el periodo ${atTxt}, con una severidad de ${f1(c.severidad)} días de incapacidad por cada 100 trabajadores. El ausentismo por causa médica fue de ${f1(c.ausentismo)} %. Los indicadores se calculan según la Resolución 0312 de 2019 y se detallan en la Tabla ${n.tablas.indicadores}.`,
    capacitaciones: `Se desarrollaron ${caps.length} capacitaciones: ${caps.map((a) => a.descripcion.toLowerCase()).join(', ')}. En total se registraron ${c.participaciones} participaciones.`,
    inspecciones: `Se realizaron ${c.porTipo.inspeccion.length} inspecciones planeadas y se gestionaron ${c.porTipo.alto_riesgo.length} permisos para tareas de alto riesgo, sin novedades abiertas al cierre.`,
    epp: `Se registraron ${epp.length} entregas de elementos de protección personal, que cubrieron a ${epp.reduce((s, a) => s + (a.participantes ?? 0), 0)} trabajadores.`,
    pausas: pausas.length
      ? `Se realizaron ${pausas.length} jornadas de pausas activas con ${pausas.reduce((s, a) => s + (a.participantes ?? 0), 0)} participaciones.`
      : '[COMPLETAR: no hay pausas activas registradas en el periodo]',
    comite: com
      ? `El COPASST sesionó el ${diaSemana(com.fecha)} ${fmtFecha(com.fecha)} y revisó los accidentes del periodo y el avance del plan de trabajo.`
      : '[COMPLETAR: no hay reunión del COPASST registrada en el periodo]',
    conclusiones: `Durante ${per} el SG-SST mantuvo la ejecución del plan de trabajo. Se recomienda reforzar las medidas de control asociadas a los accidentes de trabajo del periodo y sostener la cobertura de capacitación.`,
  }
}

/* ───────────────────────── Validador ───────────────────────── */

export type Categoria = 'periodo' | 'cifras' | 'fechas' | 'datos' | 'contadores' | 'formato' | 'conocidos'

export const CATEGORIAS: Record<Categoria, { nombre: string; revisa: string }> = {
  periodo: { nombre: 'Periodo', revisa: 'Que no aparezcan meses, años o fechas de otro periodo' },
  cifras: { nombre: 'Cifras', revisa: 'Que cada dato diga lo mismo en texto, tabla y gráfica' },
  fechas: { nombre: 'Fechas', revisa: 'Actas posteriores a sus reuniones, fechas del periodo y día de la semana' },
  datos: { nombre: 'Datos completos', revisa: 'Ninguna tabla o gráfica vacía o sin el mes actual' },
  contadores: { nombre: 'Contadores', revisa: 'Días sin accidentes, porcentajes y acumulados' },
  formato: { nombre: 'Formato', revisa: 'Numeración de tablas y gráficas, e índice' },
  conocidos: { nombre: 'Errores conocidos', revisa: 'Observaciones anteriores convertidas en reglas' },
}

export type Arreglo =
  | { tipo: 'texto'; seccion: string; buscar: string; reemplazar: string }
  | { tipo: 'actividad'; actividadId: string; campo: 'fecha' | 'fechaActa'; valor: string }
  | { tipo: 'registro'; tipoActividad: TipoActividad }

export interface Hallazgo {
  id: string
  categoria: Categoria
  severidad: 'critico' | 'aviso'
  seccion?: string
  mensaje: string
  fragmento?: string
  coincidencia?: string
  arreglo?: Arreglo
  etiquetaArreglo?: string
}

const tituloSeccion = (id: string) => PLANTILLA.secciones.find((s) => s.id === id)?.titulo ?? id
const MES_RE = MESES.join('|')
const COMPARATIVO = /(frente a|respecto a|respecto de|comparado con|en comparación con|desde|hasta)\s+(el mes de\s+)?$/i
const NORMATIVA = /(resoluci[oó]n|decreto|ley|res\.)[^.]{0,20}$/i

function contexto(texto: string, i: number, largo: number) {
  const a = Math.max(0, i - 40)
  const b = Math.min(texto.length, i + largo + 40)
  return `${a > 0 ? '…' : ''}${texto.slice(a, b)}${b < texto.length ? '…' : ''}`
}

interface Mencion {
  etiqueta: string
  categoria: Categoria
  re: RegExp
  valor: (c: Calculo) => string
}

const MENCIONES: Mencion[] = [
  { etiqueta: 'frecuencia de accidentalidad', categoria: 'cifras', re: /frecuencia de accidentalidad[^.\d]{0,30}?(\d+(?:[.,]\d+)?)/gi, valor: (c) => f1(c.frecuencia) },
  { etiqueta: 'severidad', categoria: 'cifras', re: /severidad[^.\d]{0,30}?(\d+(?:[.,]\d+)?)/gi, valor: (c) => f1(c.severidad) },
  { etiqueta: 'tasa de ausentismo', categoria: 'cifras', re: /ausentismo[^.\d]{0,40}?(\d+(?:[.,]\d+)?)\s*%/gi, valor: (c) => f1(c.ausentismo) },
  { etiqueta: 'cifra de accidentes', categoria: 'cifras', re: /(\d+)\s+accidentes?\s+de\s+trabajo/gi, valor: (c) => String(c.accidentes) },
  { etiqueta: 'cifra de capacitaciones', categoria: 'cifras', re: /(\d+)\s+capacitaciones/gi, valor: (c) => String(c.porTipo.capacitacion.length) },
  { etiqueta: 'cifra de inspecciones', categoria: 'cifras', re: /(\d+)\s+inspecciones/gi, valor: (c) => String(c.porTipo.inspeccion.length) },
  { etiqueta: 'cobertura de capacitación', categoria: 'contadores', re: /cobertura[^.\d]{0,20}?(\d+(?:[.,]\d+)?)\s*%/gi, valor: (c) => f0(c.cobertura) },
  { etiqueta: 'cuenta de días sin accidentes', categoria: 'contadores', re: /(\d+)\s+días\s+sin\s+accidentes/gi, valor: (c) => String(c.diasSinAccidentes) },
]

const TABLA_TIPO: Record<TablaId, TipoActividad> = {
  indicadores: 'accidente',
  capacitaciones: 'capacitacion',
  inspecciones: 'inspeccion',
  alto_riesgo: 'alto_riesgo',
  epp: 'epp',
  pausas: 'pausa_activa',
  comite: 'comite',
}

export function validar(informe: Informe, c: Calculo, actividades: Actividad[], reglas: Regla[]): Hallazgo[] {
  const out: Hallazgo[] = []
  let k = 0
  const push = (h: Omit<Hallazgo, 'id'>) => out.push({ ...h, id: `h${++k}` })
  const [anioP, mesP] = informe.periodo.split('-').map(Number)
  const mesNombre = MESES[mesP - 1]
  const num = numeracion()

  for (const sec of PLANTILLA.secciones) {
    const texto = informe.textos[sec.id] ?? ''
    const donde = tituloSeccion(sec.id)

    if (!texto.trim()) {
      push({ categoria: 'datos', severidad: 'critico', seccion: sec.id, mensaje: `La sección «${donde}» no tiene análisis.` })
      continue
    }

    // Periodo: meses o años ajenos al informe
    const rangosMes: [number, number][] = []
    for (const m of texto.matchAll(new RegExp(`\\b(${MES_RE})\\b(?:\\s+de)?(?:\\s+(20\\d\\d))?`, 'gi'))) {
      const i = m.index ?? 0
      rangosMes.push([i, i + m[0].length])
      const mes = m[1].toLowerCase()
      const anio = m[2] ? Number(m[2]) : anioP
      if (mes === mesNombre && anio === anioP) continue
      const comparativo = COMPARATIVO.test(texto.slice(Math.max(0, i - 30), i))
      const nuevo = m[2] ? `${mesNombre} de ${anioP}` : mesNombre
      push({
        categoria: 'periodo',
        severidad: comparativo ? 'aviso' : 'critico',
        seccion: sec.id,
        mensaje: comparativo
          ? `«${donde}» compara con ${m[0].trim()}. Confirma que la comparación es intencional.`
          : `«${donde}» menciona ${m[0].trim()}, pero el informe es de ${nombrePeriodo(informe.periodo)}.`,
        fragmento: contexto(texto, i, m[0].length), coincidencia: m[0].trim(),
        arreglo: comparativo ? undefined : { tipo: 'texto', seccion: sec.id, buscar: m[0].trim(), reemplazar: nuevo },
        etiquetaArreglo: comparativo ? undefined : `Cambiar por «${nuevo}»`,
      })
    }
    for (const m of texto.matchAll(/\b(20\d\d)\b/g)) {
      const i = m.index ?? 0
      if (rangosMes.some(([a, b]) => i >= a && i < b)) continue
      if (Number(m[1]) === anioP || NORMATIVA.test(texto.slice(Math.max(0, i - 30), i))) continue
      push({
        categoria: 'periodo',
        severidad: 'critico',
        seccion: sec.id,
        mensaje: `«${donde}» menciona el año ${m[1]}; el informe es de ${anioP}.`,
        fragmento: contexto(texto, i, 4), coincidencia: m[0],
        arreglo: { tipo: 'texto', seccion: sec.id, buscar: m[0], reemplazar: String(anioP) },
        etiquetaArreglo: `Cambiar por ${anioP}`,
      })
    }

    // Cifras y contadores: el texto debe decir lo mismo que la tabla y la gráfica
    for (const men of MENCIONES) {
      for (const m of texto.matchAll(men.re)) {
        const dicho = m[1].replace('.', ',')
        const esperado = men.valor(c)
        if (dicho === esperado) continue
        push({
          categoria: men.categoria,
          severidad: 'critico',
          seccion: sec.id,
          mensaje: `En «${donde}» la ${men.etiqueta} es ${dicho}; los datos del mes dan ${esperado}.`,
          fragmento: contexto(texto, m.index ?? 0, m[0].length), coincidencia: m[0],
          arreglo: { tipo: 'texto', seccion: sec.id, buscar: m[0], reemplazar: m[0].replace(m[1], esperado) },
          etiquetaArreglo: `Usar ${esperado}`,
        })
      }
    }

    // Día de la semana coherente con la fecha citada
    const diaRe = new RegExp(`\\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\\s+(\\d{1,2})\\s+de\\s+(${MES_RE})(?:\\s+de\\s+(20\\d\\d))?`, 'gi')
    for (const m of texto.matchAll(diaRe)) {
      const anio = m[4] ? Number(m[4]) : anioP
      const mes = MESES.indexOf(m[3].toLowerCase()) + 1
      const iso = `${anio}-${String(mes).padStart(2, '0')}-${m[2].padStart(2, '0')}`
      const real = diaSemana(iso)
      const dicho = m[1].toLowerCase().replace('miercoles', 'miércoles').replace('sabado', 'sábado')
      if (real === dicho) continue
      push({
        categoria: 'fechas',
        severidad: 'critico',
        seccion: sec.id,
        mensaje: `«${donde}» dice ${m[1]} ${m[2]} de ${m[3]}, pero esa fecha cae ${real}.`,
        fragmento: contexto(texto, m.index ?? 0, m[0].length), coincidencia: m[0],
        arreglo: { tipo: 'texto', seccion: sec.id, buscar: m[0], reemplazar: m[0].replace(m[1], real) },
        etiquetaArreglo: `Cambiar a ${real}`,
      })
    }

    // Formato: referencias a tablas o gráficas inexistentes
    for (const m of texto.matchAll(/\b(Tabla|Gr[aá]fica)\s+(\d+)/g)) {
      const esTabla = m[1] === 'Tabla'
      const total = esTabla ? num.totalTablas : num.totalGraficas
      const n = Number(m[2])
      if (n >= 1 && n <= total) continue
      const propia = esTabla ? (sec.tablas[0] ? num.tablas[sec.tablas[0].id] : 0) : sec.graficas[0] ? num.graficas[sec.graficas[0].id] : 0
      push({
        categoria: 'formato',
        severidad: 'critico',
        seccion: sec.id,
        mensaje: `«${donde}» cita la ${m[0]}, pero el informe tiene ${total} ${esTabla ? 'tablas' : 'gráficas'}.`,
        fragmento: contexto(texto, m.index ?? 0, m[0].length), coincidencia: m[0],
        arreglo: propia ? { tipo: 'texto', seccion: sec.id, buscar: m[0], reemplazar: `${m[1]} ${propia}` } : undefined,
        etiquetaArreglo: propia ? `Citar ${m[1]} ${propia}` : undefined,
      })
    }

    // Errores conocidos: cada observación previa es una regla para todos los informes
    for (const r of reglas) {
      let re: RegExp
      try {
        re = new RegExp(r.patron, 'gi')
      } catch {
        continue
      }
      for (const m of texto.matchAll(re)) {
        if (!m[0]) break
        push({
          categoria: 'conocidos',
          severidad: 'critico',
          seccion: sec.id,
          mensaje: `«${donde}»: ${r.descripcion}`,
          fragmento: contexto(texto, m.index ?? 0, m[0].length), coincidencia: m[0],
          arreglo: r.sugerencia ? { tipo: 'texto', seccion: sec.id, buscar: m[0], reemplazar: r.sugerencia } : undefined,
          etiquetaArreglo: r.sugerencia ? `Cambiar por «${r.sugerencia}»` : undefined,
        })
      }
    }
  }

  // Fechas de los registros del periodo
  for (const a of actividades.filter((x) => x.clienteId === informe.clienteId && x.periodo === informe.periodo)) {
    if (!enPeriodo(a.fecha, informe.periodo)) {
      const valor = `${informe.periodo}-${a.fecha.slice(8, 10)}`
      push({
        categoria: 'fechas',
        severidad: 'critico',
        mensaje: `«${a.descripcion}» está registrada en ${nombrePeriodo(informe.periodo)}, pero su fecha es ${fmtFecha(a.fecha)}.`,
        arreglo: { tipo: 'actividad', actividadId: a.id, campo: 'fecha', valor },
        etiquetaArreglo: `Corregir a ${fmtCorta(valor)}`,
      })
    }
    if (a.tipo === 'comite' && a.fechaActa && a.fechaActa < a.fecha) {
      push({
        categoria: 'fechas',
        severidad: 'critico',
        seccion: 'comite',
        mensaje: `El acta del COPASST tiene fecha ${fmtFecha(a.fechaActa)}, anterior a la reunión del ${fmtFecha(a.fecha)}.`,
        arreglo: { tipo: 'actividad', actividadId: a.id, campo: 'fechaActa', valor: a.fecha },
        etiquetaArreglo: 'Fechar el acta el día de la reunión',
      })
    }
  }

  // Datos completos: ninguna tabla vacía
  for (const sec of PLANTILLA.secciones) {
    for (const t of sec.tablas) {
      if (t.id === 'indicadores' || filasTabla(t.id, c).length > 0) continue
      push({
        categoria: 'datos',
        severidad: 'critico',
        seccion: sec.id,
        mensaje: `La Tabla ${num.tablas[t.id]} (${t.titulo}) está vacía: no hay registros del periodo.`,
        arreglo: { tipo: 'registro', tipoActividad: TABLA_TIPO[t.id] },
        etiquetaArreglo: 'Registrar actividad',
      })
    }
  }
  if (!c.trabajadores) {
    push({ categoria: 'datos', severidad: 'critico', seccion: 'indicadores', mensaje: 'Falta el número de trabajadores del mes: los indicadores no se pueden calcular.' })
  }
  if (!c.tendencia.some((p) => p.periodo === informe.periodo)) {
    push({ categoria: 'datos', severidad: 'critico', seccion: 'indicadores', mensaje: 'Las gráficas de tendencia no incluyen el mes actual.' })
  }

  return out
}

export const criticos = (hs: Hallazgo[]) => hs.filter((h) => h.severidad === 'critico')
