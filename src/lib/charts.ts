// Gráficas en SVG como texto: la misma salida se pinta en pantalla y se exporta al Word.
import { f1 } from './core'

export interface Serie {
  nombre: string
  color: string
  valores: number[]
}

interface Base {
  etiquetas: string[]
  ancho?: number
  alto?: number
  oscuro?: boolean
  sufijo?: string
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const FONT = "Plus Jakarta Sans Variable, 'Segoe UI', Arial, sans-serif"

function escala(max: number) {
  if (max <= 0) return { tope: 1, paso: 0.25 }
  const bruto = max / 4
  const mag = 10 ** Math.floor(Math.log10(bruto))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto) ?? bruto
  return { tope: paso * 4, paso }
}

export function lineasSvg({ etiquetas, series, ancho = 640, alto = 260, oscuro = false, sufijo = '' }: Base & { series: Serie[] }) {
  const m = { t: 22, r: 18, b: 34, l: 40 }
  const w = ancho - m.l - m.r
  const h = alto - m.t - m.b
  const max = Math.max(...series.flatMap((s) => s.valores), 0)
  const { tope, paso } = escala(max * 1.1)
  const x = (i: number) => m.l + (etiquetas.length === 1 ? w / 2 : (i * w) / (etiquetas.length - 1))
  const y = (v: number) => m.t + h - (v / tope) * h
  const grid = oscuro ? 'rgba(255,255,255,.08)' : '#e3e9ea'
  const txt = oscuro ? 'rgba(255,255,255,.55)' : '#6b7d82'
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" font-family="${FONT}">`
  for (let v = 0; v <= tope + 1e-9; v += paso) {
    out += `<line x1="${m.l}" x2="${ancho - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}" stroke-width="1"/>`
    out += `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="${txt}">${f1(v).replace(',0', '')}</text>`
  }
  etiquetas.forEach((e, i) => {
    const ult = i === etiquetas.length - 1
    out += `<text x="${x(i)}" y="${alto - 12}" text-anchor="middle" font-size="11.5" fill="${ult ? (oscuro ? '#fff' : '#071a45') : txt}" font-weight="${ult ? 600 : 400}">${esc(e)}</text>`
  })
  for (const s of series) {
    const pts = s.valores.map((v, i) => `${x(i)},${y(v)}`)
    const area = `M${x(0)},${y(0)} L${pts.join(' L')} L${x(s.valores.length - 1)},${y(0)} Z`
    const gid = `g${s.color.replace(/[^a-z0-9]/gi, '')}`
    out += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>`
    out += `<path d="${area}" fill="url(#${gid})"/>`
    out += `<polyline points="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>`
    s.valores.forEach((v, i) => {
      const ult = i === s.valores.length - 1
      out += `<circle cx="${x(i)}" cy="${y(v)}" r="${ult ? 4.5 : 3}" fill="${ult ? s.color : oscuro ? '#0b2160' : '#fff'}" stroke="${s.color}" stroke-width="2"/>`
      if (ult) out += `<text x="${x(i) - 8}" y="${y(v) - 10}" text-anchor="end" font-size="12" font-weight="700" fill="${s.color}">${f1(v)}${sufijo}</text>`
    })
  }
  return out + '</svg>'
}

export function columnasSvg({ etiquetas, valores, color, ancho = 640, alto = 240, oscuro = false, sufijo = '' }: Base & { valores: number[]; color: string }) {
  const m = { t: 24, r: 14, b: 34, l: 40 }
  const w = ancho - m.l - m.r
  const h = alto - m.t - m.b
  const { tope, paso } = escala(Math.max(...valores, 0) * 1.15)
  const y = (v: number) => m.t + h - (v / tope) * h
  const banda = w / valores.length
  const bw = Math.min(46, banda * 0.56)
  const grid = oscuro ? 'rgba(255,255,255,.08)' : '#e3e9ea'
  const txt = oscuro ? 'rgba(255,255,255,.55)' : '#6b7d82'
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" font-family="${FONT}">`
  for (let v = 0; v <= tope + 1e-9; v += paso) {
    out += `<line x1="${m.l}" x2="${ancho - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`
    out += `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="${txt}">${f1(v).replace(',0', '')}</text>`
  }
  valores.forEach((v, i) => {
    const ult = i === valores.length - 1
    const cx = m.l + banda * i + banda / 2
    const top = y(v)
    out += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${Math.max(0, y(0) - top)}" rx="7" fill="${color}" opacity="${ult ? 1 : 0.38}"/>`
    out += `<text x="${cx}" y="${top - 7}" text-anchor="middle" font-size="11.5" font-weight="${ult ? 700 : 500}" fill="${ult ? color : txt}">${f1(v)}${sufijo}</text>`
    out += `<text x="${cx}" y="${alto - 12}" text-anchor="middle" font-size="11.5" fill="${ult ? (oscuro ? '#fff' : '#071a45') : txt}" font-weight="${ult ? 600 : 400}">${esc(etiquetas[i])}</text>`
  })
  return out + '</svg>'
}

/** Convierte una gráfica SVG en PNG para insertarla en el Word. */
export async function svgAPng(svg: string, ancho: number, alto: number, escalaPx = 2): Promise<Uint8Array> {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = ancho * escalaPx
  canvas.height = alto * escalaPx
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), 'image/png'))
  return new Uint8Array(await blob.arrayBuffer())
}
