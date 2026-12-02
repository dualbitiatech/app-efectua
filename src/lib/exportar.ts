// Exporta el informe a Word (.docx) con la plantilla de ejemplo. Word queda solo como formato de entrega.
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import type { Cliente, Informe, Usuario } from '../types'
import { columnasSvg, lineasSvg, svgAPng } from './charts'
import { ENCABEZADOS, filasTabla, fmtFecha, nombrePeriodo, numeracion, PLANTILLA, type Calculo } from './core'

const PETROL = '071A45'
const GRIS = '5D7076'

const p = (text: string, opts: { bold?: boolean; size?: number; color?: string; italics?: boolean; after?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) =>
  new Paragraph({
    alignment: opts.align,
    spacing: { after: opts.after ?? 160, line: 300 },
    children: [new TextRun({ text, bold: opts.bold, size: opts.size, color: opts.color, italics: opts.italics })],
  })

function tabla(encabezados: string[], filas: string[][]) {
  const borde = { style: BorderStyle.SINGLE, size: 4, color: 'E4EAEB' }
  const celda = (t: string, head: boolean) =>
    new TableCell({
      shading: head ? { type: ShadingType.CLEAR, fill: 'EEF3F3', color: 'auto' } : undefined,
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      borders: { top: borde, bottom: borde, left: borde, right: borde },
      children: [new Paragraph({ children: [new TextRun({ text: t, bold: head, size: 19, color: head ? PETROL : '1A2A2F' })] })],
    })
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ tableHeader: true, children: encabezados.map((e) => celda(e, true)) }), ...filas.map((f) => new TableRow({ children: f.map((c) => celda(c, false)) }))],
  })
}

const leyenda = (t: string) => p(t, { size: 17, color: GRIS, italics: true, after: 280 })

export async function exportarWord({ cliente, informe, calc, analista }: { cliente: Cliente; informe: Informe; calc: Calculo; analista?: Usuario }) {
  const num = numeracion()
  const per = nombrePeriodo(informe.periodo)
  const et = calc.tendencia.map((x) => x.etiqueta)

  const graficas: Record<string, ImageRun> = {}
  const tend = lineasSvg({
    etiquetas: et,
    series: [
      { nombre: 'Frecuencia', color: '#2b6d9f', valores: calc.tendencia.map((x) => x.frecuencia) },
      { nombre: 'Severidad', color: '#f07a1e', valores: calc.tendencia.map((x) => x.severidad) },
    ],
  })
  const aus = columnasSvg({ etiquetas: et, valores: calc.tendencia.map((x) => x.ausentismo), color: '#4fa3ce', sufijo: ' %' })
  graficas.tendencia = new ImageRun({ type: 'png', data: await svgAPng(tend, 640, 260), transformation: { width: 600, height: 244 } })
  graficas.ausentismo = new ImageRun({ type: 'png', data: await svgAPng(aus, 640, 240), transformation: { width: 600, height: 225 } })

  const portada = [
    new Paragraph({ spacing: { before: 2400, after: 200 }, children: [new TextRun({ text: 'EFECTUANDO PROCESOS HSEQ', bold: true, size: 20, color: 'D9761A' })] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: 'Informe mensual de gestión del SG-SST', bold: true, size: 56, color: PETROL })] }),
    p(cliente.nombre, { size: 32, color: '1A2A2F', after: 80 }),
    p(`NIT ${cliente.nit} · ${cliente.ciudad}`, { size: 22, color: GRIS, after: 600 }),
    p(`Periodo: ${per}`, { size: 24, bold: true }),
    p(`Elaboró: ${analista?.nombre ?? 'Analista SST'}`, { size: 22, color: GRIS, after: 60 }),
    p(`Versión ${informe.version} · generado el ${fmtFecha(new Date().toISOString().slice(0, 10))}`, { size: 22, color: GRIS, after: 900 }),
    p('Documento de demostración con datos de ejemplo y plantilla de ejemplo.', { size: 18, italics: true, color: GRIS }),
    new Paragraph({ children: [new PageBreak()] }),
  ]

  const indice = [
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 240 }, children: [new TextRun({ text: 'Contenido', color: PETROL })] }),
    ...PLANTILLA.secciones.map((s, i) => p(`${i + 1}. ${s.titulo}`, { size: 22, after: 100 })),
    p(''),
    p(`Tablas: ${num.totalTablas} · Gráficas: ${num.totalGraficas}`, { size: 18, color: GRIS }),
    new Paragraph({ children: [new PageBreak()] }),
  ]

  const cuerpo = PLANTILLA.secciones.flatMap((s, i) => {
    const bloques: (Paragraph | Table)[] = [
      new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 160 }, children: [new TextRun({ text: `${i + 1}. ${s.titulo}`, color: PETROL })] }),
      p(informe.textos[s.id] ?? '', { size: 22 }),
    ]
    for (const t of s.tablas) {
      const filas = filasTabla(t.id, calc)
      bloques.push(tabla(ENCABEZADOS[t.id], filas.length ? filas : [ENCABEZADOS[t.id].map((_, k) => (k === 0 ? 'Sin registros' : ''))]))
      bloques.push(leyenda(`Tabla ${num.tablas[t.id]}. ${t.titulo}`))
    }
    for (const g of s.graficas) {
      bloques.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [graficas[g.id]] }))
      bloques.push(leyenda(`Gráfica ${num.graficas[g.id]}. ${g.titulo}`))
    }
    return bloques
  })

  const doc = new Document({
    creator: 'Efectuando · Plataforma HSEQ (demo)',
    title: `Informe SG-SST ${cliente.nombre} ${per}`,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [
      {
        headers: { default: new Header({ children: [p(`${cliente.nombre} · Informe SG-SST de ${per}`, { size: 16, color: GRIS, align: AlignmentType.RIGHT })] }) },
        footers: {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ size: 16, color: GRIS, children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES] })] })],
          }),
        },
        children: [...portada, ...indice, ...cuerpo],
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Informe SG-SST ${cliente.nombre.replace(/[^\p{L}\p{N} ]/gu, '')} ${per}.docx`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
