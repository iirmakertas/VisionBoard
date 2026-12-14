// Arka plan dokularını harici dosya olmadan prosedürel olarak canvas üzerinde üretir
// ve özel yüklenen arka plan görselleri için cover + blur işleme sağlar.

const cache = new Map()

const PASTELS = {
  'pastel-rose': '#fde4ef',
  'pastel-lilac': '#ebe2ff',
  'pastel-sky': '#dceeff',
  'pastel-butter': '#fef5d4',
  'pastel-sage': '#e2f2ea',
  'pastel-champagne': '#f7efe0',
  'pastel-plum': '#efe4f5',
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

/**
 * Tam tuval boyutunda Soft Pinterest Y2K Pastel Aura + hafif noktalı dijital defter zemini üretir.
 */
export function renderAuraY2KCanvas(width = 900, height = 1200) {
  const key = `aura-y2k-${width}x${height}`
  if (cache.has(key)) return cache.get(key)

  const c = makeCanvas(width, height)
  const ctx = c.getContext('2d')

  // Süt beyazı baz
  ctx.fillStyle = '#fcfbff'
  ctx.fillRect(0, 0, width, height)

  // Pastel aura ışık bulutları (toz pembe, bebek mavisi, pastel lila, tereyağı sarısı)
  const clouds = [
    [width * 0.14, height * 0.16, Math.max(width, height) * 0.48, 'rgba(253, 206, 232, 0.65)'],
    [width * 0.86, height * 0.18, Math.max(width, height) * 0.5, 'rgba(202, 230, 255, 0.68)'],
    [width * 0.78, height * 0.82, Math.max(width, height) * 0.52, 'rgba(222, 208, 255, 0.62)'],
    [width * 0.22, height * 0.84, Math.max(width, height) * 0.46, 'rgba(254, 243, 199, 0.68)'],
    [width * 0.5, height * 0.5, Math.max(width, height) * 0.4, 'rgba(255, 255, 255, 0.55)'],
  ]

  for (const [x, y, r, color] of clouds) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, width, height)
  }

  // Zarif noktalı dijital defter dokusu
  ctx.fillStyle = 'rgba(155, 140, 201, 0.22)'
  const step = 28
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      ctx.beginPath()
      ctx.arc(x, y, 1.15, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  cache.set(key, c)
  return c
}

function dotGrid() {
  const size = 28
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fcfbff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = 'rgba(164, 150, 210, 0.34)'
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, 1.35, 0, Math.PI * 2)
  ctx.fill()
  return c
}

function grid() {
  const size = 36
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fbfaff'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = 'rgba(186, 174, 226, 0.38)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 0.5)
  ctx.lineTo(size, 0.5)
  ctx.moveTo(0.5, 0)
  ctx.lineTo(0.5, size)
  ctx.stroke()
  return c
}

function paper() {
  const size = 256
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  const r = seeded(23)
  ctx.fillStyle = '#fbf9fc'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = r() > 0.5 ? '#efeaf7' : '#ffffff'
    ctx.globalAlpha = 0.22 + r() * 0.25
    ctx.fillRect(r() * size, r() * size, 1.2, 1.2)
  }
  ctx.globalAlpha = 1
  return c
}

function linen() {
  const size = 128
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f6f2fb'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = 'rgba(155, 140, 200, 0.08)'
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

function cork() {
  const size = 256
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  const r = seeded(11)
  ctx.fillStyle = '#b98a5c'
  ctx.fillRect(0, 0, size, size)
  const tones = ['#9c6f43', '#a87b4e', '#c9a074', '#d4ae84']
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = tones[Math.floor(r() * tones.length)]
    ctx.globalAlpha = 0.35 + r() * 0.45
    ctx.fillRect(r() * size, r() * size, 2, 2)
  }
  ctx.globalAlpha = 1
  return c
}

function solid(color) {
  const size = 64
  const c = makeCanvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  const r = seeded(5)
  for (let i = 0; i < 100; i++) {
    ctx.fillStyle = r() > 0.5 ? '#ffffff' : '#9c8ec4'
    ctx.globalAlpha = 0.03
    ctx.fillRect(r() * size, r() * size, 1, 1)
  }
  ctx.globalAlpha = 1
  return c
}

export function getBackgroundPattern(style) {
  if (cache.has(style)) return cache.get(style)
  let canvas
  if (style === 'dot-grid') canvas = dotGrid()
  else if (style === 'grid') canvas = grid()
  else if (style === 'linen') canvas = linen()
  else if (style === 'cork') canvas = cork()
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
  const bleed = Math.ceil(blurPx * 1.4)
  ctx.drawImage(temp, -bleed, -bleed, width + bleed * 2, height + bleed * 2)
  ctx.filter = 'none'
  return out
}
