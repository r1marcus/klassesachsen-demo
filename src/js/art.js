// Vektorgrafiken der Items und Themenwelten (viewBox 0 0 100 100).
// Dieselben Pfade werden als SVG (Oberfläche) und als Canvas-Path2D (Collage) gezeichnet.

export const ART = {
  zirkel: [
    { d: 'M47 22 L29 86 L35 88 L50 32 Z', fill: '#4f5d6b' },
    { d: 'M53 22 L71 86 L65 88 L50 32 Z', fill: '#4f5d6b' },
    { d: 'M36 62 Q50 53 64 62', stroke: '#8a6414', sw: 4 },
    { d: 'M50 8 A9 9 0 1 1 49.9 8 Z', fill: '#d9a43a', stroke: '#8a6414', sw: 2 },
  ],
  scherbe: [
    { d: 'M16 32 L54 13 L86 35 L78 79 L34 88 L12 60 Z', fill: '#fbfbf7', stroke: '#1d4f91', sw: 3 },
    { d: 'M22 70 Q36 58 50 66 Q64 74 80 60', stroke: '#1d4f91', sw: 4 },
    { d: 'M50 26 Q56 36 50 46 Q44 36 50 26 Z M38 34 Q48 36 50 46 Q40 44 38 34 Z M62 34 Q52 36 50 46 Q60 44 62 34 Z', fill: '#1d4f91' },
    { d: 'M50 46 Q52 54 58 58', stroke: '#1d4f91', sw: 3 },
  ],
  eimer: [
    { d: 'M26 40 Q50 2 74 40', stroke: '#3b2a1a', sw: 4 },
    { d: 'M26 40 L74 40 L67 88 L33 88 Z', fill: '#9a6532', stroke: '#3b2a1a', sw: 2 },
    { d: 'M29 55 L71 55 M31 73 L69 73', stroke: '#3b2a1a', sw: 4 },
    { d: 'M28 40 Q50 49 72 40 Q50 33 28 40 Z', fill: '#4a9ad6' },
  ],
  fernrohr: [
    { d: 'M42 56 L28 92 M42 56 L56 92 M42 56 L42 92', stroke: '#3b2a1a', sw: 4 },
    { d: 'M12 64 L60 32 L67 43 L19 75 Z', fill: '#d9a43a', stroke: '#8a6414', sw: 2 },
    { d: 'M58 28 L82 12 L90 24 L66 40 Z', fill: '#a87a1c', stroke: '#6b4c0f', sw: 2 },
    { d: 'M14 64 L21 75', stroke: '#6b4c0f', sw: 5 },
  ],
  feder: [
    { d: 'M80 10 C42 18 20 50 22 88 C46 72 72 50 80 10 Z', fill: '#e2a82b', stroke: '#8a6414', sw: 2 },
    { d: 'M22 88 L66 28', stroke: '#6b4c0f', sw: 3 },
    { d: 'M36 66 L28 58 M44 56 L35 46 M52 46 L45 34 M42 62 L54 64 M50 52 L64 52 M58 42 L72 38', stroke: '#8a6414', sw: 2 },
  ],
  haselnuss: [
    { d: 'M50 32 C77 32 83 64 67 81 C59 91 41 91 33 81 C17 64 23 32 50 32 Z', fill: '#a3652f', stroke: '#5e3714', sw: 2 },
    { d: 'M28 40 C33 19 67 19 72 40 C62 33 38 33 28 40 Z', fill: '#5f8a33', stroke: '#3b5a1c', sw: 2 },
    { d: 'M50 18 L52 8', stroke: '#3b5a1c', sw: 4 },
    { d: 'M38 52 Q40 66 46 74', stroke: '#c98b52', sw: 4 },
  ],
  // Themenwelten
  ball: [
    { d: 'M50 8 A42 42 0 1 1 49.9 8 Z', fill: '#ffffff', stroke: '#1b1f2a', sw: 4 },
    { d: 'M50 34 L65 45 L59 62 L41 62 L35 45 Z', fill: '#1b1f2a' },
    { d: 'M50 34 L50 12 M65 45 L86 38 M59 62 L72 80 M41 62 L28 80 M35 45 L14 38', stroke: '#1b1f2a', sw: 3 },
  ],
  rakete: [
    { d: 'M50 6 C66 20 68 46 64 70 L36 70 C32 46 34 20 50 6 Z', fill: '#e9eef6', stroke: '#1b1f2a', sw: 3 },
    { d: 'M50 30 A8 8 0 1 1 49.9 30 Z', fill: '#4a9ad6', stroke: '#1b1f2a', sw: 2 },
    { d: 'M36 56 L22 78 L37 72 Z M64 56 L78 78 L63 72 Z', fill: '#c2412d' },
    { d: 'M42 72 L50 94 L58 72 Z', fill: '#f2b632' },
  ],
  krone: [
    { d: 'M14 72 L20 30 L36 50 L50 20 L64 50 L80 30 L86 72 Z', fill: '#f2b632', stroke: '#8a6414', sw: 3 },
    { d: 'M14 72 L86 72 L86 84 L14 84 Z', fill: '#d9a43a', stroke: '#8a6414', sw: 3 },
    { d: 'M50 54 A6 6 0 1 1 49.9 54 Z', fill: '#c2412d' },
  ],
  pfote: [
    { d: 'M50 50 C66 50 78 66 72 80 C68 90 32 90 28 80 C22 66 34 50 50 50 Z', fill: '#6b4a2b' },
    { d: 'M24 46 A9 11 0 1 1 23.9 46 Z M42 32 A9 11 0 1 1 41.9 32 Z M58 32 A9 11 0 1 1 57.9 32 Z M76 46 A9 11 0 1 1 75.9 46 Z', fill: '#6b4a2b' },
  ],
}

const NS = 'http://www.w3.org/2000/svg'

/** SVG-Element für ein Motiv. Dekorativ (aria-hidden), wenn kein Titel übergeben wird. */
export function artSvg(key, { size = 48, title = '' } = {}) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('focusable', 'false')
  if (title) {
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', title)
  } else {
    svg.setAttribute('aria-hidden', 'true')
  }
  for (const s of ART[key] || []) {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', s.d)
    p.setAttribute('fill', s.fill || 'none')
    if (s.stroke) {
      p.setAttribute('stroke', s.stroke)
      p.setAttribute('stroke-width', String(s.sw || 2))
      p.setAttribute('stroke-linecap', 'round')
      p.setAttribute('stroke-linejoin', 'round')
    }
    svg.appendChild(p)
  }
  return svg
}

/** Motiv auf einen Canvas zeichnen; (x, y) = linke obere Ecke, size = Kantenlänge. */
export function drawArt(ctx, key, x, y, size, rotation = 0) {
  ctx.save()
  ctx.translate(x + size / 2, y + size / 2)
  ctx.rotate(rotation)
  ctx.scale(size / 100, size / 100)
  ctx.translate(-50, -50)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const s of ART[key] || []) {
    const path = new Path2D(s.d)
    if (s.fill) {
      ctx.fillStyle = s.fill
      ctx.fill(path)
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke
      ctx.lineWidth = s.sw || 2
      ctx.stroke(path)
    }
  }
  ctx.restore()
}
