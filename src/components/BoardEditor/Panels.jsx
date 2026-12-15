import { useMemo, useRef, useState } from 'react'
import {
  Check, LayoutGrid, Grid3x3, Sparkles, Upload, Loader2, Search,
  RectangleVertical, RectangleHorizontal, Trash2, ImagePlus, Sliders,
} from 'lucide-react'
import { STICKERS, STICKER_CATEGORIES, BACKGROUNDS } from '../../lib/constants'
import { compressAndUpload } from '../../lib/imageUpload'
import { useToast } from '../../context/ToastContext'

const CUSTOM_STICKERS_KEY = 'zk_custom_stickers_v1'

function loadSavedCustomStickers() {
  try {
    const raw = localStorage.getItem(CUSTOM_STICKERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveCustomStickersList(list) {
  try {
    localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(list.slice(0, 24)))
  } catch {
    /* localStorage kotası dolarsa sessizce geç */
  }
}

/* ------------------------------------------------------------------ */
/*  Sticker Paneli (44 Hazır SVG + 7 Kategori + Özel Sticker Yükleme)  */
/* ------------------------------------------------------------------ */

export function StickerPanel({ userId, boardId, onAdd, onAddCustom }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [uploading, setUploading] = useState(false)
  const [customStickers, setCustomStickers] = useState(loadSavedCustomStickers)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return STICKERS.filter((s) => {
      const catOk = category === 'all' || s.category === category
      const qOk = !q || s.label.toLowerCase().includes(q)
      return catOk && qOk
    })
  }, [category, query])

  const handleUploadSticker = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await compressAndUpload(file, { userId, boardId, kind: 'sticker' })
      onAddCustom({ src: res.url, naturalWidth: res.naturalWidth, naturalHeight: res.naturalHeight })
      const entry = {
        id: `custom-${Date.now()}`,
        label: file.name.replace(/\.[^.]+$/, '') || 'Özel Çıkartma',
        src: res.url,
        naturalWidth: res.naturalWidth,
        naturalHeight: res.naturalHeight,
      }
      const next = [entry, ...customStickers]
      setCustomStickers(next)
      saveCustomStickersList(next)
      toast.success('Özel çıkartma tuvale eklendi ✨')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removeSavedCustom = (id) => {
    const next = customStickers.filter((c) => c.id !== id)
    setCustomStickers(next)
    saveCustomStickersList(next)
  }

  return (
    <div className="space-y-3.5">
      {/* Özel Sticker Yükle */}
      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/webp,image/jpeg,image/gif"
          className="hidden"
          onChange={handleUploadSticker}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-gold-400 bg-gold-100/45 px-3.5 py-2.5 text-xs font-semibold text-plum-800 transition hover:bg-gold-100"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-terra-500" /> Çıkartma hazırlanıyor…
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 text-terra-500" /> Kendi Çıkartmanı Yükle (PNG / WebP / JPG)
            </>
          )}
        </button>
      </div>

      {/* Kullanıcının Yüklediği Özel Stickerlar */}
      {customStickers.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
            Yüklediklerim ({customStickers.length})
          </p>
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-3">
            {customStickers.map((cs) => (
              <div key={cs.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onAddCustom(cs)}
                  title={cs.label}
                  className="flex aspect-square w-full items-center justify-center rounded-2xl border border-cream-200 bg-white p-2 transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-softer"
                >
                  <img src={cs.src} alt={cs.label} className="max-h-full max-w-full object-contain" />
                </button>
                <button
                  type="button"
                  onClick={() => removeSavedCustom(cs.id)}
                  className="absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-ink-900 text-white shadow group-hover:flex"
                  aria-label="Kaldır"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Arama */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Çıkartma ara (ör. kedi, fiyonk, yıldız, kahve)…"
          className="input py-2 pl-9 text-xs"
        />
      </div>

      {/* Kategori Sekmeleri */}
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        {STICKER_CATEGORIES.map((cat) => (
          <button
            type="button"
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              category === cat.id
                ? 'bg-ink-900 text-cream-50 shadow-softer'
                : 'border border-cream-300 bg-white/80 text-ink-700 hover:border-gold-400'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Sticker Izgarası */}
      <div className="grid grid-cols-4 gap-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <button
            type="button"
            key={s.id}
            onClick={() => onAdd(s)}
            title={s.label}
            className="flex aspect-square flex-col items-center justify-center rounded-2xl border border-cream-200 bg-white/90 p-2 transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-softer active:scale-95"
          >
            <img src={s.src} alt={s.label} className="max-h-[78%] max-w-full object-contain" draggable={false} />
            <span className="mt-1 w-full truncate text-center text-[10px] text-ink-500">{s.label}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="py-4 text-center text-xs text-ink-500">Aramana uygun çıkartma bulunamadı.</p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Arka Plan Paneli (Hazır Dokular + Özel Yükleme + Blur & Opacity)   */
/* ------------------------------------------------------------------ */

const PREVIEW_STYLE = {
  'aura-y2k': {
    backgroundImage:
      'radial-gradient(rgba(164,150,210,0.35) 1px, transparent 1px), linear-gradient(135deg, #fde2ef 0%, #e7deff 50%, #d8edff 100%)',
    backgroundSize: '8px 8px, 100% 100%',
  },
  'dot-grid': {
    backgroundColor: '#fcfbff',
    backgroundImage: 'radial-gradient(rgba(164,150,210,0.45) 1.2px, transparent 1.2px)',
    backgroundSize: '8px 8px',
  },
  cork: {
    backgroundColor: '#b98a5c',
    backgroundImage: 'radial-gradient(#8a5f37 1px, transparent 1.6px)',
    backgroundSize: '6px 6px',
  },
  paper: {
    backgroundColor: '#fbf9fc',
    backgroundImage: 'radial-gradient(#e7e1f2 0.8px, transparent 1px)',
    backgroundSize: '5px 5px',
  },
  linen: {
    backgroundColor: '#f6f2fb',
    backgroundImage:
      'repeating-linear-gradient(0deg, rgba(155,140,200,0.12) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(155,140,200,0.12) 0 1px, transparent 1px 4px)',
  },
  grid: {
    backgroundColor: '#fbfaff',
    backgroundImage:
      'linear-gradient(rgba(186,174,226,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(186,174,226,0.45) 1px, transparent 1px)',
    backgroundSize: '10px 10px',
  },
}

export function BackgroundPanel({ userId, boardId, backgroundConfig, onChangeConfig }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  const isCustom = backgroundConfig?.type === 'custom' && Boolean(backgroundConfig?.customSrc)
  const activePreset = backgroundConfig?.presetId || 'aura-y2k'
  const blur = typeof backgroundConfig?.blur === 'number' ? backgroundConfig.blur : 0
  const opacity = typeof backgroundConfig?.opacity === 'number' ? backgroundConfig.opacity : 1

  const handleUploadBg = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await compressAndUpload(file, { userId, boardId, kind: 'background' })
      onChangeConfig({
        ...backgroundConfig,
        type: 'custom',
        customSrc: res.url,
      })
      toast.success('Özel arka plan uygulandı ✨')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="space-y-4">
      {/* Özel Arka Plan Yükleme */}
      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleUploadBg}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-gold-400 bg-gold-100/45 px-3.5 py-3 text-xs font-semibold text-plum-800 transition hover:bg-gold-100"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-terra-500" /> Görsel optimize ediliyor…
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4 text-terra-500" /> Kendi Arka Planını Yükle
            </>
          )}
        </button>

        {isCustom && (
          <div className="mt-2.5 flex items-center gap-3 rounded-2xl border border-terra-400/50 bg-white/90 p-2.5">
            <img
              src={backgroundConfig.customSrc}
              alt="Özel arka plan"
              className="h-12 w-10 rounded-xl object-cover shadow-softer"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink-900">Özel Görsel Aktif</p>
              <p className="text-[11px] text-ink-500">Tuvale tam sığdırıldı</p>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-xl bg-cream-100 px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 hover:bg-cream-200"
            >
              Değiştir
            </button>
          </div>
        )}
      </div>

      {/* Bulanıklık & Opaklık Kontrolleri */}
      <div className="space-y-3 rounded-2xl border border-cream-200 bg-white/85 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
          <Sliders className="h-3.5 w-3.5 text-terra-500" /> Doku & Görsel Efektleri
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <span className="text-ink-500">Bulanıklık</span>
            <span className="tabular-nums font-medium text-ink-700">{blur}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={blur}
            onChange={(e) => onChangeConfig({ ...backgroundConfig, blur: Number(e.target.value) })}
            className="mt-1 w-full accent-terra-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <span className="text-ink-500">Opaklık</span>
            <span className="tabular-nums font-medium text-ink-700">%{Math.round(opacity * 100)}</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => onChangeConfig({ ...backgroundConfig, opacity: Number(e.target.value) })}
            className="mt-1 w-full accent-terra-500"
          />
        </div>
      </div>

      {/* Hazır Dokular ve Editorial Tonlar */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">Hazır Dokular & Tonlar</p>
        <div className="grid grid-cols-4 gap-2.5 lg:grid-cols-2">
          {BACKGROUNDS.map((b) => {
            const selected = !isCustom && activePreset === b.id
            return (
              <button
                type="button"
                key={b.id}
                onClick={() =>
                  onChangeConfig({
                    ...backgroundConfig,
                    type: 'preset',
                    presetId: b.id,
                  })
                }
                className="group text-center"
              >
                <span
                  className={`relative block aspect-[3/4] w-full rounded-2xl border-2 shadow-softer transition ${
                    selected ? 'border-terra-500 ring-2 ring-terra-400/25' : 'border-white group-hover:border-gold-300'
                  }`}
                  style={PREVIEW_STYLE[b.id] || { background: b.preview }}
                >
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-terra-500 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </span>
                <span className="mt-1 block truncate text-[11px] font-medium text-ink-700">{b.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Şablon ve Tuval Yönü Paneli (15'li / 30'lu / Sınırsız + Dikey/Yatay) */
/* ------------------------------------------------------------------ */

export const TEMPLATE_OPTIONS = [
  {
    id: 'grid15',
    badge: '15 Çerçeve',
    title: '15’li Estetik Kolaj',
    desc: 'Kurdele ve yıldız detaylı, polaroid çerçeveli 15’li kolaj düzeni.',
    icon: LayoutGrid,
  },
  {
    id: 'grid30',
    badge: '30 Çerçeve',
    title: '30’lu Büyük Pano',
    desc: 'Tüm yılın hedeflerini tek bakışta toplayan 30’lu büyük vizyon panosu.',
    icon: Grid3x3,
  },
  {
    id: 'free',
    badge: 'Sınırsız',
    title: 'Sınırsız Serbest Tuval',
    desc: 'İstediğin kadar fotoğraf, el yazısı not ve çıkartma ile özgür yerleşim.',
    icon: Sparkles,
  },
]

export function TemplatePanel({ orientation, onChangeOrientation, onApply }) {
  return (
    <div className="space-y-4">
      {/* Yön Seçimi */}
      <div className="rounded-2xl border border-cream-200 bg-white/85 p-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Tuval Yönü</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[
            { id: 'portrait', label: 'Dikey (3:4)', icon: RectangleVertical },
            { id: 'landscape', label: 'Yatay (4:3)', icon: RectangleHorizontal },
          ].map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => onChangeOrientation(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                orientation === id
                  ? 'border-terra-500 bg-terra-500/10 text-terra-600'
                  : 'border-cream-300 bg-white text-ink-700 hover:border-gold-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Şablon Modu */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Pano Düzeni</p>
        {TEMPLATE_OPTIONS.map(({ id, badge, title, desc, icon: Icon }) => (
          <button
            type="button"
            key={id}
            onClick={() => onApply(id)}
            className="flex w-full items-start gap-3 rounded-2xl border border-cream-200 bg-white/90 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-softer"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-100/70 text-terra-600">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="font-serif text-base font-semibold text-ink-900">{title}</span>
                <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-ink-700">
                  {badge}
                </span>
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-ink-500">{desc}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
