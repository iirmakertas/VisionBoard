import { useEffect, useMemo, useState } from 'react'
import { Download, Share2, X, Loader2 } from 'lucide-react'
import { UNLOCK_LABEL } from '../lib/constants'

export const STORY_W = 1080
export const STORY_H = 1920

/* ------------------------------------------------------------------ */
/*  Saf canvas yardımcıları                                            */
/* ------------------------------------------------------------------ */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

function drawCover(ctx, img, w, h) {
  const r = Math.max(w / img.width, h / img.height)
  const dw = img.width * r
  const dh = img.height * r
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

/**
 * Tüm tarayıcılarda (iOS Safari dahil, ctx.filter desteklemese bile) çalışan yoğun bulanıklaştırma:
 * kademeli küçült → kademeli büyüt.
 */
function heavyBlur(img, w, h, factor = 40) {
  let cur = canvas(w, h)
  drawCover(cur.getContext('2d'), img, w, h)
  let cw = w
  let ch = h
  const tw = w / factor
  while (cw / 2 >= tw) {
    cw /= 2
    ch /= 2
    const next = canvas(cw, ch)
    const nctx = next.getContext('2d')
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur, 0, 0, next.width, next.height)
    cur = next
  }
  while (cw * 2 <= w) {
    cw *= 2
    ch *= 2
    const next = canvas(cw, ch)
    const nctx = next.getContext('2d')
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur, 0, 0, next.width, next.height)
    cur = next
  }
  const out = canvas(w, h)
  const octx = out.getContext('2d')
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(cur, 0, 0, w, h)
  return out
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawFallbackBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, STORY_W, STORY_H)
  g.addColorStop(0, '#fbd6ea')
  g.addColorStop(0.5, '#d8cbff')
  g.addColorStop(1, '#bfe2ff')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, STORY_W, STORY_H)
  const blobs = [
    [220, 380, 480, 'rgba(255,244,202,0.55)'],
    [900, 900, 560, 'rgba(247,168,208,0.45)'],
    [280, 1600, 520, 'rgba(182,221,255,0.55)'],
  ]
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, c)
    rg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, STORY_W, STORY_H)
  }
}

function drawLock(ctx, cx, cy, s) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'
  ctx.lineWidth = s * 0.14
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, -s * 0.15, s * 0.32, Math.PI, 0)
  ctx.lineTo(s * 0.32, s * 0.1)
  ctx.moveTo(-s * 0.32, -s * 0.15)
  ctx.lineTo(-s * 0.32, s * 0.1)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  roundRect(ctx, -s * 0.5, s * 0.05, s, s * 0.75, s * 0.16)
  ctx.fill()
  ctx.fillStyle = 'rgba(186,148,236,0.95)'
  ctx.beginPath()
  ctx.arc(0, s * 0.36, s * 0.09, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-s * 0.035, s * 0.38, s * 0.07, s * 0.2)
  ctx.restore()
}

async function ensureFonts() {
  if (!document.fonts) return
  try {
    await Promise.all([
      document.fonts.load('700 120px "Playfair Display"'),
      document.fonts.load('italic 500 60px "Playfair Display"'),
      document.fonts.load('600 40px "Inter"'),
      document.fonts.load('700 56px "Caveat"'),
    ])
  } catch {
    /* yoksa sistem fontu kullanılır */
  }
}

/**
 * 1080x1920 (9:16) Instagram Story kartı üretir.
 * @param {{ boardDataUrl?: string|null, wishCount: number }} opts
 * @returns {Promise<Blob>}
 */
