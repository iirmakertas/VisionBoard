import { useState } from 'react'
import { X, Plus, Trash2, Loader2, Check, ListChecks } from 'lucide-react'

const IDEAS = ['İspanya’ya gitmek', 'İlk stajıma başlamak', 'Her gün 10 sayfa kitap okumak', 'Yarı maraton koşmak', 'Yeni bir dil öğrenmek']

function WishList({ wishes, onAdd, onRemove, onToggle, readOnly }) {
  const [text, setText] = useState('')
  const [adding, setAdding] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const submit = async (value = text) => {
    const v = value.trim()
    if (!v || adding) return
    setAdding(true)
    const ok = await onAdd(v)
    setAdding(false)
    if (ok) setText('')
  }

  const remove = async (id) => {
    setBusyId(id)
    await onRemove(id)
    setBusyId(null)
  }

  return (
    <div className="flex h-full flex-col">
      {!readOnly && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="flex gap-2"
        >
          <input
            className="input flex-1"
            placeholder="Yeni bir dilek yaz…"
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            enterKeyHint="done"
          />
          <button type="submit" disabled={!text.trim() || adding} className="btn-accent h-11 w-11 shrink-0 rounded-2xl px-0" aria-label="Dilek ekle">
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-5 w-5" />}
          </button>
        </form>
      )}

      <div className="no-scrollbar mt-4 flex-1 space-y-2 overflow-y-auto pb-4">
        {wishes.length === 0 && (
          <div className="rounded-3xl border border-dashed border-cream-300 bg-white/50 p-5 text-center">
            <ListChecks className="mx-auto h-7 w-7 text-terra-400" />
            <p className="mt-2 text-sm font-medium">Henüz dilek yok</p>
            {!readOnly && (
              <>
                <p className="mt-1 text-xs text-ink-500">İlham mı lazım? Birine dokun:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {IDEAS.map((idea) => (
                    <button
                      key={idea}
                      onClick={() => submit(idea)}
                      className="rounded-full border border-cream-300 bg-white px-2.5 py-1 text-xs text-ink-700 hover:border-terra-400"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {wishes.map((w, i) => (
          <div
            key={w.id}
            className="group flex items-start gap-3 rounded-2xl border border-cream-200 bg-white px-3 py-3 shadow-[0_1px_0_rgba(0,0,0,0.02)]"
          >
            {readOnly && onToggle ? (
              <button
                onClick={() => onToggle(w.id, !w.is_completed)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  w.is_completed ? 'border-sage-500 bg-sage-500 text-white' : 'border-cream-400'
                }`}
                aria-label="Tamamlandı olarak işaretle"
              >
                {w.is_completed && <Check className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="mt-0.5 font-hand text-lg leading-none text-terra-500">{i + 1}.</span>
            )}
            <p className={`flex-1 break-words text-sm leading-relaxed ${w.is_completed ? 'text-ink-300 line-through' : 'text-ink-900'}`}>{w.content}</p>
            {!readOnly && (
              <button
                onClick={() => remove(w.id)}
                disabled={busyId === w.id}
                className="shrink-0 rounded-full p-1 text-ink-300 transition hover:bg-red-50 hover:text-red-500 lg:opacity-0 lg:group-hover:opacity-100"
                aria-label="Dileği sil"
              >
                {busyId === w.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Masaüstünde editörün sağında açılır/kapanır panel, mobilde tam ekran çekmece.
 */
export default function WishDrawer({ open, onClose, wishes, onAdd, onRemove, onToggle, readOnly = false }) {
  const header = (
    <div className="mb-4 flex items-start justify-between">
      <div>
        <h2 className="font-serif text-xl font-semibold">2027 Dileklerim</h2>
        <p className="text-xs text-ink-500">
          {readOnly ? 'Bir yıl önce dilediklerin. Gerçekleşenleri işaretle!' : `${wishes.length} dilek · kilitlenince gizlenecek`}
        </p>
      </div>
      <button onClick={onClose} className="icon-btn -mr-2 -mt-1" aria-label="Kapat">
        <X className="h-5 w-5" />
      </button>
    </div>
  )

  return (
    <>
      {/* Masaüstü: satır içi panel */}
      <aside
        className={`hidden shrink-0 border-l border-cream-200 bg-cream-50/80 transition-[width] duration-300 lg:block ${
          open ? 'w-[340px]' : 'w-0 overflow-hidden border-l-0'
        }`}
      >
        <div className="flex h-full w-[340px] flex-col p-5">
          {header}
          <WishList wishes={wishes} onAdd={onAdd} onRemove={onRemove} onToggle={onToggle} readOnly={readOnly} />
        </div>
      </aside>

      {/* Mobil: çekmece */}
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? '' : 'pointer-events-none'}`}>
        <div className={`absolute inset-0 bg-ink-900/40 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
        <div
          className={`absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-cream-50 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-soft transition-transform duration-300 ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {header}
          <WishList wishes={wishes} onAdd={onAdd} onRemove={onRemove} onToggle={onToggle} readOnly={readOnly} />
        </div>
      </div>
    </>
  )
}
