import { useEffect } from 'react'
import confetti from 'canvas-confetti'

const Y2K_PALETTE = [
  '#f9b4d4', // toz pembe
  '#e374a4', // coquette rose
  '#d7c4ff', // pastel lila
  '#b497f7', // rüya moru
  '#a8d8ff', // bebek mavisi
  '#fff6d6', // krem / tereyağı
  '#ffffff', // inci beyazı
  '#dcd8ec', // gümüş / krom
]

function buildCustomShapes() {
  try {
    if (typeof confetti.shapeFromPath !== 'function') return ['star', 'circle']
    // 4 köşeli Y2K baklava yıldız (✦)
    const diamondStar = confetti.shapeFromPath({
      path: 'M12 0 C13.8 8.2 15.8 10.2 24 12 C15.8 13.8 13.8 15.8 12 24 C10.2 15.8 8.2 13.8 0 12 C8.2 10.2 10.2 8.2 12 0 Z',
    })
    // Tatlı Y2K kalp (♡)
    const heart = confetti.shapeFromPath({
      path: 'M12 21.5 C5 16.5 1 12.6 1 7.8 C1 4.2 3.8 1.5 7.2 1.5 C9.3 1.5 11 2.6 12 4.3 C13 2.6 14.7 1.5 16.8 1.5 C20.2 1.5 23 4.2 23 7.8 C23 12.6 19 16.5 12 21.5 Z',
    })
    return [diamondStar, heart, 'star', 'circle', 'square']
  } catch {
    return ['star', 'circle', 'square']
  }
}

export function fireY2KCelebration() {
  const shapes = buildCustomShapes()
  const base = {
    colors: Y2K_PALETTE,
    zIndex: 9999,
    disableForReducedMotion: true,
  }

  // 1. Dalga: Merkez patlaması (ışıltılı yıldızlar, kalpler ve şeritler)
  confetti({
    ...base,
    particleCount: 95,
    spread: 105,
    startVelocity: 44,
    scalar: 1.12,
    shapes,
    origin: { x: 0.5, y: 0.55 },
  })

  // 2. Dalga: Sol ve sağ alt köşelerden çapraz konfeti topları
  const t1 = setTimeout(() => {
    confetti({
      ...base,
      particleCount: 60,
      angle: 62,
      spread: 68,
      startVelocity: 52,
      shapes,
      origin: { x: 0, y: 0.72 },
    })
    confetti({
      ...base,
      particleCount: 60,
      angle: 118,
      spread: 68,
      startVelocity: 52,
      shapes,
      origin: { x: 1, y: 0.72 },
    })
  }, 240)

  // 3. Dalga: Yukarıdan süzülen büyük gümüş yıldız & kalp yağmuru
  const t2 = setTimeout(() => {
    confetti({
      ...base,
      particleCount: 55,
      spread: 130,
      startVelocity: 30,
      gravity: 0.68,
      scalar: 1.3,
      ticks: 240,
      shapes,
      origin: { x: 0.35, y: 0.35 },
    })
    confetti({
      ...base,
      particleCount: 55,
      spread: 130,
      startVelocity: 30,
      gravity: 0.68,
      scalar: 1.3,
      ticks: 240,
      shapes,
      origin: { x: 0.65, y: 0.35 },
    })
  }, 650)

  // 4. Dalga: Final yan şerit ve parıltı selamı
  const t3 = setTimeout(() => {
    confetti({
      ...base,
      particleCount: 45,
      angle: 58,
      spread: 60,
      startVelocity: 46,
      shapes,
      origin: { x: 0.02, y: 0.65 },
    })
    confetti({
      ...base,
      particleCount: 45,
      angle: 122,
      spread: 60,
      startVelocity: 46,
      shapes,
      origin: { x: 0.98, y: 0.65 },
    })
  }, 1100)

  return () => {
    clearTimeout(t1)
    clearTimeout(t2)
    clearTimeout(t3)
  }
}

export default function ConfettiBurst({ showGlow = true }) {
  useEffect(() => {
    const cleanup = fireY2KCelebration()
    return cleanup
  }, [])

  if (!showGlow) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden" aria-hidden>
      <div className="animate-glow-burst h-80 w-80 rounded-full bg-gradient-to-tr from-[#f9b4d4]/70 via-[#d7c4ff]/75 to-[#a8d8ff]/70 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
    </div>
  )
}
