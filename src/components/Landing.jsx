import { useState } from 'react'
import { Lock, Sparkles, ImagePlus, ListChecks, Share2, ArrowRight, Hourglass } from 'lucide-react'
import Auth from './Auth'
import useCountdown from '../hooks/useCountdown'
import { UNLOCK_LABEL } from '../lib/constants'

function Polaroid({ className, color, label, rotate }) {
  return (
    <div className={`absolute rounded-sm bg-white p-2 pb-8 shadow-soft ${className}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <div className="h-full w-full rounded-[2px]" style={{ background: color }} />
      <span className="absolute inset-x-0 bottom-1.5 text-center font-hand text-lg text-ink-700">{label}</span>
    </div>
  )
}

export default function Landing() {
  const [authMode, setAuthMode] = useState(null)
  const t = useCountdown()

  const steps = [
    { icon: ImagePlus, title: 'Tasarla', text: 'Şablon seç ya da serbest tuvalde fotoğraf, yazı ve sticker’larla panonu oluştur.' },
    { icon: ListChecks, title: 'Dile', text: '2027 hedeflerini madde madde yaz: “İspanya’ya gitmek”, “İlk stajıma başlamak”…' },
    { icon: Lock, title: 'Kilitle', text: `Panonu ${UNLOCK_LABEL}’ye kadar mühürle. O güne kadar sen bile göremezsin.` },
    { icon: Share2, title: 'Paylaş', text: 'Bulanık “kilitli pano” story kartını indir, Instagram’da paylaş.' },
  ]

  return (
    <div className="paper-bg min-h-full">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-terra-500 text-white shadow-softer">
            <Hourglass className="h-5 w-5" />
          </span>
          <span className="font-serif text-lg font-semibold">Zaman Kapsülü</span>
        </div>
        <button className="btn-ghost" onClick={() => setAuthMode('signin')}>
          Giriş Yap
        </button>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-2 lg:pt-14">
        <section className="animate-fade-up text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white/70 px-3 py-1 text-xs font-medium text-ink-700">
            <Sparkles className="h-3.5 w-3.5 text-terra-500" /> Yeni yıl, yeni hayaller
          </span>
          <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.1] text-ink-900 sm:text-5xl lg:text-6xl">
            2027 Hayallerini <em className="text-terra-500">Tasarla</em>, Kilitle,
            <br className="hidden sm:block" /> Yıl Sonunda Aç.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-500 sm:text-lg lg:mx-0">
            Kendi vision board’unu oluştur, dileklerini yaz ve dijital bir zaman kapsülüne mühürle. {UNLOCK_LABEL}’de
            kapsül açıldığında, bir yıl önceki sana yeniden merhaba de.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <button className="btn-accent w-full px-7 py-3.5 text-base sm:w-auto" onClick={() => setAuthMode('signup')}>
              Panomu Oluştur <ArrowRight className="h-4 w-4" />
            </button>
            <button className="btn-ghost w-full px-7 py-3.5 text-base sm:w-auto" onClick={() => setAuthMode('signin')}>
              Zaten hesabım var
            </button>
          </div>

          <div className="mt-10 inline-flex items-center gap-4 rounded-2xl border border-cream-200 bg-white/60 px-5 py-3 text-left shadow-softer">
            <Lock className="h-5 w-5 text-terra-500" />
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-500">Kapsüllerin açılmasına</p>
              <p className="font-serif text-lg font-semibold tabular-nums">
                {t.days} gün {String(t.hours).padStart(2, '0')}:{String(t.minutes).padStart(2, '0')}:
                {String(t.seconds).padStart(2, '0')}
              </p>
            </div>
          </div>
        </section>

        <section className="relative mx-auto h-[420px] w-full max-w-md sm:h-[480px]" aria-hidden>
          <div className="absolute inset-0 rotate-2 rounded-[28px] bg-[#b98a5c] shadow-soft" />
          <div
            className="absolute inset-0 rotate-2 rounded-[28px] opacity-40"
            style={{ backgroundImage: 'radial-gradient(#8a5f37 1px, transparent 1.5px)', backgroundSize: '9px 9px' }}
          />
          <Polaroid className="left-[8%] top-[7%] h-44 w-36 sm:h-48 sm:w-40" color="linear-gradient(135deg,#f6c9a8,#d98c67)" label="Barselona" rotate={-6} />
          <Polaroid className="right-[8%] top-[10%] h-40 w-36 sm:h-44 sm:w-40" color="linear-gradient(135deg,#cfe0c8,#7f9a79)" label="maraton" rotate={5} />
          <Polaroid className="bottom-[8%] left-[14%] h-40 w-36 sm:h-44 sm:w-40" color="linear-gradient(135deg,#d9e5ef,#8eaacb)" label="ilk staj" rotate={4} />
          <Polaroid className="bottom-[12%] right-[10%] h-44 w-36 sm:h-48 sm:w-40" color="linear-gradient(135deg,#f6dcd6,#e8737f)" label="kendime iyi bak" rotate={-4} />
          <img src="/stickers/2027.svg" alt="" className="absolute left-1/2 top-1/2 w-40 -translate-x-1/2 -translate-y-1/2 -rotate-6 drop-shadow-lg" />
          <img src="/stickers/sparkle.svg" alt="" className="absolute right-[38%] top-[4%] w-12" />
          <img src="/stickers/washi-rose.svg" alt="" className="absolute left-[12%] top-[4%] w-24 -rotate-12" />
          <img src="/stickers/pin-red.svg" alt="" className="absolute right-[22%] top-[8%] w-8" />
        </section>
      </main>

      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card p-6 animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-200 text-terra-600">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-serif text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="pb-8 text-center text-xs text-ink-300">© 2027 Zaman Kapsülü · Hayallerin güvende 🔒</footer>

      {authMode && <Auth initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
