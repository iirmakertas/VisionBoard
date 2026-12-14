import { useState } from 'react'
import { Lock, Download, LogOut, Hourglass, Loader2, ShieldCheck } from 'lucide-react'
import useCountdown from '../hooks/useCountdown'
import { UNLOCK_LABEL } from '../lib/constants'
import StoryCardGenerator, { fetchBlob, generateStoryCard } from './StoryCardGenerator'
import { useToast } from '../context/ToastContext'

function Unit({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-20 w-[4.5rem] items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white/70 shadow-soft backdrop-blur sm:h-28 sm:w-28">
        <span className="absolute inset-x-0 top-1/2 h-px bg-cream-200" />
        <span className="relative font-serif text-3xl font-semibold tabular-nums text-ink-900 sm:text-5xl">
          {String(value).padStart(2, '0')}
        </span>
      </div>
      <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-500 sm:text-xs">{label}</span>
    </div>
  )
}

export default function LockedVault({ board, cachedCard, onSignOut, onOpened }) {
  const toast = useToast()
  const t = useCountdown()
  const [card, setCard] = useState(null)
  const [loadingCard, setLoadingCard] = useState(false)
  const [showCard, setShowCard] = useState(false)

  const wishCount = board?.wish_count ?? 0

  const openCard = async () => {
    setShowCard(true)
    if (card) return
    if (cachedCard) return setCard(cachedCard)
    setLoadingCard(true)
    try {
      if (!board?.locked_card_url) throw new Error('no-url')
      setCard(await fetchBlob(board.locked_card_url))
    } catch {
      // Kayıtlı kart alınamadıysa (pano içeriği gizli olduğundan) genel bir kart üret
      try {
        setCard(await generateStoryCard({ boardDataUrl: null, wishCount }))
      } catch {
        toast.error('Kart oluşturulamadı. Lütfen tekrar dene.')
        setShowCard(false)
      }
    } finally {
      setLoadingCard(false)
    }
  }

  return (
    <div className="paper-bg relative min-h-full overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-terra-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-sage-400/25 blur-3xl" />

      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-terra-500 text-white shadow-softer">
            <Hourglass className="h-5 w-5" />
          </span>
          <span className="font-serif text-lg font-semibold">Zaman Kapsülü</span>
        </div>
        <button className="btn-ghost" onClick={onSignOut}>
          <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Çıkış</span>
        </button>
      </header>

      <main className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pb-16 pt-6 text-center sm:pt-12">
        <div className="animate-fade-up relative">
          <div className="absolute inset-0 animate-ping rounded-full bg-terra-400/20" style={{ animationDuration: '2.8s' }} />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-ink-900 text-cream-50 shadow-soft">
            <Lock className="h-9 w-9" />
          </span>
        </div>

        <h1 className="animate-fade-up mt-6 font-serif text-3xl font-semibold sm:text-5xl">Kapsülün mühürlü</h1>
        <p className="animate-fade-up mt-3 max-w-md text-ink-500">
          Panon ve dileklerin güvende. {UNLOCK_LABEL}’de yeniden buluşacaksınız.
        </p>

        {t.done ? (
          <div className="card mt-10 p-6">
            <p className="font-serif text-2xl">Zamanı geldi! 🎉</p>
            <button className="btn-accent mt-4" onClick={onOpened}>
              Kapsülü Aç
            </button>
          </div>
        ) : (
          <div className="animate-fade-up mt-10 flex items-start gap-2 sm:gap-4" aria-live="polite">
            <Unit value={t.days} label="Gün" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.hours} label="Saat" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.minutes} label="Dakika" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.seconds} label="Saniye" />
          </div>
        )}

        <div className="mt-10 grid w-full max-w-md grid-cols-2 gap-3">
          <div className="card p-5">
            <p className="font-serif text-4xl font-semibold text-terra-500">{wishCount}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-ink-500">Kilitli dilek</p>
          </div>
          <div className="card p-5">
            <p className="font-serif text-xl font-semibold leading-tight">{UNLOCK_LABEL}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-ink-500">Açılış tarihi</p>
          </div>
        </div>

        <button className="btn-primary mt-8 px-7 py-3.5 text-base" onClick={openCard} disabled={loadingCard}>
          {loadingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Story Kartını Tekrar İndir
        </button>

        <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-500">
          <ShieldCheck className="h-4 w-4 text-sage-500" /> İçerik sunucu tarafında da kilitli; açılış tarihine kadar kimse göremez.
        </p>
      </main>

      {showCard && (
        <StoryCardGenerator title="Kilitli Pano Kartın" blob={card} loading={loadingCard} onClose={() => setShowCard(false)} />
      )}
    </div>
  )
}
