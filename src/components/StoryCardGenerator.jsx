import { useEffect, useMemo, useState } from 'react'
import { Download, Share2, X, Loader2, Link2, Check } from 'lucide-react'
import { UNLOCK_LABEL } from '../lib/constants'

export const STORY_W = 1080
export const STORY_H = 1920
export const SITE_DOMAIN = 'www.visionboardtasarla.com.tr'
export const SITE_URL = `https://${SITE_DOMAIN}/`

/* ------------------------------------------------------------------ */
/*  Saf canvas yardımcıları (1080x1920 Full HD 9:16 Story Çıktısı)     */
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

function makeCanvas(w, h) {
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

function releaseCanvas(c) {
  if (!c) return
  c.width = 0
  c.height = 0
}

/**
 * Pikselleşme ve mobil Safari bellek aşımı olmadan kadifemsi yoğun bulanıklaştırma:
 * Önce düşük çözünürlüklü çalışma tuvaline alır, piramit küçültme/büyütme sırasında
 * her ara tuvali anında serbest bırakır.
 */
function heavyBlur(img, w, h, factor = 44) {
  const workW = Math.max(64, Math.round(w / 3))
  const workH = Math.max(64, Math.round(h / 3))
  let cur = makeCanvas(workW, workH)
  const firstCtx = cur.getContext('2d')
  firstCtx.imageSmoothingEnabled = true
  firstCtx.imageSmoothingQuality = 'high'
  drawCover(firstCtx, img, workW, workH)

  let cw = workW
  let ch = workH
  const tw = Math.max(12, w / factor)
  while (cw / 1.6 >= tw) {
    cw /= 1.6
    ch /= 1.6
    const next = makeCanvas(cw, ch)
    const nctx = next.getContext('2d')
    nctx.imageSmoothingEnabled = true
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur, 0, 0, next.width, next.height)
    releaseCanvas(cur)
    cur = next
  }
  while (cw * 1.6 <= workW) {
    cw *= 1.6
    ch *= 1.6
    const next = makeCanvas(cw, ch)
    const nctx = next.getContext('2d')
    nctx.imageSmoothingEnabled = true
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur, 0, 0, next.width, next.height)
    releaseCanvas(cur)
    cur = next
  }

  const out = makeCanvas(w, h)
  const octx = out.getContext('2d')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  if ('filter' in octx) {
    octx.filter = 'blur(14px)'
    octx.drawImage(cur, -28, -28, w + 56, h + 56)
    octx.filter = 'none'
  } else {
    octx.drawImage(cur, 0, 0, w, h)
  }
  releaseCanvas(cur)
  return out
}

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(',')
  const mimeMatch = parts[0]?.match(/:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg'
  const binary = atob(parts[1] || '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

function canvasToBlobSafe(canvas) {
  return new Promise((resolve, reject) => {
    const tryFallbackDataUrl = () => {
      try {
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
        resolve(dataUrlToBlob(dataUrl))
      } catch (err) {
        reject(err || new Error('Kart oluşturulamadı.'))
      }
    }

    if (!canvas.toBlob) {
      tryFallbackDataUrl()
      return
    }

    canvas.toBlob((pngBlob) => {
      if (pngBlob) {
        resolve(pngBlob)
        return
      }
      canvas.toBlob(
        (jpgBlob) => {
          if (jpgBlob) resolve(jpgBlob)
          else tryFallbackDataUrl()
        },
        'image/jpeg',
        0.92,
      )
    }, 'image/png')
  })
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
    [220, 380, 500, 'rgba(255,244,202,0.58)'],
    [900, 900, 580, 'rgba(247,168,208,0.48)'],
    [280, 1600, 540, 'rgba(182,221,255,0.58)'],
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
  ctx.strokeStyle = 'rgba(255,255,255,0.96)'
  ctx.lineWidth = s * 0.14
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, -s * 0.15, s * 0.32, Math.PI, 0)
  ctx.lineTo(s * 0.32, s * 0.1)
  ctx.moveTo(-s * 0.32, -s * 0.15)
  ctx.lineTo(-s * 0.32, s * 0.1)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.96)'
  roundRect(ctx, -s * 0.5, s * 0.05, s, s * 0.75, s * 0.18)
  ctx.fill()
  ctx.fillStyle = 'rgba(162,126,226,0.95)'
  ctx.beginPath()
  ctx.arc(0, s * 0.36, s * 0.09, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-s * 0.035, s * 0.38, s * 0.07, s * 0.2)
  ctx.restore()
}

