import { Plus, AlignLeft, AlignCenter, AlignRight } from 'lucide-react'
import { FONTS, TEXT_COLORS } from '../../lib/constants'

const PRESETS = [
  { label: 'Editorial Başlık', text: 'Benim 2027’m ✦', fontFamily: 'Cormorant Garamond', fontSize: 68, fill: '#281e1c' },
  { label: 'El Yazısı Not', text: 'kendime iyi bak ♡', fontFamily: 'Caveat', fontSize: 58, fill: '#593849' },
  { label: 'Scrapbook İmzası', text: 'romanticize your life', fontFamily: 'Reenie Beanie', fontSize: 62, fill: '#a8583e' },
  { label: 'Daktilo Mühür', text: '31.12.2027’de açılacak…', fontFamily: 'Courier Prime', fontSize: 32, fill: '#4c3b37' },
]

export default function TextPanel({ selected, onAdd, onUpdate }) {
  const isText = selected?.type === 'text'

  return (
    <div className="space-y-5">
      <div>
        <button className="btn-primary w-full" onClick={() => onAdd({})}>
          <Plus className="h-4 w-4" /> Yazı Ekle
        </button>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => onAdd({ text: p.text, fontFamily: p.fontFamily, fontSize: p.fontSize, fill: p.fill })}
              className="truncate rounded-2xl border border-cream-300 bg-white px-3 py-3 text-left transition hover:border-terra-400"
              style={{ fontFamily: p.fontFamily, color: p.fill }}
            >
              <span className="block truncate text-lg leading-tight">{p.text}</span>
              <span className="font-sans text-[11px] text-ink-500">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {isText ? (
        <div className="space-y-4 rounded-3xl border border-cream-200 bg-white/70 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Seçili yazıyı düzenle</p>
          <textarea
            className="input min-h-[80px] resize-none"
            value={selected.text}
            maxLength={300}
            onChange={(e) => onUpdate(selected.id, { text: e.target.value })}
            placeholder="Yazını gir…"
          />

          <div>
            <p className="mb-2 text-xs text-ink-500">Font</p>
            <div className="grid grid-cols-2 gap-2">
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onUpdate(selected.id, { fontFamily: f.id })}
                  className={`truncate rounded-xl border px-2 py-2 text-base transition ${
                    selected.fontFamily === f.id ? 'border-terra-400 bg-terra-500/10' : 'border-cream-300 bg-white'
                  }`}
                  style={{ fontFamily: f.id }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs text-ink-500">Renk</p>
            <div className="flex flex-wrap gap-2">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate(selected.id, { fill: c })}
                  className={`h-8 w-8 rounded-full border-2 transition ${selected.fill === c ? 'scale-110 border-terra-500' : 'border-white shadow-softer'}`}
                  style={{ background: c }}
                  aria-label={`Renk ${c}`}
                />
              ))}
              <label className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] shadow-softer">
                <input
                  type="color"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  value={selected.fill}
                  onChange={(e) => onUpdate(selected.id, { fill: e.target.value })}
                  aria-label="Özel renk"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-ink-500">Boyut</span>
            <input
              type="range"
              min={16}
              max={180}
              value={selected.fontSize}
              onChange={(e) => onUpdate(selected.id, { fontSize: Number(e.target.value) })}
              className="flex-1 accent-terra-500"
            />
            <span className="w-8 text-right text-xs tabular-nums text-ink-500">{selected.fontSize}</span>
          </div>

          <div className="flex gap-2">
            {[
              ['left', AlignLeft],
              ['center', AlignCenter],
              ['right', AlignRight],
            ].map(([a, Icon]) => (
              <button
                key={a}
                onClick={() => onUpdate(selected.id, { align: a })}
                className={`icon-btn border ${selected.align === a ? 'border-terra-400 bg-terra-500/10' : 'border-cream-300 bg-white'}`}
                aria-label={`Hizala ${a}`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-center text-xs text-ink-500">Düzenlemek için tuvaldeki bir yazıya dokun.</p>
      )}
    </div>
  )
}
