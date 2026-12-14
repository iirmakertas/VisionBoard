import { useEffect, useMemo, useRef, useState } from 'react'
import { Lock, Unlock, Download, LogOut, Loader2, ShieldCheck, Zap, RotateCcw, Sparkles } from 'lucide-react'
import useCountdown from '../hooks/useCountdown'
import { UNLOCK_DATE, UNLOCK_LABEL } from '../lib/constants'
import StoryCardGenerator, { fetchBlob, generateStoryCard } from './StoryCardGenerator'
import ConfettiBurst from './ConfettiBurst'
import { useToast } from '../context/ToastContext'

function Unit({ value, label, highlight = false }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-20 w-[4.4rem] items-center justify-center overflow-hidden rounded-3xl border border-white/90 bg-white/75 shadow-soft backdrop-blur-xl transition sm:h-28 sm:w-28 ${
          highlight ? 'ring-2 ring-terra-400/60' : 'ring-1 ring-cream-200/80'
        }`}
      >
        <span className="pointer-events-none absolute inset-x-2 top-1/2 h-px bg-cream-300/75" />
        <span className="relative font-serif text-4xl italic tabular-nums text-ink-900 sm:text-5xl">
          {String(value).padStart(2, '0')}
        </span>
      </div>
      <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-500 sm:text-xs">
        ✦ {label}
      </span>
    </div>
  )
}

export default function LockedVault({
  board,
  cachedCard,
  onSignOut,
  onOpened,
  isDemo = false,
  unlockDate,
  blurredPreviewUrl = null,
  onResetDemo,
}) {
  const toast = useToast()
  const targetDate = useMemo(() => unlockDate || UNLOCK_DATE, [unlockDate])
  const t = useCountdown(targetDate)

  const [card, setCard] = useState(null)
  const [loadingCard, setLoadingCard] = useState(false)
  const [showCard, setShowCard] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const autoOpenedRef = useRef(false)

  const wishCount = board?.wish_count ?? 0

  const triggerUnlockReveal = () => {
    if (autoOpenedRef.current) return
    autoOpenedRef.current = true
    setCelebrating(true)
    setTimeout(() => {
      onOpened?.()
    }, 1500)
  }

  // Demo modunda 10 saniyelik geri sayım bittiğinde kapsülü otomatik olarak konfetiyle aç!
  useEffect(() => {
    if (isDemo && t.done && !autoOpenedRef.current) {
      triggerUnlockReveal()
    }
  }, [isDemo, t.done])

  const openCard = async () => {
    setShowCard(true)
    if (card) return
    if (cachedCard) return setCard(cachedCard)
    setLoadingCard(true)
    try {
      if (!board?.locked_card_url) throw new Error('no-url')
      setCard(await fetchBlob(board.locked_card_url))
    } catch {
      try {
        setCard(await generateStoryCard({ boardDataUrl: blurredPreviewUrl, wishCount }))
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
      {celebrating && <ConfettiBurst count={56} />}

      <div className="pointer-events-none absolute -left-24 top-20 h-80 w-80 rounded-full bg-[#ffd5eb]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-[#cde7ff]/65 blur-3xl" />

      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] text-base text-white shadow-softer">
            ✦
          </span>
          <span className="font-serif text-2xl italic text-ink-900">Zaman Kapsülü</span>
        </div>

        <div className="flex items-center gap-2">
          {isDemo && onResetDemo && (
            <button type="button" className="btn-ghost px-3.5 py-2 text-xs" onClick={onResetDemo}>
              <RotateCcw className="h-3.5 w-3.5 text-plum-700" />
              <span>Demo Kilidini Sıfırla (Editöre Dön)</span>
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onSignOut}>
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Çıkış</span>
          </button>
        </div>
      </header>

      <main className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pb-16 pt-4 text-center sm:pt-8">
        {isDemo && (
          <span className="chrome-pill mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-plum-800">
            <Zap className="h-3.5 w-3.5 text-terra-500" /> Demo Test Modu · 10 Saniyelik Geri Sayım
          </span>
        )}

        {/* Bulanık Kilitli Pano Buzlu Cam İkonu / Önizlemesi */}
        <div className="animate-fade-up relative">
          {blurredPreviewUrl && (
            <div className="mb-5 overflow-hidden rounded-3xl border-2 border-white/90 bg-white/60 p-2 shadow-soft backdrop-blur-xl">
              <div className="relative h-36 w-28 overflow-hidden rounded-2xl sm:h-44 sm:w-32">
                <img
                  src={blurredPreviewUrl}
                  alt="Bulanık kilitli pano"
                  className="h-full w-full scale-125 object-cover blur-xl saturate-125"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-white/30 backdrop-blur-md">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/90 bg-white/80 text-plum-800 shadow-softer">
                    {celebrating ? <Unlock className="h-6 w-6 text-terra-500" /> : <Lock className="h-6 w-6" />}
                  </span>
                </div>
              </div>
            </div>
          )}

          {!blurredPreviewUrl && (
            <div className="relative inline-flex">
              <div
                className="absolute inset-0 animate-ping rounded-full bg-terra-400/25"
                style={{ animationDuration: '2.6s' }}
              />
              <span className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/90 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] text-white shadow-soft">
                {celebrating ? <Unlock className="h-9 w-9" /> : <Lock className="h-9 w-9" />}
              </span>
            </div>
          )}
        </div>

        <h1 className="animate-fade-up mt-3 font-serif text-4xl italic text-ink-900 sm:text-6xl">
          {celebrating ? '✦ Kapsülün Açılıyor! ✦' : 'Kapsülün Mühürlü ✦'}
        </h1>
        <p className="animate-fade-up mt-2.5 max-w-md text-sm text-ink-500 sm:text-base">
          {celebrating
            ? 'Hazır ol, hayallerin ve dilek listen şimdi açılıyor…'
            : isDemo
              ? '10 saniye sonunda kapsülün konfeti yağmuruyla otomatik açılacak!'
              : `Panon ve dileklerin güvende. ${UNLOCK_LABEL} gecesinde yeniden buluşacaksınız.`}
        </p>

        {celebrating || t.done ? (
          <div className="card animate-fade-up mt-8 flex flex-col items-center p-7">
            <Sparkles className="h-8 w-8 text-terra-500" />
            <p className="mt-2 font-serif text-3xl italic text-ink-900">Zamanı Geldi! 🎉</p>
            <button type="button" className="btn-accent mt-4 px-8 py-3" onClick={onOpened}>
              ✦ Kapsülü Şimdi Gör
            </button>
          </div>
        ) : (
          <div className="animate-fade-up mt-8 flex items-start gap-2 sm:gap-4" aria-live="polite">
            <Unit value={t.days} label="Gün" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.hours} label="Saat" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.minutes} label="Dakika" />
            <span className="mt-6 font-serif text-2xl text-ink-300 sm:mt-9 sm:text-4xl">:</span>
            <Unit value={t.seconds} label="Saniye" highlight={isDemo} />
          </div>
        )}

        {/* Demo Hızlı Kontroller */}
        {isDemo && !celebrating && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button type="button" className="btn-accent px-5 py-2.5 text-xs" onClick={triggerUnlockReveal}>
              <Unlock className="h-3.5 w-3.5" /> Demo: Kilidi Şimdi Aç
            </button>
            {onResetDemo && (
              <button type="button" className="btn-ghost px-4 py-2.5 text-xs" onClick={onResetDemo}>
                <RotateCcw className="h-3.5 w-3.5" /> Editöre Dön
              </button>
            )}
          </div>
        )}

        <div className="mt-8 grid w-full max-w-md grid-cols-2 gap-3">
          <div className="card p-5">
            <p className="font-serif text-4xl italic text-terra-500">{wishCount}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-500">Kilitli Dilek</p>
          </div>
          <div className="card p-5">
            <p className="font-serif text-2xl italic leading-tight text-ink-900">
              {isDemo ? '10 sn Demo' : UNLOCK_LABEL}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-500">Açılış Tarihi</p>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary mt-7 px-7 py-3.5 text-sm"
          onClick={openCard}
          disabled={loadingCard}
        >
          {loadingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Story Kartını Tekrar İndir
        </button>

        <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-500">
          <ShieldCheck className="h-4 w-4 text-plum-700" />
          {isDemo
            ? 'Demo modundasın: gerçek panon kalıcı kilitlenmedi, istediğin an editöre dönebilirsin.'
            : 'İçerik sunucu tarafında da kilitli; açılış tarihine kadar kimse göremez.'}
        </p>
      </main>

      {showCard && (
        <StoryCardGenerator
          title={isDemo ? '⚡ Demo Kilitli Pano Kartın' : 'Kilitli Pano Kartın ✦'}
          blob={card}
          loading={loadingCard}
          onClose={() => setShowCard(false)}
        />
      )}
    </div>
  )
}
