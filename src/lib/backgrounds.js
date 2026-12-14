// Arka plan dokularını harici dosya olmadan, prosedürel olarak canvas üzerinde üretir.
// Konva Rect'in fillPatternImage özelliği HTMLCanvasElement kabul eder.

const cache = new Map()

const PASTELS = {
  'pastel-rose': '#f6dcd6',
  'pastel-sage': '#dce6d5',
  'pastel-sky': '#d9e5ef',
  'pastel-lilac': '#e5dcef',
  'pastel-butter': '#f7ecc7',
}

// Deterministik rastgele (her render aynı doku)
function seeded(seed = 7) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function makeCanvas(size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return c
}

function cork() {
  const size = 256
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  const r = seeded(11)
  ctx.fillStyle = '#b98a5c'
  ctx.fillRect(0, 0, size, size)
  const tones = ['#9c6f43', '#a87b4e', '#c9a074', '#d4ae84', '#8a5f37', '#c39566']
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = tones[Math.floor(r() * tones.length)]
    ctx.globalAlpha = 0.35 + r() * 0.5
    const x = r() * size
    const y = r() * size
    const w = 1 + r() * 3.2
    const h = 1 + r() * 2.4
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, r() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  return c
}

function paper() {
  const size = 256
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  const r = seeded(23)
  ctx.fillStyle = '#f4ead8'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = r() > 0.5 ? '#e8dbc3' : '#fbf5ea'
    ctx.globalAlpha = 0.25 + r() * 0.35
    ctx.fillRect(r() * size, r() * size, 1.2, 1.2)
  }
  ctx.strokeStyle = '#dccbad'
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.12 + r() * 0.15
    ctx.beginPath()
    const x = r() * size
    const y = r() * size
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + r() * 10, y + r() * 6, x + 6 + r() * 14, y + r() * 4)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  return c
}

function grid() {
  const size = 40
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fbfaf6'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = '#c9d8e6'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 0.5)
  ctx.lineTo(size, 0.5)
  ctx.moveTo(0.5, 0)
  ctx.lineTo(0.5, size)
  ctx.stroke()
  return c
}

function solid(color) {
  const size = 64
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  // Çok hafif grenli doku
  const r = seeded(5)
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = r() > 0.5 ? '#ffffff' : '#000000'
    ctx.globalAlpha = 0.03
    ctx.fillRect(r() * size, r() * size, 1, 1)
  }
  ctx.globalAlpha = 1
  return c
}

export function getBackgroundPattern(style) {
  if (cache.has(style)) return cache.get(style)
  let canvas
  if (style === 'cork') canvas = cork()
  else if (style === 'grid') canvas = grid()
  else if (PASTELS[style]) canvas = solid(PASTELS[style])
  else canvas = paper()
  cache.set(style, canvas)
  return canvas
}

export const hasNotebookMargin = (style) => style === 'grid'
