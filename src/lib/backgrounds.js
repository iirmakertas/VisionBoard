// Arka plan dokularını harici dosya olmadan prosedürel olarak canvas üzerinde üretir
// ve özel yüklenen arka plan görselleri için cover + blur işleme sağlar.

const cache = new Map()

const PASTELS = {
  'pastel-rose': '#f5deda',
  'pastel-sage': '#dfe8dc',
  'pastel-sky': '#dce6ee',
  'pastel-lilac': '#e5dcef',
  'pastel-butter': '#f7ecc7',
  'pastel-champagne': '#f5ebd3',
  'pastel-plum': '#eadde4',
  'pastel-espresso': '#332623',
}

function seeded(seed = 7) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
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
  ctx.fillStyle = '#f5ece0'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = r() > 0.5 ? '#e8dbc6' : '#fcf8f2'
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

function linen() {
  const size = 128
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f1e7d8'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = 'rgba(138, 112, 86, 0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath()
    ctx.moveTo(0, i + 0.5)
    ctx.lineTo(size, i + 0.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(i + 0.5, 0)
    ctx.lineTo(i + 0.5, size)
    ctx.stroke()
  }
  return c
}

function grid() {
  const size = 40
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fbfaf6'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = '#d8cfc2'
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
  const r = seeded(5)
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = r() > 0.5 ? '#ffffff' : '#000000'
    ctx.globalAlpha = 0.025
    ctx.fillRect(r() * size, r() * size, 1, 1)
  }
  ctx.globalAlpha = 1
  return c
}

export function getBackgroundPattern(style) {
  if (cache.has(style)) return cache.get(style)
  let canvas
  if (style === 'cork') canvas = cork()
  else if (style === 'linen') canvas = linen()
  else if (style === 'grid') canvas = grid()
  else if (PASTELS[style]) canvas = solid(PASTELS[style])
  else canvas = paper()
  cache.set(style, canvas)
  return canvas
}

export const hasNotebookMargin = (style) => style === 'grid'

/**
 * Özel yüklenen arka plan görselini hedef tuval boyutuna `cover` olarak oturtur
 * ve tüm tarayıcılarda çalışan yumuşak bulanıklık (blur) uygular.
 */
export function renderCustomBackgroundCanvas(img, width, height, blurPx = 0) {
  if (!img) return null
  const out = makeCanvas(width, height)
  const ctx = out.getContext('2d')

  const scale = Math.max(width / img.width, height / img.height)
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = (width - dw) / 2
  const dy = (height - dh) / 2

  if (blurPx <= 0.5) {
    ctx.drawImage(img, dx, dy, dw, dh)
    return out
  }

  // Kademeli downscale/upscale blur: Safari dahil her cihazda hızlı ve CORS-güvenli
  const factor = Math.max(1.5, 1 + blurPx * 0.9)
  const smallW = Math.max(16, Math.round(width / factor))
  const smallH = Math.max(16, Math.round(height / factor))
  const temp = makeCanvas(smallW, smallH)
  const tctx = temp.getContext('2d')
  tctx.imageSmoothingEnabled = true
  tctx.imageSmoothingQuality = 'high'

  const sScale = Math.max(smallW / img.width, smallH / img.height)
  const sdw = img.width * sScale
  const sdh = img.height * sScale
  tctx.drawImage(img, (smallW - sdw) / 2, (smallH - sdh) / 2, sdw, sdh)

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  if ('filter' in ctx) {
    ctx.filter = `blur(${Math.min(12, blurPx * 0.45)}px)`
  }
  // Kenarlarda şeffaf boşluk kalmaması için hafif taşırarak çiz
  const bleed = Math.ceil(blurPx * 1.4)
  ctx.drawImage(temp, -bleed, -bleed, width + bleed * 2, height + bleed * 2)
  ctx.filter = 'none'
  return out
}
