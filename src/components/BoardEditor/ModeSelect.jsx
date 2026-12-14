import { useState } from 'react'
import { LayoutGrid, Grid3x3, PenTool, Loader2, ArrowRight, LogOut } from 'lucide-react'

const MODES = [
  {
    id: 'polaroid6',
    title: '6’lı Polaroid',
    desc: 'Mantar pano üzerinde bantlı polaroidler. Çerçevelere dokun, fotoğrafını ekle.',
    icon: LayoutGrid,
    preview: (
      <div className="grid h-full grid-cols-2 gap-2 bg-[#b98a5c] p-3">
        {[-4, 3, 2, -3, -2, 4].map((r, i) => (
          <div key={i} className="rounded-[2px] bg-white p-1 pb-3 shadow" style={{ transform: `rotate(${r}deg)` }}>
            <div className="h-full w-full bg-cream-200" />
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'collage9',
    title: '9’lu Estetik Kolaj',
    desc: 'Krem kağıt üzerinde düzenli, minimal bir 3×3 kolaj.',
    icon: Grid3x3,
    preview: (
      <div className="grid h-full grid-cols-3 gap-1.5 bg-[#f4ead8] p-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="rounded-sm border border-dashed border-[#c9a37f] bg-white/60" />
        ))}
      </div>
    ),
  },
  {
    id: 'free',
    title: 'Serbest Tuval',
    desc: 'Boş bir pano. Fotoğraf, yazı ve sticker’ları dilediğin gibi yerleştir.',
    icon: PenTool,
    preview: (
      <div className="relative h-full bg-[#f4ead8]">
        <span className="absolute left-1/2 top-4 -translate-x-1/2 font-serif text-sm text-ink-700">2027</span>
        <img src="/stickers/sparkle.svg" alt="" className="absolute bottom-6 right-5 w-8" />
        <img src="/stickers/heart.svg" alt="" className="absolute bottom-10 left-6 w-7 -rotate-12" />
      </div>
    ),
  },
]

export default function ModeSelect({ onSelect, onSignOut }) {
  const [loading, setLoading] = useState(null)

  const choose = async (id) => {
    setLoading(id)
    try {
      await onSelect(id)
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="paper-bg min-h-full px-5 py-8 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-start justify-between gap-4">
          <div className="animate-fade-up">
            <p className="text-sm font-medium text-terra-600">Adım 1</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Panonu nasıl başlatmak istersin?</h1>
            <p className="mt-2 text-ink-500">Sonradan arka planı, fotoğrafları ve tüm yerleşimi değiştirebilirsin.</p>
          </div>
          <button className="icon-btn shrink-0" onClick={onSignOut} title="Çıkış yap" aria-label="Çıkış yap">
            <LogOut className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {MODES.map(({ id, title, desc, icon: Icon, preview }, i) => (
            <button
              key={id}
              disabled={!!loading}
              onClick={() => choose(id)}
              className="card group animate-fade-up overflow-hidden text-left transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-18px_rgba(84,70,59,0.4)] disabled:opacity-70"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="aspect-[4/3] overflow-hidden border-b border-cream-200">{preview}</div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-terra-500" />
                  <h3 className="font-serif text-lg font-semibold">{title}</h3>
                </div>
                <p className="mt-2 text-sm text-ink-500">{desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-terra-600">
                  {loading === id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Hazırlanıyor…
                    </>
                  ) : (
                    <>
                      Başla <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </>
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
