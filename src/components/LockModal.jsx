import { useState } from 'react'
import { Lock, AlertTriangle, Loader2, X } from 'lucide-react'
import { UNLOCK_LABEL } from '../lib/constants'

export default function LockModal({ open, onClose, onConfirm, wishCount, itemCount, loading, step }) {
  const [agreed, setAgreed] = useState(false)
  if (!open) return null

  const empty = wishCount === 0 && itemCount === 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/60 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !loading && onClose()}
    >
      <div className="animate-sheet-in sm:animate-fade-up w-full max-w-md rounded-t-3xl bg-cream-50 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-terra-500 text-white shadow-softer">
            <Lock className="h-7 w-7" />
          </span>
          {!loading && (
            <button onClick={onClose} className="icon-btn -mr-2 -mt-2" aria-label="Kapat">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <h2 className="mt-5 font-serif text-2xl font-semibold">Kapsülü mühürlemeye hazır mısın?</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Panon ve <strong className="text-ink-900">{wishCount} dileğin</strong> {UNLOCK_LABEL} tarihine kadar kilitlenecek.
        </p>

        <div className="mt-5 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            Kilitledikten sonra panonu ve dilek listeni <strong>{UNLOCK_LABEL}’ye kadar göremez, düzenleyemez ve silemezsin.</strong>{' '}
            Bu işlem geri alınamaz.
          </p>
        </div>

        {empty && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">Kilitlemeden önce en az bir dilek ya da görsel ekle.</p>}

        <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            disabled={loading}
            className="mt-0.5 h-4 w-4 accent-terra-500"
          />
          <span>Anladım, panomu {UNLOCK_LABEL}’ye kadar kilitlemek istiyorum.</span>
        </label>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <button className="btn-ghost flex-1" onClick={onClose} disabled={loading}>
            Vazgeç
          </button>
          <button className="btn-accent flex-1" disabled={!agreed || loading || empty} onClick={onConfirm}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {step || 'Kilitleniyor…'}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> Evet, Kilitle
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
