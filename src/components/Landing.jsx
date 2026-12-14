import { useState } from 'react'
import { Lock, Sparkles, ImagePlus, ListChecks, Share2, ArrowRight, Hourglass } from 'lucide-react'
import Auth from './Auth'
import useCountdown from '../hooks/useCountdown'
import { UNLOCK_LABEL } from '../lib/constants'

function Polaroid({ className, gradient, label, sub, rotate }) {
  return (
    <div
      className={`absolute rounded-[4px] bg-[#fffdf9] p-2.5 pb-9 shadow-[0_18px_36px_-14px_rgba(40,30,28,0.32)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2px]" style={{ background: gradient }}>
        {sub && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-ink-700 backdrop-blur-sm">
            {sub}
          </span>
        )}
      </div>
      <span className="absolute inset-x-0 bottom-1.5 text-center font-hand text-xl text-ink-700">{label}</span>
    </div>
  )
}

function FlipClockUnit({ value, label, pad = 2, highlight = false }) {
  const formatted = String(value).padStart(pad, '0')
  return (
    <div className="group relative flex flex-col items-center">
      {highlight && (
        <div className="animate-shimmer-glow pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-tr from-gold-300/35 via-terra-400/20 to-sage-400/25 blur-xl" />
      )}
      <div className="relative flex h-24 w-full min-w-[4.6rem] items-center justify-center overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-b from-white/95 via-cream-50/90 to-cream-100/95 px-3 shadow-[0_18px_40px_-14px_rgba(40,30,28,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-gold-300/45 backdrop-blur-md transition duration-300 group-hover:-translate-y-1 sm:h-32 sm:min-w-[7.2rem] lg:h-36 lg:min-w-[8.5rem]">
        {/* Üst cam yansıması */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/65 to-transparent" />
        {/* Vintage flip-clock orta çizgisi ve yan çentikler */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-cream-300/80 shadow-[0_1px_0_rgba(255,255,255,0.9)]" />
        <span className="pointer-events-none absolute left-1.5 top-1/2 h-2 w-1 -translate-y-1/2 rounded-full bg-cream-300" />
        <span className="pointer-events-none absolute right-1.5 top-1/2 h-2 w-1 -translate-y-1/2 rounded-full bg-cream-300" />

        <span className="relative font-serif text-4xl font-bold tracking-tight tabular-nums text-ink-900 sm:text-6xl lg:text-7xl">
          {formatted}
        </span>
      </div>
      <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-500 sm:text-xs">
        {label}
      </span>
    </div>
  )
}

export default function Landing() {
  const [authMode, setAuthMode] = useState(null)
  const t = useCountdown()

  const steps = [
    {
      icon: ImagePlus,
      badge: '01 · Kürasyon',
      title: 'Özgürce Tasarla',
      text: '15’li kolaj, 30’lu büyük pano ya da sınırsız serbest tuvalde dikey/yatay kendi vizyon dünyanı kur.',
    },
    {
      icon: ListChecks,
      badge: '02 · Niyet',
      title: 'Dileklerini Yaz',
      text: '2027 hedeflerini, ritüellerini ve hayallerini madde madde zaman kapsülü listene ekle.',
    },
    {
      icon: Lock,
      badge: '03 · Mühür',
      title: 'Yıl Sonuna Kilitle',
      text: `Panonu ${UNLOCK_LABEL}’ye kadar mühürle. Kilit açılana dek içerik gizli ve güvende kalır.`,
    },
    {
      icon: Share2,
      badge: '04 · Ritüel',
      title: 'Story Kartını Paylaş',
      text: 'Buzlu cam efektli “kilitli pano” 9:16 kartını tek tıkla indirip sosyal medyada paylaş.',
    },
  ]

  return (
    <div className="paper-bg relative min-h-full overflow-x-hidden">
      {/* Yumuşak arka plan ambiyans ışıltıları */}
      <div className="pointer-events-none absolute -left-32 top-16 h-96 w-96 rounded-full bg-gold-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-36 h-[28rem] w-[28rem] rounded-full bg-sage-400/20 blur-3xl" />

      {/* Üst Menü */}
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-terra-500 to-plum-700 text-cream-50 shadow-softer">
            <Hourglass className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-serif text-2xl font-semibold leading-none tracking-tight text-ink-900">
              Zaman Kapsülü
            </span>
            <span className="text-[11px] tracking-widest uppercase text-ink-500">2027 Editorial Edition</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button className="btn-ghost" onClick={() => setAuthMode('signin')}>
            Giriş Yap
          </button>
          <button className="btn-primary hidden sm:inline-flex" onClick={() => setAuthMode('signup')}>
            Kapsül Oluştur
          </button>
        </div>
      </header>

      {/* Hero Bölümü */}
      <main className="relative mx-auto max-w-6xl px-5 pb-14 pt-4 sm:px-8 lg:pt-10">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <section className="animate-fade-up text-center lg:col-span-7 lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/80 bg-white/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-plum-800 shadow-softer backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-gold-500" /> 2027 Dijital Scrapbook & Vizyon Panosu
            </span>

            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.04] tracking-tight text-ink-900 sm:text-6xl lg:text-7xl">
              2027 Hayallerini <em className="font-normal italic text-terra-500">Tasarla</em>,
              <br />
              Mühürle ve Yıl Sonunda Aç.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-500 sm:text-lg lg:mx-0">
              Fotoğraflar, polaroid notlar, washi bantlar ve el yazısı dileklerle kişisel vizyon panonu kur.
              Kapsülünü kilitlediğinde <strong className="font-semibold text-ink-700">{UNLOCK_LABEL}</strong> gecesine
              kadar mühürlü kalır.
            </p>

            <div className="mt-8 flex flex-col items-center gap-3.5 sm:flex-row sm:justify-center lg:justify-start">
              <button
                className="btn-accent w-full px-8 py-4 text-base font-semibold shadow-soft sm:w-auto"
                onClick={() => setAuthMode('signup')}
              >
                Panomu Tasarlamaya Başla <ArrowRight className="h-4 w-4" />
              </button>
              <button
                className="btn-ghost w-full px-7 py-4 text-base sm:w-auto"
                onClick={() => setAuthMode('signin')}
              >
                Panoma Devam Et
              </button>
            </div>
          </section>

          {/* Sağ Scrapbook / Moodboard Kompozisyonu */}
          <section className="relative mx-auto h-[410px] w-full max-w-md sm:h-[460px] lg:col-span-5" aria-hidden>
            <div className="cork-surface absolute inset-2 rotate-2 rounded-[32px] border-[10px] border-[#966a42] shadow-[0_28px_60px_-20px_rgba(40,30,28,0.45)]" />
            <div className="absolute inset-5 -rotate-1 rounded-[24px] border border-white/40 bg-[#f6efe4]/35 backdrop-blur-[1px]" />

            <Polaroid
              className="left-[5%] top-[7%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#f3d5be 0%,#d5886c 52%,#8b4f63 100%)"
              label="Barselona ’27"
              sub="seyahat"
              rotate={-6}
            />
            <Polaroid
              className="right-[6%] top-[9%] h-40 w-36 sm:h-44 sm:w-40"
              gradient="linear-gradient(145deg,#e7efe7 0%,#98b099 55%,#59735b 100%)"
              label="sabah ritüeli"
              sub="denge"
              rotate={5}
            />
            <Polaroid
              className="bottom-[8%] left-[10%] h-40 w-36 sm:h-44 sm:w-40"
              gradient="linear-gradient(145deg,#f7eed8 0%,#e3c992 55%,#b68d43 100%)"
              label="kendi projem"
              sub="kariyer"
              rotate={4}
            />
            <Polaroid
              className="bottom-[10%] right-[8%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#f5deda 0%,#d99b9b 50%,#593849 100%)"
              label="kendime iyi bak ♡"
              sub="glow up"
              rotate={-4}
            />

            <img
              src="/stickers/washi-gold.svg"
              alt=""
              className="absolute left-[11%] top-[4%] w-28 -rotate-12 drop-shadow"
            />
            <img
              src="/stickers/washi-sage.svg"
              alt=""
              className="absolute bottom-[6%] right-[14%] w-24 rotate-12 drop-shadow"
            />
            <img
              src="/stickers/bow.svg"
              alt=""
              className="absolute right-[36%] top-[4%] w-14 rotate-6 drop-shadow"
            />
            <img
              src="/stickers/quote-manifest.svg"
              alt=""
              className="animate-float-slow absolute left-1/2 top-1/2 w-48 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            />
            <img src="/stickers/pin-gold.svg" alt="" className="absolute right-[18%] top-[7%] w-8" />
          </section>
        </div>

        {/* ODAK NOKTASI: Büyük Vintage Flip-Clock / Cam Efektli Geri Sayım Vitrini */}
        <section className="animate-fade-up relative mx-auto mt-14 max-w-4xl sm:mt-20">
          {/* Dekoratif washi bantlar */}
          <img
            src="/stickers/washi-gold.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -top-3.5 left-8 z-10 hidden w-28 -rotate-6 opacity-90 sm:block"
          />
          <img
            src="/stickers/washi-rose.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -top-3.5 right-8 z-10 hidden w-28 rotate-6 opacity-90 sm:block"
          />

          <div className="relative overflow-hidden rounded-[36px] border border-white/90 bg-white/65 px-5 py-8 shadow-[0_24px_70px_-20px_rgba(40,30,28,0.22)] ring-1 ring-gold-300/50 backdrop-blur-xl sm:px-10 sm:py-10">
            <div className="animate-shimmer-glow pointer-events-none absolute -top-24 left-1/2 h-52 w-96 -translate-x-1/2 rounded-full bg-gold-300/35 blur-3xl" />

            <div className="relative flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-300/80 bg-gold-100/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-plum-800">
                <Lock className="h-3.5 w-3.5 text-terra-600" /> Kapsüllerin Açılmasına Kalan Süre
              </div>

              <p className="mt-2 font-serif text-xl italic text-ink-700 sm:text-2xl">
                Büyük Buluşma: <strong className="font-semibold not-italic text-ink-900">{UNLOCK_LABEL} · 00:00</strong>
              </p>

              {/* 4 Büyük Sayaç Kartı */}
              <div
                className="mt-7 grid w-full max-w-3xl grid-cols-4 items-start gap-2.5 sm:gap-5"
                aria-live="polite"
              >
                <FlipClockUnit value={t.days} pad={3} label="Gün" highlight />
                <FlipClockUnit value={t.hours} label="Saat" />
                <FlipClockUnit value={t.minutes} label="Dakika" />
                <FlipClockUnit value={t.seconds} label="Saniye" highlight />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 4 Adım Kartları */}
      <section className="relative mx-auto max-w-6xl px-5 pb-20 pt-4 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, badge, title, text }, i) => (
            <div
              key={title}
              className="card group animate-fade-up p-6 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_-18px_rgba(40,30,28,0.25)]"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-100/80 text-terra-600 transition group-hover:bg-terra-500 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-serif text-xs italic text-ink-500">{badge}</span>
              </div>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-ink-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="pb-10 text-center text-xs text-ink-500">
        © 2027 Zaman Kapsülü · Hayallerin açılış gününe dek mühürlü ve güvende 🔒
      </footer>

      {authMode && <Auth initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
