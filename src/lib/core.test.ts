import { describe, expect, it } from 'vitest'
import { calcular, criticos, diaSemana, f1, textosBase, validar, type Hallazgo } from './core'
import { actividades, clientes, datosMes, historico, informes, PERIODO, reglas } from '../data/seed'
import type { Actividad, Informe } from '../types'

const corte = `${PERIODO}-20`
const andina = informes.find((i) => i.id === 'inf-andina-11')!
const ceiba = informes.find((i) => i.id === 'inf-ceiba-11')!

const calcAndina = (acts: Actividad[] = actividades) => calcular('c-andina', PERIODO, acts, datosMes[0], historico, corte)

function aplicar(inf: Informe, acts: Actividad[], hs: Hallazgo[]) {
  const textos = { ...inf.textos }
  let nuevas = acts.map((a) => ({ ...a }))
  for (const h of hs) {
    const x = h.arreglo
    if (!x) continue
    if (x.tipo === 'texto') textos[x.seccion] = textos[x.seccion].replace(x.buscar, x.reemplazar)
    if (x.tipo === 'actividad') nuevas = nuevas.map((a) => (a.id === x.actividadId ? { ...a, [x.campo]: x.valor } : a))
  }
  return { inf: { ...inf, textos }, acts: nuevas }
}

describe('indicadores Res. 0312 de 2019', () => {
  it('calcula frecuencia, severidad y ausentismo del mes', () => {
    const c = calcAndina()
    expect(c.accidentes).toBe(3)
    expect(f1(c.frecuencia)).toBe('2,5')
    expect(f1(c.severidad)).toBe('11,7')
    expect(f1(c.ausentismo)).toBe('1,3')
    expect(c.diasSinAccidentes).toBe(4)
    expect(c.atAnio).toBe(33)
    expect(c.tendencia.at(-1)?.periodo).toBe(PERIODO)
  })

  it('conoce el día de la semana', () => {
    expect(diaSemana('2026-11-12')).toBe('jueves')
  })
})

describe('validador', () => {
  it('detecta las siete categorías prometidas en el borrador copiado del mes anterior', () => {
    const hs = validar(andina, calcAndina(), actividades, reglas)
    const cats = new Set(criticos(hs).map((h) => h.categoria))
    expect([...cats].sort()).toEqual(['cifras', 'conocidos', 'contadores', 'datos', 'fechas', 'formato', 'periodo'])
    expect(hs.some((h) => h.severidad === 'aviso' && h.categoria === 'periodo')).toBe(true)
  })

  it('no bloquea un informe generado con las cifras del mes', () => {
    const calc = calcular('c-ceiba', PERIODO, actividades, datosMes[1], historico, corte)
    expect(criticos(validar(ceiba, calc, actividades, reglas))).toEqual([])
  })

  it('queda limpio tras aplicar los arreglos sugeridos y registrar las pausas activas', () => {
    const hs = validar(andina, calcAndina(), actividades, reglas)
    const { inf, acts } = aplicar(andina, actividades, hs)
    const conPausa: Actividad[] = [
      ...acts,
      { id: 'p1', clienteId: 'c-andina', periodo: PERIODO, fecha: '2026-11-19', tipo: 'pausa_activa', descripcion: 'Pausa activa frente de obra', participantes: 40, origen: 'manual' },
    ]
    inf.textos.capacitaciones = inf.textos.capacitaciones.replace(/\s*\[COMPLETAR[^\]]*\]/, ' La evaluación de eficacia fue satisfactoria.')
    expect(criticos(validar(inf, calcAndina(conPausa), conPausa, reglas))).toEqual([])
  })

  it('el borrador base de cualquier cliente no tiene errores críticos', () => {
    const cli = clientes.find((c) => c.id === 'c-andina')!
    const acts = actividades
      .map((a) => (a.id === 'a8' ? { ...a, fecha: '2026-11-08' } : a.id === 'a14' ? { ...a, fechaActa: '2026-11-13' } : a))
      .concat([{ id: 'p2', clienteId: 'c-andina', periodo: PERIODO, fecha: '2026-11-19', tipo: 'pausa_activa', descripcion: 'Pausa', participantes: 30, origen: 'manual' }])
    const calc = calcAndina(acts)
    const inf = { ...andina, textos: textosBase(cli, calc) }
    expect(criticos(validar(inf, calc, acts, reglas))).toEqual([])
  })
})
