import { useState } from 'react'
import { Lock, Sparkles, ImagePlus, ListChecks, Share2, ArrowRight } from 'lucide-react'
import Auth from './Auth'
import useCountdown from '../hooks/useCountdown'
import { UNLOCK_LABEL } from '../lib/constants'

function FloatingPolaroid({ className, gradient, label, tag, tagAlign = 'left', rotate, iconSrc }) {
  return (
    <div
      className={`absolute rounded-2xl border border-white/95 bg-white/95 p-2.5 pb-9 shadow-[0_22px_48px_-14px_rgba(155,134,214,0.34),0_6px_16px_-6px_rgba(235,140,188,0.22)] backdrop-blur-md transition duration-300 hover:z-20 hover:scale-105 ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl" style={{ background: gradient }}>
        {iconSrc && <img src={iconSrc} alt="" className="w-16 drop-shadow-md transition duration-300 hover:scale-110" />}
        {tag && (
          <span
            className={`absolute top-2 rounded-full border border-white/80 bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-ink-700 backdrop-blur-md ${
              tagAlign === 'right' ? 'right-2' : 'left-2'
            }`}
          >
            {tag}
          </span>
        )}
      </div>
      <span className="absolute inset-x-1 bottom-1.5 truncate text-center font-hand text-xl text-ink-700">{label}</span>
    </div>
  )
}

function FlipClockUnit({ value, label, pad = 2, highlight = false }) {
  const formatted = String(value).padStart(pad, '0')
  return (
    <div className="group relative flex min-w-0 flex-col items-center">
      {highlight && (
        <div className="animate-shimmer-glow pointer-events-none absolute -inset-2.5 rounded-3xl bg-gradient-to-tr from-terra-400/30 via-gold-300/45 to-sage-400/30 blur-xl" />
      )}
      <div className="relative flex h-22 w-full min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-white/90 bg-white/75 px-1.5 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.95),0_18px_42px_-14px_rgba(148,128,210,0.28)] ring-1 ring-cream-200/80 backdrop-blur-xl transition duration-300 group-hover:-translate-y-1 sm:h-32 sm:rounded-3xl sm:px-3 lg:h-36">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-2 top-1/2 h-px bg-gradient-to-r from-transparent via-cream-300/90 to-transparent" />

        <span className="relative font-serif text-4xl italic tracking-tight tabular-nums text-ink-900 sm:text-6xl lg:text-7xl">
          {formatted}
        </span>
      </div>
      <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-500 sm:text-xs">
        ✦ {label}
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
      badge: '✦ 01',
      title: 'Hayalini Kolajla',
      text: '15’li, 30’lu ya da sınırsız serbest tuvalde fiyonklar, tatlı hayvan çıkartmaları ve fotoğraflarla panonu kur.',
    },
    {
      icon: ListChecks,
      badge: '✧ 02',
      title: 'Dileklerini Fısılda',
      text: '2027 hedeflerini, seyahat hayallerini ve yeni yıl ritüellerini zaman kapsülü listene madde madde ekle.',
    },
    {
      icon: Lock,
      badge: '✦ 03',
      title: 'Kapsülü Mühürle',
      text: `Panonu ${UNLOCK_LABEL}’ye kadar kilitle (veya 10 saniyelik Demo Kilidi ile açılış kutlamasını hemen dene!).`,
    },
    {
      icon: Share2,
      badge: '✧ 04',
      title: 'Hikaye Kartını Paylaş',
      text: 'Buzlu cam efektli pastel 9:16 “kilitli pano” kartını tek tıkla indirip sosyal medyada paylaş.',
    },
  ]

  return (
    <div className="paper-bg relative min-h-full overflow-x-hidden">
      {/* Pastel Aura Işık Bulutları */}
      <div className="pointer-events-none absolute -left-28 top-10 h-96 w-96 rounded-full bg-[#ffd6eb]/55 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-20 h-[28rem] w-[28rem] rounded-full bg-[#cde8ff]/60 blur-3xl" />
      <div className="pointer-events-none absolute bottom-20 left-1/3 h-96 w-96 rounded-full bg-[#e4d6ff]/50 blur-3xl" />

      {/* Üst Menü */}
      <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-8 sm:py-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] shadow-softer">
            <svg viewBox="0 0 64 64" className="h-5 w-5" aria-hidden>
              <path
                d="M32 6 C35 23 41 29 58 32 C41 35 35 41 32 58 C29 41 23 35 6 32 C23 29 29 23 32 6 Z"
                fill="#ffffff"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <span className="block truncate font-serif text-2xl italic leading-none tracking-tight text-ink-900 sm:text-3xl">
              Vision Board
            </span>
            <span className="mt-0.5 block truncate text-[10px] font-semibold tracking-[0.16em] text-ink-500 sm:text-[11px]">
              2027 HAYALLER &amp; ZAMAN KAPSÜLÜ ✧
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            className="btn-ghost shrink-0 whitespace-nowrap px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
            onClick={() => setAuthMode('signin')}
          >
            Giriş Yap
          </button>
          <button
            className="btn-accent hidden shrink-0 whitespace-nowrap sm:inline-flex"
            onClick={() => setAuthMode('signup')}
          >
            ✦ Panomu Oluştur
          </button>
        </div>
      </header>

      {/* Hero Bölümü */}
      <main className="relative mx-auto max-w-6xl px-5 pb-14 pt-4 sm:px-8 lg:pt-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <section className="animate-fade-up text-center lg:col-span-6 lg:text-left">
            <span className="chrome-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide text-plum-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-terra-500" /> ✦ 2027 Dijital Vizyon Panosu &amp; Zaman Kapsülü ✧
            </span>

            <h1 className="mt-6 font-serif text-5xl leading-[1.03] tracking-tight text-ink-900 sm:text-6xl lg:text-[4.4rem]">
              2027 Hayallerini <em className="italic text-terra-500">Tasarla</em>,
              <br />
              Mühürle &amp; <em className="italic text-plum-700">Yıl Sonunda Aç</em> ✦
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-500 sm:text-lg lg:mx-0">
              Saten fiyonklar, gümüş yıldızlar, tatlı hayvan çıkartmaları ve polaroid karelerle rüya panonu oluştur.
              Kapsülünü kilitlediğinde <strong className="font-semibold text-ink-700">{UNLOCK_LABEL}</strong> gecesine
              dek gizli kalır.
            </p>

            <div className="mt-8 flex flex-col items-center gap-3.5 sm:flex-row sm:justify-center lg:justify-start">
              <button
                className="btn-accent w-full px-8 py-4 text-base sm:w-auto"
                onClick={() => setAuthMode('signup')}
              >
                ✦ Panomu Tasarlamaya Başla <ArrowRight className="h-4 w-4" />
              </button>
              <button
                className="btn-ghost w-full px-7 py-4 text-base sm:w-auto"
                onClick={() => setAuthMode('signin')}
              >
                Panoma Devam Et ✧
              </button>
            </div>
          </section>

          {/* Sağ: Havada Süzülen Dijital Polaroid & Çıkartma Kolajı */}
          <section className="relative mx-auto h-[430px] w-full max-w-lg sm:h-[490px] lg:col-span-6" aria-hidden>
            <div className="animate-shimmer-glow absolute inset-6 rounded-full bg-gradient-to-tr from-[#fbc8e2]/65 via-[#dcd0ff]/65 to-[#c4e5ff]/65 blur-2xl" />
            <div className="absolute inset-x-4 inset-y-6 -rotate-2 rounded-[40px] border border-white/85 bg-white/40 shadow-[inset_0_1px_2px_#fff,0_24px_60px_-20px_rgba(155,136,209,0.28)] backdrop-blur-xl" />

            <span className="absolute left-8 top-10 text-xl text-plum-700/60">✦</span>
            <span className="absolute bottom-14 left-6 text-2xl text-terra-500/70">✧</span>

            {/* Süzülen Polaroid Yığını (Tüm etiketler %100 Türkçe ve okunaklı) */}
            <FloatingPolaroid
              className="left-[4%] top-[6%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#dff0ff 0%,#e5dbff 55%,#ffd9ec 100%)"
              label="avrupa yazı ✧"
              tag="✦ seyahat"
              iconSrc="/stickers/swan.svg"
              rotate={-7}
            />
            <FloatingPolaroid
              className="right-[5%] top-[8%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#fef6d8 0%,#e3f5eb 55%,#dceeff 100%)"
              label="kahve & pilates"
              tag="✧ denge"
              tagAlign="right"
              iconSrc="/stickers/coffee.svg"
              rotate={6}
            />
            <FloatingPolaroid
              className="bottom-[8%] left-[8%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#ffe2f0 0%,#ece0ff 55%,#ffffff 100%)"
              label="hayalimdeki iş ✦"
              tag="✦ kariyer"
              iconSrc="/stickers/digital-cam.svg"
              rotate={5}
            />
            <FloatingPolaroid
              className="bottom-[10%] right-[7%] h-44 w-36 sm:h-48 sm:w-40"
              gradient="linear-gradient(145deg,#e8e0ff 0%,#ffdbed 52%,#fef5d7 100%)"
              label="şanslı yılım ♡"
              tag="✧ mutluluk"
              tagAlign="right"
              iconSrc="/stickers/bunny.svg"
              rotate={-5}
            />

            {/* Saten Fiyonklar: Yazıların üstünü asla kapatmayacak şekilde dış köşelere konumlandırıldı */}
            <img
              src="/stickers/bow-pink.svg"
              alt=""
              className="animate-float-slow absolute left-[15%] top-[1%] z-20 w-18 drop-shadow-md sm:w-20"
            />
            <img
              src="/stickers/bow-blue.svg"
              alt=""
              className="animate-float-reverse absolute -bottom-1 right-[1%] z-20 w-16 rotate-12 drop-shadow-md sm:bottom-0 sm:right-[1%] sm:w-18"
            />
            <img
              src="/stickers/chrome-star.svg"
              alt=""
              className="animate-shimmer-glow absolute right-[38%] top-[3%] z-20 w-14 drop-shadow"
            />
            <img
              src="/stickers/disco-ball.svg"
              alt=""
              className="animate-float-reverse absolute left-[2%] top-[46%] z-20 w-16 drop-shadow-md"
            />
            <img
              src="/stickers/butterfly-blue.svg"
              alt=""
              className="animate-float-slow absolute right-[2%] top-[44%] z-20 w-16 drop-shadow-md"
            />

            {/* Merkezde Süzülen Kurdeleli Kedi + 2027 Rozet */}
            <div className="animate-float-slow absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
              <img src="/stickers/cat-ribbon.svg" alt="" className="w-28 drop-shadow-xl sm:w-32" />
              <img src="/stickers/badge-2027-chrome.svg" alt="" className="-mt-3 w-44 drop-shadow-lg sm:w-48" />
            </div>
          </section>
        </div>

        {/* ODAK NOKTASI: Büyük Buzlu Cam & Gümüş Krom Geri Sayım Vitrini */}
        <section className="animate-fade-up relative mx-auto mt-14 max-w-4xl sm:mt-20">
          <img
            src="/stickers/bow-pink.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -top-6 left-6 z-10 hidden w-20 -rotate-12 drop-shadow-md sm:block"
          />
          <img
            src="/stickers/bow-blue.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -top-6 right-6 z-10 hidden w-20 rotate-12 drop-shadow-md sm:block"
          />

          <div className="aura-card-bg relative overflow-hidden rounded-[40px] border border-white/95 px-5 py-8 shadow-[inset_0_2px_3px_#ffffff,0_26px_70px_-20px_rgba(148,128,210,0.28)] ring-1 ring-cream-200/80 backdrop-blur-2xl sm:px-10 sm:py-11">
            <div className="animate-shimmer-glow pointer-events-none absolute -top-20 left-1/2 h-52 w-96 -translate-x-1/2 rounded-full bg-[#e6d7ff]/60 blur-3xl" />

            <div className="relative flex flex-col items-center text-center">
              <div className="chrome-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-plum-800">
                <Lock className="h-3.5 w-3.5 text-terra-500" /> ✦ Kapsüllerin Açılmasına Kalan Süre ✧
              </div>

              <p className="mt-3 font-serif text-2xl italic text-ink-700 sm:text-3xl">
                Büyük Açılış Gecesi: <span className="not-italic text-ink-900">{UNLOCK_LABEL} · 00:00</span>
              </p>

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

      {/* 4 Adım Buzlu Cam Kartları */}
      <section className="relative mx-auto max-w-6xl px-5 pb-20 pt-4 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, badge, title, text }, i) => (
            <div
              key={title}
              className="card group animate-fade-up p-6 transition duration-300 hover:-translate-y-1.5 hover:bg-white/85"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white bg-gradient-to-br from-[#ffe3f1] via-[#ebe2ff] to-[#dff0ff] text-plum-800 shadow-softer transition group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-plum-700 ring-1 ring-cream-200">
                  {badge}
                </span>
              </div>
              <h3 className="mt-4 font-serif text-3xl italic text-ink-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="pb-10 text-center text-xs font-medium text-ink-500">
        ✦ 2027 Vision Board · Hayallerin açılış gününe dek mühürlü ve güvende ✧
      </footer>

      {authMode && <Auth initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