function drawSparkleStar(ctx, cx, cy, r, fill = 'rgba(255,255,255,0.88)') {
  ctx.save()
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(cx, cy - r)
  ctx.quadraticCurveTo(cx + r * 0.15, cy - r * 0.15, cx + r, cy)
  ctx.quadraticCurveTo(cx + r * 0.15, cy + r * 0.15, cx, cy + r)
  ctx.quadraticCurveTo(cx - r * 0.15, cy + r * 0.15, cx - r, cy)
  ctx.quadraticCurveTo(cx - r * 0.15, cy - r * 0.15, cx, cy - r)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawDomainWatermarkPill(ctx) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '600 27px "Plus Jakarta Sans", sans-serif'
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.2px'
  const label = `✦  ${SITE_DOMAIN}  ✦`
  const textW = ctx.measureText(label).width
  const pillW = Math.min(STORY_W - 120, Math.max(580, Math.round(textW + 84)))
  const pillH = 68
  const pillX = (STORY_W - pillW) / 2
  const pillY = STORY_H - 186

  roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.fillText(label, STORY_W / 2, pillY + 44)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  ctx.restore()
}

/**
 * Daha önce eski alan adıyla (story-card.png) kaydedilmiş bir kilitli kart varsa,
 * kullanıcının bulanık pano arka planını koruyarak yalnızca alt filigran kapsülünü yeni alan adıyla günceller.
 */
export async function fetchOrUpgradeStoryCardBlob(url) {
  if (!url) throw new Error('no-url')
  if (url.includes('story-card-v2.png')) {
    return fetchBlob(url)
  }

  await ensureFonts()
  const img = await loadImage(url)
  const c = makeCanvas(STORY_W, STORY_H)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, STORY_W, STORY_H)

  // Eski kapsül alanını hemen altındaki yoğun bulanık arka plan şeridiyle pürüzsüzce kapat
  const patchX = 160
  const patchW = STORY_W - 320
  const pillY = STORY_H - 186
  const pillH = 68
  ctx.save()
  roundRect(ctx, patchX, pillY - 6, patchW, pillH + 12, (pillH + 12) / 2)
  ctx.clip()
  ctx.drawImage(img, patchX, pillY + pillH + 10, patchW, 28, patchX, pillY - 8, patchW, pillH + 16)
  ctx.restore()

  drawDomainWatermarkPill(ctx)

  try {
    return await canvasToBlobSafe(c)
  } finally {
    releaseCanvas(c)
  }
}

async function ensureFonts() {
  if (!document.fonts) return
  try {
    await Promise.all([
      document.fonts.load('700 160px "Playfair Display"'),
      document.fonts.load('italic 500 64px "Playfair Display"'),
      document.fonts.load('italic 400 72px "Instrument Serif"'),
      document.fonts.load('600 40px "Plus Jakarta Sans"'),
      document.fonts.load('700 60px "Caveat"'),
    ])
  } catch {
    /* sistem fontu yedeği kullanılır */
  }
}

/**
 * 1080x1920 (9:16 Full HD) Instagram Story kartı üretir.
 * @param {{ boardDataUrl?: string|null, wishCount: number }} opts
 * @returns {Promise<Blob>}
 */
