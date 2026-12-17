import { getBoardSize } from './constants'

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)

/*
  Öğe modeli (canvas_json.items[]):
  Tüm öğelerde x/y öğenin MERKEZİdir (döndürme merkezden olsun diye offset kullanılır).
  {
    id, type: 'image' | 'text' | 'sticker' | 'slot',
    x, y, width, height, rotation,
    // image:   src, frame: 'polaroid' | 'plain' | 'taped' | 'none', shadow: boolean, caption?: string, source, credit?
    // text:    text, fontFamily, fontSize, fill, align
    // sticker: stickerId, src
    // slot:    frame
  }
*/

export function newImageItem({
  src,
  naturalWidth,
  naturalHeight,
  source,
  credit,
  frame = 'polaroid',
  orientation = 'portrait',
}) {
  const { width: bw, height: bh } = getBoardSize(orientation)
  const maxSide = 320
  const ratio = naturalWidth && naturalHeight ? naturalWidth / naturalHeight : 1
  const width = ratio >= 1 ? maxSide : Math.round(maxSide * ratio)
  const height = ratio >= 1 ? Math.round(maxSide / ratio) : maxSide
  const extra =
    frame === 'polaroid'
      ? { width: width + 28, height: height + 68 }
      : frame === 'plain' || frame === 'taped'
        ? { width: width + 16, height: height + 16 }
        : { width, height }

  return {
    id: uid(),
    type: 'image',
    x: bw / 2 + rand(-90, 90),
    y: bh / 2 + rand(-90, 90),
    rotation: frame === 'polaroid' || frame === 'taped' ? rand(-4, 4) : 0,
    src,
    source,
    credit: credit || null,
    frame,
    shadow: true,
    caption: '',
    cropX: 0.5,
    cropY: 0.5,
    cropScale: 1,
    ...extra,
  }
}

export function newTextItem(overrides = {}, orientation = 'portrait') {
  const { width: bw, height: bh } = getBoardSize(orientation)
  return {
    id: uid(),
    type: 'text',
    x: bw / 2,
    y: bh / 2,
    width: 460,
    height: 80,
    rotation: 0,
    text: '✦ 2027 Hayallerim ✦',
    fontFamily: 'Instrument Serif',
    fontSize: 60,
    fill: '#2a2438',
    align: 'center',
    ...overrides,
  }
}

export function newStickerItem(sticker, orientation = 'portrait') {
  const { width: bw, height: bh } = getBoardSize(orientation)
  return {
    id: uid(),
    type: 'sticker',
    stickerId: sticker.id || 'custom',
    src: sticker.src,
    x: bw / 2 + rand(-90, 90),
    y: bh / 2 + rand(-90, 90),
    width: sticker.w || 160,
    height: sticker.h || 160,
    rotation: String(sticker.id || '').startsWith('washi') ? rand(-10, 10) : rand(-5, 5),
  }
}

export function newCustomStickerItem({ src, naturalWidth, naturalHeight }, orientation = 'portrait') {
  const maxSide = 210
  const ratio = naturalWidth && naturalHeight ? naturalWidth / naturalHeight : 1
  const w = ratio >= 1 ? maxSide : Math.round(maxSide * ratio)
  const h = ratio >= 1 ? Math.round(maxSide / ratio) : maxSide
  return newStickerItem({ id: 'custom-sticker', src, w, h }, orientation)
}

function rand(min, max) {
  return Math.round(min + Math.random() * (max - min))
}

function gentleAestheticTilt(minAbs = 2, maxAbs = 5) {
  const mag = minAbs + Math.random() * (maxAbs - minAbs)
  const sign = Math.random() < 0.5 ? -1 : 1
  return Number((mag * sign).toFixed(1))
}

/**
 * "Şansıma" sürpriz fotoğraf öğesi: Tuvalin merkezine, uygun boyutta ve hafif estetik açıyla eklenir.
 */
export function newLuckyImageItem({
  src,
  naturalWidth,
  naturalHeight,
  source = 'unsplash',
  credit = null,
  frame = 'polaroid',
  caption = '',
  orientation = 'portrait',
}) {
  const { width: bw, height: bh } = getBoardSize(orientation)
  const item = newImageItem({
    src,
    naturalWidth,
    naturalHeight,
    source,
    credit,
    frame,
    orientation,
  })
  return {
    ...item,
    x: Math.round(bw / 2 + rand(-34, 34)),
    y: Math.round(bh / 2 + rand(-34, 34)),
    rotation: gentleAestheticTilt(2.2, 5.2),
    caption: caption || '',
  }
}

/**
 * "Şansıma" sürpriz 2027 dilek kartı öğesi: Tuvalin merkezine pastel Y2K kart olarak hafif estetik açıyla eklenir.
 */
export function newLuckyWishItem({
  text,
  category = '2027 Dileğim ✦',
  orientation = 'portrait',
}) {
  const { width: bw, height: bh } = getBoardSize(orientation)
  const palettes = [
    { cardBg: '#fff7fb', cardBorder: '#f3bfd9', fill: '#3d2c4e' },
    { cardBg: '#f8f5ff', cardBorder: '#d3c2f8', fill: '#33294a' },
    { cardBg: '#f3f9ff', cardBorder: '#b8dafc', fill: '#2c3852' },
    { cardBg: '#fffdf2', cardBorder: '#f2df9e', fill: '#3d3347' },
  ]
  const pal = palettes[Math.floor(Math.random() * palettes.length)]

  return newTextItem(
    {
      x: Math.round(bw / 2 + rand(-30, 30)),
      y: Math.round(bh / 2 + rand(-30, 30)),
      width: 390,
      rotation: gentleAestheticTilt(1.8, 4.5),
      text,
      fontFamily: 'Caveat',
      fontSize: 34,
      fill: pal.fill,
      align: 'center',
      shadow: true,
      cardBg: pal.cardBg,
      cardBorder: pal.cardBorder,
      cardBadge: `♥ ${category}`,
    },
    orientation,
  )
}

