import { useEffect, useRef, useState } from 'react'
import { Upload, Search, Loader2, ImageOff, Frame, Square, Image as ImageIcon, Paperclip } from 'lucide-react'
import { compressAndUpload } from '../../lib/imageUpload'
import { searchUnsplash, trackUnsplashDownload, isUnsplashConfigured } from '../../lib/unsplash'
import { useToast } from '../../context/ToastContext'

const SUGGESTIONS = ['seyahat', 'estetik kahve', 'deniz', 'kitap', 'pilates', 'barselona', 'mezuniyet', 'çiçek', 'sabah rutini', 'sanat']

export default function PhotoPanel({ userId, boardId, onPick, target, frame, setFrame }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [tab, setTab] = useState('upload')
  const [uploading, setUploading] = useState(0)

  const handleFiles = async (files) => {
    const list = Array.from(files || [])
    if (!list.length) return
    // Kapasite sınırı kaldırıldı: tekli çerçeve hedefi yoksa seçilen tüm fotoğraflar sıkıştırılıp eklenir
    const toProcess = target ? list.slice(0, 1) : list
    setUploading(toProcess.length)
    for (const file of toProcess) {
      try {
        const res = await compressAndUpload(file, { userId, boardId, kind: 'photo' })
        onPick({ src: res.url, naturalWidth: res.naturalWidth, naturalHeight: res.naturalHeight, source: 'upload' })
      } catch (e) {
        toast.error(e.message)
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      {target && (
        <div className="rounded-2xl bg-terra-500/10 px-3 py-2 text-xs font-medium text-terra-600">
          {target.type === 'slot' ? 'Seçtiğin fotoğraf çerçeveye yerleşecek.' : 'Seçtiğin fotoğraf mevcut görselin yerini alacak.'}
        </div>
      )}

      <div className="grid grid-cols-2 rounded-full bg-cream-200/80 p-1 text-xs font-semibold">
        {[
          ['upload', 'Cihazdan Yükle'],
          ['unsplash', 'Unsplash Arama'],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-full py-2 transition ${tab === id ? 'bg-white text-ink-900 shadow-softer' : 'text-ink-500'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {!target && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">Çerçeve Stili</p>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              ['polaroid', 'Polaroid', Frame],
              ['taped', 'Bantlı', Paperclip],
              ['plain', 'İnce', Square],
              ['none', 'Yok', ImageIcon],
            ].map(([id, label, Icon]) => (
              <button
                type="button"
                key={id}
                onClick={() => setFrame(id)}
                className={`flex flex-col items-center gap-1 rounded-2xl border px-1.5 py-2 text-[11px] font-medium transition ${
                  frame === id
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
      )}

      {tab === 'upload' ? (
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={!target}
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading > 0}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              handleFiles(e.dataTransfer.files)
            }}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gold-400/80 bg-white/75 px-4 py-8 text-center transition hover:border-terra-400 hover:bg-white"
          >
            {uploading > 0 ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-terra-500" />
                <span className="text-sm font-medium">WebP olarak sıkıştırılıp ekleniyor… ({uploading})</span>
              </>
            ) : (
              <>
                <Upload className="h-7 w-7 text-terra-500" />
                <span className="text-sm font-semibold">Fotoğrafları seç veya sürükle</span>
                <span className="text-xs text-ink-500">Sınırsız çoklu seçim · otomatik WebP sıkıştırma</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <UnsplashSearch onPick={onPick} />
      )}
    </div>
  )
}

function UnsplashSearch({ onPick }) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [results, setResults] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const abortRef = useRef(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const run = async (q, p = 1) => {
    if (!q.trim()) return
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    setLoading(true)
    setError('')
    try {
      const data = await searchUnsplash(q.trim(), p, ac.signal)
      setResults((r) => (p === 1 ? data.results : [...r, ...data.results]))
      setTotalPages(data.totalPages)
      setPage(p)
      setSubmitted(q.trim())
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (!isUnsplashConfigured) {
    return (
      <div className="rounded-2xl bg-cream-200/80 p-4 text-xs leading-relaxed text-ink-700">
        Unsplash araması için <code className="rounded bg-white px-1">.env</code> dosyasına{' '}
        <code className="rounded bg-white px-1">VITE_UNSPLASH_ACCESS_KEY</code> ekleyin.
      </div>
    )
  }

  const pick = (p) => {
    trackUnsplashDownload(p.downloadLocation)
    onPick({
      src: p.url,
      naturalWidth: p.width,
      naturalHeight: p.height,
      source: 'unsplash',
      credit: { author: p.author, url: p.authorUrl },
    })
    toast.success('Fotoğraf tuvale eklendi')
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(query)
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <input
          className="input pl-10 pr-16 text-xs"
          placeholder="Ör. Barselona, matcha, kitap…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          enterKeyHint="search"
        />
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-medium text-white"
        >
          Ara
        </button>
      </form>

      {!submitted && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => {
                setQuery(s)
                run(s)
              }}
              className="rounded-full border border-cream-300 bg-white px-2.5 py-1 text-xs text-ink-700 hover:border-gold-400"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

      {submitted && !loading && results.length === 0 && !error && (
        <div className="flex flex-col items-center gap-2 py-6 text-xs text-ink-500">
          <ImageOff className="h-6 w-6" /> “{submitted}” için sonuç bulunamadı.
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 lg:grid-cols-2">
        {results.map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => pick(p)}
            className="group relative aspect-[3/4] overflow-hidden rounded-xl"
            style={{ background: p.color }}
            title={p.alt}
          >
            <img src={p.thumb} alt={p.alt} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-4 text-left text-[10px] text-white opacity-0 transition group-hover:opacity-100">
              {p.author}
            </span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex justify-center py-3">
          <Loader2 className="h-5 w-5 animate-spin text-terra-500" />
        </div>
      )}

      {!loading && results.length > 0 && page < totalPages && (
        <button type="button" className="btn-ghost w-full text-xs" onClick={() => run(submitted, page + 1)}>
          Daha fazla göster
        </button>
      )}

      {results.length > 0 && (
        <p className="text-center text-[11px] text-ink-500">
          Fotoğraflar{' '}
          <a href="https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral" target="_blank" rel="noreferrer" className="underline">
            Unsplash
          </a>{' '}
          üzerinden
        </p>
      )}
    </div>
  )
}
