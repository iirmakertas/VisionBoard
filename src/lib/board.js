import { BOARD_WIDTH, BOARD_HEIGHT } from './constants'

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)

/*
  Öğe modeli (canvas_json.items[]):
  Tüm öğelerde x/y öğenin MERKEZİdir (döndürme merkezden olsun diye offset kullanılır).
  {
    id, type: 'image' | 'text' | 'sticker' | 'slot',
    x, y, width, height, rotation,
    // image:   src, frame: 'polaroid' | 'plain' | 'none', source: 'upload' | 'unsplash', credit?
    // text:    text, fontFamily, fontSize, fill, align
    // sticker: stickerId, src
    // slot:    frame  (şablondaki boş çerçeve)
  }
*/

export function newImageItem({ src, naturalWidth, naturalHeight, source, credit, frame = 'polaroid' }) {
  const maxSide = 380
  const ratio = naturalWidth && naturalHeight ? naturalWidth / naturalHeight : 1
  const width = ratio >= 1 ? maxSide : Math.round(maxSide * ratio)
  const height = ratio >= 1 ? Math.round(maxSide / ratio) : maxSide
  const extra = frame === 'polaroid' ? { width: width + 32, height: height + 80 } : { width, height }
  return {
    id: uid(),
    type: 'image',
    x: BOARD_WIDTH / 2 + rand(-60, 60),
    y: BOARD_HEIGHT / 2 + rand(-60, 60),
    rotation: rand(-4, 4),
    src,
    source,
    credit: credit || null,
    frame,
    ...extra,
  }
}

export function newTextItem(overrides = {}) {
  return {
    id: uid(),
    type: 'text',
    x: BOARD_WIDTH / 2,
    y: BOARD_HEIGHT / 2,
    width: 460,
    height: 80,
    rotation: 0,
    text: '2027 benim yılım ✨',
    fontFamily: 'Caveat',
    fontSize: 64,
    fill: '#2f2620',
    align: 'center',
    ...overrides,
  }
}

export function newStickerItem(sticker) {
  return {
    id: uid(),
    type: 'sticker',
    stickerId: sticker.id,
    src: sticker.src,
    x: BOARD_WIDTH / 2 + rand(-80, 80),
    y: BOARD_HEIGHT / 2 + rand(-80, 80),
    width: sticker.w,
    height: sticker.h,
    rotation: sticker.id.startsWith('washi') ? rand(-12, 12) : rand(-6, 6),
  }
}

function rand(min, max) {
  return Math.round(min + Math.random() * (max - min))
}

export function createTemplate(templateId) {
  if (templateId === 'polaroid6') {
    const items = []
    const cols = [235, 665]
    const rows = [215, 600, 985]
    const tilts = [-4, 3, 2, -3, -2, 4]
    let i = 0
    for (const y of rows) {
      for (const x of cols) {
        items.push({ id: uid(), type: 'slot', frame: 'polaroid', x, y, width: 330, height: 360, rotation: tilts[i] })
        items.push({
          id: uid(),
          type: 'sticker',
          stickerId: i % 2 ? 'washi-sage' : 'washi-rose',
          src: i % 2 ? '/stickers/washi-sage.svg' : '/stickers/washi-rose.svg',
          x: x + (i % 2 ? 20 : -20),
          y: y - 178,
          width: 150,
          height: 42,
          rotation: tilts[i] * -2,
        })
        i++
      }
    }
    return { background: 'cork', items }
  }

  if (templateId === 'collage9') {
    const items = []
    const margin = 40
    const gutter = 20
    const w = (BOARD_WIDTH - margin * 2 - gutter * 2) / 3
    const h = (BOARD_HEIGHT - margin * 2 - gutter * 2) / 3
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        items.push({
          id: uid(),
          type: 'slot',
          frame: 'plain',
          x: margin + w / 2 + c * (w + gutter),
          y: margin + h / 2 + r * (h + gutter),
          width: w,
          height: h,
          rotation: 0,
        })
      }
    }
    return { background: 'paper', items }
  }

  // Serbest tuval
  return {
    background: 'paper',
    items: [newTextItem({ y: 110, text: '2027 Vision Board', fontFamily: 'Playfair Display', fontSize: 72, width: 700 })],
  }
}

// Boş bir şablon çerçevesine fotoğraf yerleştir
export function fillSlot(slot, { src, source, credit }) {
  return {
    id: uid(),
    type: 'image',
    x: slot.x,
    y: slot.y,
    width: slot.width,
    height: slot.height,
    rotation: slot.rotation,
    frame: slot.frame,
    src,
    source,
    credit: credit || null,
  }
}
