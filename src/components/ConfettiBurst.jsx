import { useMemo } from 'react'

const COLORS = ['#f7a8cb', '#c8b6ff', '#9fd4ff', '#fef0b8', '#ffffff', '#e374a4', '#b5e8d5']
const SHAPES = ['✦', '✧', '♡', '●', '■']

export default function ConfettiBurst({ count = 42 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * 97) % 100}%`,
        delay: `${((i * 13) % 18) * 0.06}s`,
        duration: `${2.1 + ((i * 7) % 12) * 0.12}s`,
        color: COLORS[i % COLORS.length],
        shape: SHAPES[i % SHAPES.length],
        size: 14 + (i % 4) * 5,
      })),
    [count],
  )

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute -top-6 select-none font-bold drop-shadow-sm"
          style={{
            left: p.left,
            color: p.color,
            fontSize: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          {p.shape}
        </span>
      ))}
    </div>
  )
}