export async function generateStoryCard({ boardDataUrl, wishCount }) {
  await ensureFonts()
  const c = makeCanvas(STORY_W, STORY_H)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  // 1) Arka plan: panonun pürüzsüz bulanık hali
  let blurred = null
  if (boardDataUrl) {
    try {
      const img = await loadImage(boardDataUrl)
      blurred = heavyBlur(img, STORY_W, STORY_H, 44)
    } catch {
      /* yedek aura arka planı kullanılır */
    }
  }
  if (blurred) ctx.drawImage(blurred, 0, 0)
  else drawFallbackBackground(ctx)

  // Yumuşak mor-gece okunabilirlik katmanı
  const tint = ctx.createLinearGradient(0, 0, 0, STORY_H)
  tint.addColorStop(0, 'rgba(54, 42, 82, 0.24)')
  tint.addColorStop(0.5, 'rgba(54, 42, 82, 0.16)')
  tint.addColorStop(1, 'rgba(42, 32, 68, 0.48)')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, STORY_W, STORY_H)

  // Dekoratif Y2K 4 köşeli yıldızlar
  drawSparkleStar(ctx, 150, 390, 26, 'rgba(255,255,255,0.75)')
  drawSparkleStar(ctx, 930, 470, 22, 'rgba(255,255,255,0.7)')
  drawSparkleStar(ctx, 175, 1480, 20, 'rgba(255,255,255,0.65)')
  drawSparkleStar(ctx, 915, 1420, 28, 'rgba(255,255,255,0.75)')

  // 2) Üst başlık
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(255,255,255,0.94)'
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif'
  if ('letterSpacing' in ctx) ctx.letterSpacing = '10px'
  ctx.fillText('✦ ZAMAN KAPSÜLÜ ✦', STORY_W / 2, 248)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'

  // 3) Buzlu cam (Glassmorphism) merkez kartı
  const cx = 104
  const cy = 510
  const cw = STORY_W - 208
  const ch = 850
  const radius = 68

  ctx.save()
  ctx.shadowColor = 'rgba(32, 22, 58, 0.28)'
  ctx.shadowBlur = 84
  ctx.shadowOffsetY = 30
  roundRect(ctx, cx, cy, cw, ch, radius)
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRect(ctx, cx, cy, cw, ch, radius)
  ctx.clip()
  if (blurred) {
    ctx.globalAlpha = 0.92
    ctx.drawImage(blurred, -18, -18, STORY_W + 36, STORY_H + 36)
    ctx.globalAlpha = 1
  }
  const glass = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch)
  glass.addColorStop(0, 'rgba(255,255,255,0.42)')
  glass.addColorStop(0.5, 'rgba(246,238,255,0.24)')
  glass.addColorStop(1, 'rgba(255,255,255,0.16)')
  ctx.fillStyle = glass
  ctx.fillRect(cx, cy, cw, ch)

  const shine = ctx.createLinearGradient(0, cy, 0, cy + 220)
  shine.addColorStop(0, 'rgba(255,255,255,0.42)')
  shine.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = shine
  ctx.fillRect(cx, cy, cw, 220)
  ctx.restore()

  roundRect(ctx, cx + 1.5, cy + 1.5, cw - 3, ch - 3, radius)
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'
  ctx.lineWidth = 3
  ctx.stroke()

  // 4) Kart içeriği
  drawLock(ctx, STORY_W / 2, cy + 148, 118)

  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(42, 32, 68, 0.35)'
  ctx.shadowBlur = 22
  ctx.font = 'italic 500 66px "Playfair Display", "Instrument Serif", serif'
  ctx.fillText('2027 için', STORY_W / 2, cy + 375)

  ctx.font = '700 172px "Playfair Display", serif'
  ctx.fillText(`${wishCount}`, STORY_W / 2, cy + 558)

  ctx.font = 'italic 500 64px "Playfair Display", "Instrument Serif", serif'
  ctx.fillText('dilek kilitlendi 🔒', STORY_W / 2, cy + 652)
  ctx.shadowBlur = 0

  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(STORY_W / 2 - 140, cy + 706)
  ctx.lineTo(STORY_W / 2 + 140, cy + 706)
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.96)'
  ctx.font = '600 40px "Plus Jakarta Sans", sans-serif'
  ctx.fillText(`Açılış: ${UNLOCK_LABEL}`, STORY_W / 2, cy + 776)

  // 5) Alt Etiket & Zarif Site Filigranı (www.visionboardtasarla.com.tr)
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.font = '700 62px "Caveat", cursive'
  ctx.fillText('#ZamanKapsülü2027', STORY_W / 2, STORY_H - 295)

  ctx.font = '500 29px "Plus Jakarta Sans", sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.fillText('Hayallerimi tasarladım, yıl sonuna kadar mühürledim.', STORY_W / 2, STORY_H - 235)

  // Buzlu cam filigran kapsülü
  drawDomainWatermarkPill(ctx)

  if (blurred) releaseCanvas(blurred)

  try {
    return await canvasToBlobSafe(c)
  } finally {
    releaseCanvas(c)
  }
}

