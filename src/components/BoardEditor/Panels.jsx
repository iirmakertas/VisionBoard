import { STICKERS, BACKGROUNDS } from '../../lib/constants'
import { Check } from 'lucide-react'

export function StickerPanel({ onAdd }) {
  return (
    <div>
      <p className="mb-3 text-xs text-ink-500">Eklemek için bir sticker’a dokun.</p>
      <div className="grid grid-cols-4 gap-2 lg:grid-cols-3">
        {STICKERS.map((s) => (
          <button
            key={s.id}
            onClick={() => onAdd(s)}
            title={s.label}
            className="flex aspect-square items-center justify-center rounded-2xl border border-cream-200 bg-white p-2 transition hover:-translate-y-0.5 hover:border-terra-400 hover:shadow-softer active:scale-95"
          >
            <img src={s.src} alt={s.label} className="max-h-full max-w-full object-contain" draggable={false} />
          </button>
        ))}
      </div>
    </div>
  )
}

const PREVIEW_STYLE = {
  cork: { backgroundColor: '#b98a5c', backgroundImage: 'radial-gradient(#8a5f37 1px, transparent 1.6px)', backgroundSize: '6px 6px' },
  paper: { backgroundColor: '#f4ead8', backgroundImage: 'radial-gradient(#e2d3b8 0.8px, transparent 1px)', backgroundSize: '5px 5px' },
  grid: {
    backgroundColor: '#fbfaf6',
    backgroundImage: 'linear-gradient(#c9d8e6 1px, transparent 1px), linear-gradient(90deg, #c9d8e6 1px, transparent 1px)',
    backgroundSize: '10px 10px',
  },
}

export function BackgroundPanel({ value, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-3 lg:grid-cols-2">
      {BACKGROUNDS.map((b) => (
        <button key={b.id} onClick={() => onChange(b.id)} className="group text-center">
          <span
            className={`relative block aspect-[3/4] w-full rounded-2xl border-2 shadow-softer transition ${
              value === b.id ? 'border-terra-500' : 'border-white group-hover:border-cream-300'
            }`}
            style={PREVIEW_STYLE[b.id] || { background: b.preview }}
          >
            {value === b.id && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-terra-500 text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </span>
          <span className="mt-1 block text-xs text-ink-700">{b.label}</span>
        </button>
      ))}
    </div>
  )
}