export async function generateStoryCard({ boardDataUrl, wishCount }) {
  await ensureFonts()
  const c = canvas(STORY_W, STORY_H)
  const ctx = c.getContext('2d')

  // 1) Arka plan: panonun yoğun bulanık hali
  let blurred = null
  if (boardDataUrl) {
    try {
      const img = await loadImage(boardDataUrl)
      blurred = heavyBlur(img, STORY_W, STORY_H, 48)
    } catch (e) {
      console.warn('Pano görseli alınamadı, varsayılan arka plan kullanılıyor.', e)
    }
  }
  if (blurred) ctx.drawImage(blurred, 0, 0)
  else drawFallbackBackground(ctx)

  // Okunabilirlik için sıcak bir ton katmanı
  const tint = ctx.createLinearGradient(0, 0, 0, STORY_H)
  tint.addColorStop(0, 'rgba(47,38,32,0.25)')
  tint.addColorStop(0.5, 'rgba(47,38,32,0.15)')
  tint.addColorStop(1, 'rgba(47,38,32,0.45)')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, STORY_W, STORY_H)

  // 2) Üst başlık
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.font = '600 34px "Inter", sans-serif'
  if ('letterSpacing' in ctx) ctx.letterSpacing = '10px'
  ctx.fillText('ZAMAN KAPSÜLÜ', STORY_W / 2, 250)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'

  // 3) Buzlu cam kart
  const cx = 110
  const cy = 560
  const cw = STORY_W - 220
  const ch = 820
  const radius = 64

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 80
  ctx.shadowOffsetY = 30
  roundRect(ctx, cx, cy, cw, ch, radius)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRect(ctx, cx, cy, cw, ch, radius)
  ctx.clip()
  if (blurred) {
    // kartın içi daha da bulanık + parlak (frosted)
    const extra = heavyBlur(blurred, STORY_W, STORY_H, 24)
    ctx.globalAlpha = 0.9
    ctx.drawImage(extra, 0, 0)
    ctx.globalAlpha = 1
  }
  const glass = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch)
  glass.addColorStop(0, 'rgba(255,255,255,0.38)')
  glass.addColorStop(1, 'rgba(255,255,255,0.14)')
  ctx.fillStyle = glass
  ctx.fillRect(cx, cy, cw, ch)
  // ince parlama
  const shine = ctx.createLinearGradient(0, cy, 0, cy + 200)
  shine.addColorStop(0, 'rgba(255,255,255,0.35)')
  shine.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = shine
  ctx.fillRect(cx, cy, cw, 200)
  ctx.restore()

  roundRect(ctx, cx + 1, cy + 1, cw - 2, ch - 2, radius)
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 3
  ctx.stroke()

  // 4) Kart içeriği
  drawLock(ctx, STORY_W / 2, cy + 150, 120)

  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(47,38,32,0.35)'
  ctx.shadowBlur = 20
  ctx.font = 'italic 500 64px "Playfair Display", serif'
  ctx.fillText('2027 için', STORY_W / 2, cy + 380)

  ctx.font = '700 170px "Playfair Display", serif'
  ctx.fillText(`${wishCount}`, STORY_W / 2, cy + 560)

  ctx.font = 'italic 500 64px "Playfair Display", serif'
  ctx.fillText('dilek kilitlendi 🔒', STORY_W / 2, cy + 650)
  ctx.shadowBlur = 0

  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(STORY_W / 2 - 120, cy + 700)
  ctx.lineTo(STORY_W / 2 + 120, cy + 700)
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.font = '600 42px "Inter", sans-serif'
  ctx.fillText(`Açılış: ${UNLOCK_LABEL}`, STORY_W / 2, cy + 770)

  // 5) Alt etiket
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = '700 64px "Caveat", cursive'
  ctx.fillText('#ZamanKapsülü2027', STORY_W / 2, STORY_H - 230)
  ctx.font = '500 30px "Inter", sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.fillText('Hayallerimi tasarladım, yıl sonuna kadar kilitledim.', STORY_W / 2, STORY_H - 165)

  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Kart oluşturulamadı.'))), 'image/png'),
  )
}

export function downloadBlob(blob, filename = 'zaman-kapsulu-2027.png') {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function fetchBlob(url) {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error('Kart indirilemedi.')
  return res.blob()
}

export async function shareBlob(blob) {
  const file = new File([blob], 'zaman-kapsulu-2027.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Zaman Kapsülü 2027', text: '2027 hayallerimi kilitledim 🔒' })
    return true
  }
  return false
}

export const canShareFiles = () => {
  try {
    const f = new File([new Blob()], 'x.png', { type: 'image/png' })
    return Boolean(navigator.canShare?.({ files: [f] }))
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ */
/*  Önizleme + indirme modalı                                          */
/* ------------------------------------------------------------------ */

export default function StoryCardGenerator({ blob, loading, onClose, title = 'Panon kilitlendi 🔒' }) {
  const [sharing, setSharing] = useState(false)
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob])
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])
  const shareable = useMemo(canShareFiles, [])

  const handleShare = async () => {
    if (!blob) return
    setSharing(true)
    try {
      const ok = await shareBlob(blob)
      if (!ok) downloadBlob(blob)
    } catch {
      /* kullanıcı iptal etti */
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="animate-sheet-in sm:animate-fade-up flex max-h-[100dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-cream-50 shadow-soft sm:rounded-3xl">
        <div className="flex items-center justify-between px-5 pt-5">
          <div>
            <h3 className="font-serif text-xl font-semibold">{title}</h3>
            <p className="text-sm text-ink-500">Story kartını indir ve paylaş.</p>
          </div>
          {onClose && (
            <button onClick={onClose} className="icon-btn" aria-label="Kapat">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex flex-1 items-center justify-center overflow-hidden p-5">
          <div className="relative aspect-[9/16] h-[55dvh] max-h-[560px] overflow-hidden rounded-2xl bg-cream-200 shadow-soft">
            {loading || !url ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-ink-500">
                <Loader2 className="h-7 w-7 animate-spin" />
                <span className="text-sm">Kart hazırlanıyor…</span>
              </div>
            ) : (
              <img src={url} alt="Kilitli pano story kartı" className="h-full w-full object-cover" />
            )}
          </div>
        </div>

        <div className="flex gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <button className="btn-primary flex-1" disabled={!blob} onClick={() => downloadBlob(blob)}>
            <Download className="h-4 w-4" /> PNG İndir
          </button>
          {shareable && (
            <button className="btn-accent flex-1" disabled={!blob || sharing} onClick={handleShare}>
              {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />} Paylaş
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