export function downloadBlob(blob, filename = 'zaman-kapsulu-2027-story.png') {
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
  const file = new File([blob], 'zaman-kapsulu-2027-story.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: 'Zaman Kapsülü ✦ 2027 Vision Board',
      text: `2027 hayallerimi zaman kapsülüne kilitledim 🔒 Sen de kendi panonu tasarla: ${SITE_URL}`,
    })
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
/*  Önizleme + Tek Tıkla İndirme / Paylaşma Modalı                     */
/* ------------------------------------------------------------------ */

export default function StoryCardGenerator({ blob, loading, onClose, title = 'Panon kilitlendi 🔒' }) {
  const [sharing, setSharing] = useState(false)
  const [copied, setCopied] = useState(false)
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
      /* kullanıcı paylaşımı kapattı */
    } finally {
      setSharing(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      /* clipboard desteklenmiyorsa geç */
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-0 backdrop-blur-md sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="aura-card-bg animate-sheet-in sm:animate-fade-up flex max-h-[100dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/90 shadow-soft sm:rounded-3xl">
        <div className="flex items-center justify-between px-5 pt-5">
          <div>
            <h3 className="font-serif text-2xl italic text-ink-900">{title}</h3>
            <p className="text-xs text-ink-500">9:16 yüksek çözünürlüklü hikaye kartını indir ve paylaş ✦</p>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="icon-btn" aria-label="Kapat">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-5">
          <div className="relative aspect-[9/16] h-[52dvh] max-h-[540px] overflow-hidden rounded-2xl border border-white/90 bg-cream-100 shadow-soft">
            {loading || !url ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-ink-500">
                <Loader2 className="h-7 w-7 animate-spin text-terra-500" />
                <span className="text-xs font-medium">Story kartı hazırlanıyor…</span>
              </div>
            ) : (
              <img src={url} alt="Kilitli pano story kartı" className="h-full w-full object-cover" />
            )}
          </div>
        </div>

        <div className="space-y-2.5 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-2.5">
            <button type="button" className="btn-primary flex-1 text-xs sm:text-sm" disabled={!blob} onClick={() => downloadBlob(blob)}>
              <Download className="h-4 w-4" /> Görseli İndir (PNG)
            </button>
            {shareable && (
              <button type="button" className="btn-accent flex-1 text-xs sm:text-sm" disabled={!blob || sharing} onClick={handleShare}>
                {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />} Paylaş
              </button>
            )}
          </div>
          <button type="button" onClick={handleCopyLink} className="btn-ghost w-full py-2 text-xs">
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-sage-600" /> Site Linki Kopyalandı ({SITE_DOMAIN})
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-plum-700" /> Site Linkini Kopyala ({SITE_DOMAIN})
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
