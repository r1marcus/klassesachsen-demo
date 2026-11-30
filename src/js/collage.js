// Bildbeitrag als regelbasierte Item-Collage (ohne generative KI).
// Ausgabe: PNG 2048 × 2048 px (verlustfrei), Vorschau 512 px (WebP, sonst JPEG), Metadaten als JSON.

import { ITEMS } from './content.js'
import { drawArt } from './art.js'

export const MOODS = {
  porzellan: { label: 'Porzellanblau', bg: '#eaf0f8', fg: '#1d4f91', accent: '#b8cbe6' },
  elbe: { label: 'Elbgrün', bg: '#e6f2ea', fg: '#2f6f4f', accent: '#b9dcc6' },
  sonne: { label: 'Sonnengelb', bg: '#fff4d9', fg: '#a2541a', accent: '#f6d68a' },
  abend: { label: 'Abendhimmel', bg: '#26203d', fg: '#f2b632', accent: '#4b3f78' },
}
export const LAYOUTS = { kreis: 'Im Kreis', raster: 'Im Raster', treppe: 'Als Treppe' }
export const SIZES = { klein: 'Klein', mittel: 'Mittel', gross: 'Groß' }
export const BACKGROUNDS = { flaeche: 'Einfarbig', wellen: 'Elbwellen', rauten: 'Rauten', punkte: 'Punkte' }

export const DEFAULT_COLLAGE = { items: [], layout: 'kreis', size: 'mittel', mood: 'porzellan', background: 'wellen' }

export function drawCollage(canvas, cfg) {
  const S = canvas.width
  const ctx = canvas.getContext('2d')
  const mood = MOODS[cfg.mood] || MOODS.porzellan
  ctx.fillStyle = mood.bg
  ctx.fillRect(0, 0, S, S)
  drawBackground(ctx, S, cfg.background, mood)

  // Rahmen
  ctx.strokeStyle = mood.fg
  ctx.lineWidth = S * 0.012
  ctx.strokeRect(S * 0.04, S * 0.04, S * 0.92, S * 0.92)

  const items = cfg.items.filter((k) => ITEMS[k])
  const n = items.length
  const factor = { klein: 0.18, mittel: 0.24, gross: 0.3 }[cfg.size] || 0.24
  const size = S * factor * (n <= 2 ? 1.3 : n <= 4 ? 1.1 : 1)
  const positions = layoutPositions(cfg.layout, n, S, size)
  items.forEach((key, i) => {
    const [x, y, rot] = positions[i]
    // Plakette hinter jedem Item
    ctx.save()
    ctx.fillStyle = mood.accent
    ctx.globalAlpha = 0.85
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size * 0.58, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    drawArt(ctx, key, x, y, size, rot)
  })

  if (!n) {
    ctx.fillStyle = mood.fg
    ctx.font = `700 ${Math.round(S * 0.04)}px "Atkinson Hyperlegible", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('Wählt mindestens ein Item aus', S / 2, S / 2)
  }
}

function layoutPositions(layout, n, S, size) {
  const c = S / 2
  const out = []
  if (n === 0) return out
  if (layout === 'raster') {
    const cols = Math.ceil(Math.sqrt(n))
    const rows = Math.ceil(n / cols)
    const cellW = (S * 0.8) / cols
    const cellH = (S * 0.8) / rows
    for (let i = 0; i < n; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      const itemsInRow = Math.min(cols, n - row * cols)
      const offset = ((cols - itemsInRow) * cellW) / 2
      out.push([S * 0.1 + offset + col * cellW + (cellW - size) / 2, S * 0.1 + row * cellH + (cellH - size) / 2, 0])
    }
  } else if (layout === 'treppe') {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      out.push([S * 0.12 + t * (S * 0.76 - size), S * 0.12 + t * (S * 0.76 - size), (i % 2 ? 1 : -1) * 0.12])
    }
  } else {
    const r = n === 1 ? 0 : S * 0.29
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2
      out.push([c + r * Math.cos(a) - size / 2, c + r * Math.sin(a) - size / 2, (i % 2 ? 1 : -1) * 0.1])
    }
  }
  return out
}

function drawBackground(ctx, S, bg, mood) {
  ctx.save()
  ctx.strokeStyle = mood.accent
  ctx.fillStyle = mood.accent
  ctx.lineWidth = S * 0.008
  if (bg === 'wellen') {
    for (let y = S * 0.1; y < S; y += S * 0.09) {
      ctx.beginPath()
      for (let x = 0; x <= S; x += S * 0.02) {
        const yy = y + Math.sin((x / S) * Math.PI * 6) * S * 0.015
        if (x === 0) ctx.moveTo(x, yy)
        else ctx.lineTo(x, yy)
      }
      ctx.stroke()
    }
  } else if (bg === 'rauten') {
    const step = S / 10
    for (let i = -10; i < 20; i++) {
      ctx.beginPath()
      ctx.moveTo(i * step, 0)
      ctx.lineTo(i * step + S, S)
      ctx.moveTo(i * step, S)
      ctx.lineTo(i * step + S, 0)
      ctx.stroke()
    }
  } else if (bg === 'punkte') {
    const step = S / 14
    for (let y = step / 2; y < S; y += step) {
      for (let x = step / 2; x < S; x += step) {
        ctx.beginPath()
        ctx.arc(x, y, S * 0.008, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

export function describeCollage(cfg) {
  const names = cfg.items.map((k) => ITEMS[k].label)
  if (!names.length) return 'Leere Collage: Es ist noch kein Item ausgewählt.'
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`
  return `Collage in ${MOODS[cfg.mood].label}, Hintergrund ${BACKGROUNDS[cfg.background]}: ${list}, ${LAYOUTS[cfg.layout].toLowerCase()} angeordnet, Größe ${SIZES[cfg.size].toLowerCase()}.`
}

export function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality))
}

export async function exportCollage(cfg) {
  const big = document.createElement('canvas')
  big.width = 2048
  big.height = 2048
  drawCollage(big, cfg)
  const png = await toBlob(big, 'image/png')
  const small = document.createElement('canvas')
  small.width = 512
  small.height = 512
  small.getContext('2d').drawImage(big, 0, 0, 512, 512)
  let preview = await toBlob(small, 'image/webp', 0.85)
  if (!preview || preview.type !== 'image/webp') preview = await toBlob(small, 'image/jpeg', 0.85)
  const thumb = document.createElement('canvas')
  thumb.width = 256
  thumb.height = 256
  thumb.getContext('2d').drawImage(big, 0, 0, 256, 256)
  return { png, preview, thumbDataUrl: thumb.toDataURL('image/jpeg', 0.8) }
}