/**
 * 3 ana şablon modu:
 * - 'grid15' : 15'li Kolaj / Grid (Dikeyde 3x5, Yatayda 5x3)
 * - 'grid30' : 30'lu Büyük Pano  (Dikeyde 5x6, Yatayda 6x5)
 * - 'free'   : Sınırsız Serbest Tuval
 */
export function createTemplate(templateId, orientation = 'portrait') {
  const { width: bw, height: bh } = getBoardSize(orientation)
  const isLandscape = orientation === 'landscape'

  if (templateId === 'grid15') {
    const cols = isLandscape ? 5 : 3
    const rows = isLandscape ? 3 : 5
    const marginX = 34
    const topSpace = 86
    const bottomMargin = 32
    const gutter = 16
    const w = Math.round((bw - marginX * 2 - gutter * (cols - 1)) / cols)
    const h = Math.round((bh - topSpace - bottomMargin - gutter * (rows - 1)) / rows)

    const items = [
      newTextItem(
        {
          x: bw / 2,
          y: 46,
          width: bw - 120,
          text: '✦ 2027 · Vizyon Panom ✦',
          fontFamily: 'Instrument Serif',
          fontSize: 46,
          fill: '#2a2438',
        },
        orientation,
      ),
    ]

    const tilts = [-1.6, 1.2, -0.8, 1.5, -1.2]
    let idx = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = marginX + w / 2 + c * (w + gutter)
        const cy = topSpace + h / 2 + r * (h + gutter)
        items.push({
          id: uid(),
          type: 'slot',
          frame: 'polaroid',
          x: cx,
          y: cy,
          width: w,
          height: h,
          rotation: tilts[idx % tilts.length],
        })
        idx++
      }
    }

    // Köşelere zarif Y2K kurdele ve gümüş yıldız detayları
    items.push({
      id: uid(),
      type: 'sticker',
      stickerId: 'bow-pink',
      src: '/stickers/bow-pink.svg',
      x: marginX + 44,
      y: topSpace - 6,
      width: 92,
      height: 72,
      rotation: -14,
    })
    items.push({
      id: uid(),
      type: 'sticker',
      stickerId: 'chrome-star',
      src: '/stickers/chrome-star.svg',
      x: bw - marginX - 38,
      y: topSpace - 8,
      width: 68,
      height: 68,
      rotation: 12,
    })

    return { background: 'aura-y2k', items }
  }

  if (templateId === 'grid30') {
    const cols = isLandscape ? 6 : 5
    const rows = isLandscape ? 5 : 6
    const marginX = 24
    const topSpace = 72
    const bottomMargin = 24
    const gutter = 10
    const w = Math.round((bw - marginX * 2 - gutter * (cols - 1)) / cols)
    const h = Math.round((bh - topSpace - bottomMargin - gutter * (rows - 1)) / rows)

    const items = [
      newTextItem(
        {
          x: bw / 2,
          y: 38,
          width: bw - 100,
          text: '✦ 2027 · Hayal Kolajım ✦',
          fontFamily: 'Instrument Serif',
          fontSize: 38,
          fill: '#2a2438',
        },
        orientation,
      ),
    ]

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        items.push({
          id: uid(),
          type: 'slot',
          frame: 'plain',
          x: marginX + w / 2 + c * (w + gutter),
          y: topSpace + h / 2 + r * (h + gutter),
          width: w,
          height: h,
          rotation: 0,
        })
      }
    }

    return { background: 'dot-grid', items }
  }

  // Sınırsız Serbest Tuval (Free-form)
  return {
    background: 'aura-y2k',
    items: [
      newTextItem(
        {
          x: bw / 2,
          y: 96,
          text: '✦ 2027 Vizyon Panom ✦',
          fontFamily: 'Instrument Serif',
          fontSize: 68,
          width: Math.min(720, bw - 80),
          fill: '#2a2438',
        },
        orientation,
      ),
      {
        id: uid(),
        type: 'sticker',
        stickerId: 'bow-pink',
        src: '/stickers/bow-pink.svg',
        x: bw / 2 - 235,
        y: 92,
        width: 86,
        height: 68,
        rotation: -12,
      },
      {
        id: uid(),
        type: 'sticker',
        stickerId: 'chrome-star',
        src: '/stickers/chrome-star.svg',
        x: bw / 2 + 235,
        y: 88,
        width: 66,
        height: 66,
        rotation: 10,
      },
    ],
  }
}

/** Tuval yönü (Dikey <-> Yatay) değiştiğinde mevcut öğelerin konumunu orantılı taşır. */
export function reorientItems(items, fromOrientation, toOrientation) {
  if (fromOrientation === toOrientation) return items
  const from = getBoardSize(fromOrientation)
  const to = getBoardSize(toOrientation)
  const rx = to.width / from.width
  const ry = to.height / from.height
  return items.map((it) => ({
    ...it,
    x: Math.round(it.x * rx),
    y: Math.round(it.y * ry),
  }))
}

// Boş bir şablon çerçevesine fotoğraf yerleştir (çerçeve boyutu sabit korunur)
export function fillSlot(slot, { src, source, credit }) {
  return {
    id: uid(),
    type: 'image',
    x: slot.x,
    y: slot.y,
    width: slot.width,
    height: slot.height,
    rotation: slot.rotation,
    frame: slot.frame || 'plain',
    fromSlot: true,
    shadow: true,
    caption: '',
    cropX: 0.5,
    cropY: 0.5,
    cropScale: 1,
    src,
    source,
    credit: credit || null,
  }
}
