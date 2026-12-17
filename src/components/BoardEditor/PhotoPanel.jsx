import { useEffect, useRef, useState } from 'react'
import {
  Upload, Search, Loader2, ImageOff, Frame, Square, Image as ImageIcon, Paperclip, X, Clock, Sparkles,
} from 'lucide-react'
import { compressAndUpload } from '../../lib/imageUpload'
import { searchUnsplash, trackUnsplashDownload, isUnsplashConfigured } from '../../lib/unsplash'
import { useToast } from '../../context/ToastContext'
import { PinkHeartDiceIcon } from './LuckyCatDiceModal'

const DEFAULT_SUGGESTIONS = [
  'coffee',
  'nature',
  'minimal',
  'aesthetic',
  'travel',
  'ocean',
  'books',
  'pilates',
  'flowers',
  'sunset',
]

const RECENT_STORAGE_KEY = 'zk_unsplash_recent_v1'
const DISMISSED_SUGGESTIONS_KEY = 'zk_unsplash_dismissed_suggestions_v1'

function readJsonArray(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeJsonArray(key, arr) {
  try {
    if (!arr || arr.length === 0) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(arr))
  } catch {
    /* localStorage kotası aşılırsa sessizce geç */
  }
}

export default function PhotoPanel({ userId, boardId, onPick, onOpenLuckyPhoto, target, frame, setFrame }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [tab, setTab] = useState('upload')
  const [uploading, setUploading] = useState(0)

  const handleFiles = async (files) => {
    const list = Array.from(files || [])
    if (!list.length) return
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
    <div className="space-y-3.5">
      {onOpenLuckyPhoto && (
        <button
          type="button"
          onClick={onOpenLuckyPhoto}
          className="group relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-r from-[#fde4f1] via-[#efe5ff] to-[#e2f1ff] px-3.5 py-2.5 text-left shadow-softer transition hover:scale-[1.015] hover:shadow-soft active:scale-[0.98]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/95 bg-white/90 shadow-softer transition group-hover:rotate-12">
              <PinkHeartDiceIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink-900">Şansıma Fotoğraf</p>
              <p className="truncate text-[11px] text-ink-600">Şans kedisi estetik bir kare seçsin ♥</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-terra-600 ring-1 ring-terra-400/30">
            Zar At ✦
          </span>
        </button>
      )}

      <div className="rounded-2xl border border-gold-300/80 bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-ink-700">
        <strong className="text-plum-800">📌 Not:</strong> Çerçeve boyutu sabittir ve büyümez. Fotoğrafınız bu sabit alana
        sığacak şekilde yerleşir; ekledikten sonra fotoğrafı sürükleyerek çerçeve içinde konumlandırabilirsiniz.
      </div>

      {target && (
        <div className="rounded-2xl bg-terra-500/10 px-3 py-2 text-xs font-medium text-terra-600">
          {target.type === 'slot'
            ? 'Seçtiğin fotoğraf seçili çerçeveye yerleşecek.'
            : 'Seçtiğin fotoğraf mevcut görselin yerini alacak.'}
        </div>
      )}

      <div className="grid grid-cols-2 rounded-full bg-cream-200/80 p-1 text-xs font-semibold">
        {[
          ['upload', 'Cihazdan Yükle'],
          ['unsplash', 'Görsel Ara'],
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
                <span className="text-sm font-medium">Optimize edilip ekleniyor… ({uploading})</span>
              </>
            ) : (
              <>
                <Upload className="h-7 w-7 text-terra-500" />
                <span className="text-sm font-semibold">Fotoğrafları seç veya sürükle</span>
                <span className="text-xs text-ink-500">Sınırsız çoklu seçim · otomatik sıkıştırma</span>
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

  // Geçmiş Aramalar (localStorage kalıcı)
  const [recentSearches, setRecentSearches] = useState(() => readJsonArray(RECENT_STORAGE_KEY))
  // Önerilen arama etiketlerinden silinenler (localStorage kalıcı)
  const [dismissedSuggestions, setDismissedSuggestions] = useState(() =>
    readJsonArray(DISMISSED_SUGGESTIONS_KEY),
  )

  const abortRef = useRef(null)
  useEffect(() => () => abortRef.current?.abort(), [])

  const saveRecentTerm = (term) => {
    const clean = term.trim()
    if (!clean) return
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())
      const next = [clean, ...filtered].slice(0, 12)
      writeJsonArray(RECENT_STORAGE_KEY, next)
      return next
    })
  }

  const removeRecentTerm = (term) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term)
      writeJsonArray(RECENT_STORAGE_KEY, next)
      return next
    })
  }

  const clearAllRecent = () => {
    setRecentSearches([])
    writeJsonArray(RECENT_STORAGE_KEY, [])
  }

  const removeSuggestion = (term) => {
    setDismissedSuggestions((prev) => {
      const next = [...new Set([...prev, term])]
      try {
        localStorage.setItem(DISMISSED_SUGGESTIONS_KEY, JSON.stringify(next))
      } catch {
        /* geç */
      }
      return next
    })
  }

  const clearAllSuggestions = () => {
    setDismissedSuggestions(DEFAULT_SUGGESTIONS)
    try {
      localStorage.setItem(DISMISSED_SUGGESTIONS_KEY, JSON.stringify(DEFAULT_SUGGESTIONS))
    } catch {
      /* geç */
    }
  }

  const run = async (q, p = 1) => {
    const clean = q.trim()
    if (!clean) return
    if (p === 1) saveRecentTerm(clean)

    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    setLoading(true)
    setError('')
    try {
      const data = await searchUnsplash(clean, p, ac.signal)
      setResults((r) => (p === 1 ? data.results : [...r, ...data.results]))
      setTotalPages(data.totalPages)
      setPage(p)
      setSubmitted(clean)
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const resetSearchView = () => {
    abortRef.current?.abort()
    setQuery('')
    setSubmitted('')
    setResults([])
    setError('')
  }

  if (!isUnsplashConfigured) {
    return (
      <div className="rounded-2xl bg-cream-200/80 p-4 text-xs leading-relaxed text-ink-700">
        Görsel araması için <code className="rounded bg-white px-1">.env</code> dosyasına{' '}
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

  const visibleSuggestions = DEFAULT_SUGGESTIONS.filter(
    (s) =>
      !dismissedSuggestions.includes(s) &&
      !recentSearches.some((r) => r.toLowerCase() === s.toLowerCase()),
  )

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(query)
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <input
          className="input pl-10 pr-22 text-xs"
          placeholder="Örn: coffee, nature, minimal, travel…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          enterKeyHint="search"
        />
        {query && (
          <button
            type="button"
            onClick={resetSearchView}
            className="absolute right-14 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-300 hover:bg-cream-100 hover:text-ink-700"
            aria-label="Arama kutusunu temizle"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white"
        >
          Ara
        </button>
      </form>

      <div className="rounded-2xl border border-terra-400/35 bg-terra-400/10 px-3 py-2 text-xs leading-relaxed text-ink-700">
        <strong className="text-terra-600">💡 İpucu:</strong> Daha iyi sonuçlar için aramalarınızı{' '}
        <strong className="text-ink-900">İngilizce</strong> yapın (örn: <code className="rounded bg-white/80 px-1">coffee</code>,{' '}
        <code className="rounded bg-white/80 px-1">nature</code>, <code className="rounded bg-white/80 px-1">minimal</code>).
      </div>

      {/* Geçmiş Aramalar (Tekli × ile Silme ve Tümünü Temizle) */}
      {recentSearches.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-cream-200/90 bg-white/70 p-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              <Clock className="h-3 w-3 text-plum-700" /> Geçmiş Aramalar
            </span>
            <button
              type="button"
              onClick={clearAllRecent}
              className="text-[11px] font-semibold text-terra-600 transition hover:text-terra-500 hover:underline"
            >
              Temizle
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentSearches.map((term) => (
              <span
                key={term}
                className={`inline-flex items-center gap-1 rounded-full border py-1 pl-2.5 pr-1.5 text-xs transition ${
                  submitted.toLowerCase() === term.toLowerCase()
                    ? 'border-terra-400 bg-terra-400/15 font-semibold text-ink-900'
                    : 'border-cream-300 bg-white text-ink-700 hover:border-gold-400'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setQuery(term)
                    run(term)
                  }}
                  className="max-w-[140px] truncate text-left"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeRecentTerm(term)
                  }}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-cream-200 hover:text-red-500"
                  aria-label={`${term} aramasını geçmişten sil`}
                  title="Geçmişten sil"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Önerilen Aramalar (İstenmeyen öneriler de × veya Temizle ile kalıcı kaldırılabilir) */}
      {!submitted && visibleSuggestions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              <Sparkles className="h-3 w-3 text-terra-500" /> Önerilen Aramalar
            </span>
            <button
              type="button"
              onClick={clearAllSuggestions}
              className="text-[11px] font-medium text-ink-400 transition hover:text-terra-600 hover:underline"
            >
              Temizle
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleSuggestions.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 rounded-full border border-cream-300 bg-white py-1 pl-2.5 pr-1.5 text-xs text-ink-700 transition hover:border-gold-400"
              >
                <button
                  type="button"
                  onClick={() => {
                    setQuery(s)
                    run(s)
                  }}
                  className="text-left"
                >
                  {s}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeSuggestion(s)
                  }}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-ink-300 transition hover:bg-cream-200 hover:text-red-500"
                  aria-label={`${s} önerisini kaldır`}
                  title="Kaldır"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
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
          <a
            href="https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Unsplash
          </a>{' '}
          üzerinden sağlanmaktadır
        </p>
      )}
    </div>
  )
}
