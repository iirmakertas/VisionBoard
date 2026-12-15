import { useState } from 'react'
import { Lock, AlertTriangle, Loader2, X, Zap } from 'lucide-react'
import { UNLOCK_LABEL, ENABLE_DEMO_LOCK } from '../lib/constants'

export default function LockModal({
  open,
  onClose,
  onConfirm,
  onDemoConfirm,
  wishCount,
  itemCount,
  loading,
  demoLoading,
  step,
}) {
  const [agreed, setAgreed] = useState(false)
  if (!open) return null

  const empty = wishCount === 0 && itemCount === 0
  const busy = loading || demoLoading

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/45 backdrop-blur-md sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div className="aura-card-bg animate-sheet-in sm:animate-fade-up w-full max-w-md rounded-t-3xl border border-white/90 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-[#f69ec6] via-[#c6a6f9] to-[#98ceff] text-white shadow-softer">
            <Lock className="h-7 w-7" />
          </span>
          {!busy && (
            <button type="button" onClick={onClose} className="icon-btn -mr-2 -mt-2" aria-label="Kapat">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <h2 className="mt-5 font-serif text-3xl italic text-ink-900">Kapsülü mühürlemeye hazır mısın? ✦</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Panon ve <strong className="text-ink-900">{wishCount} dileğin</strong> {UNLOCK_LABEL} tarihine kadar kilitlenecek.
        </p>

        {/* ⚡ Demo Kilidi (10 Saniyelik Hızlı Test) */}
        {ENABLE_DEMO_LOCK && onDemoConfirm && (
          <div className="mt-4 rounded-2xl border border-white/90 bg-white/75 p-3.5 ring-1 ring-gold-300/70 backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-plum-800">⚡ Önce Test Etmek İster misin?</p>
                <p className="mt-0.5 text-[11px] leading-snug text-ink-500">
                  Kalıcı kilitlemeden 10 saniyelik geri sayımı, Story kartını ve açılış animasyonunu dene.
                </p>
              </div>
              <button
                type="button"
                disabled={busy || empty}
                onClick={onDemoConfirm}
                className="btn-sage shrink-0 px-3.5 py-2 text-xs font-bold"
              >
                {demoLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Hazırlanıyor…
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" /> Demo Kilidi (10 sn)
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-3 rounded-2xl border border-terra-400/35 bg-white/70 p-3.5 text-xs leading-relaxed text-ink-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-terra-500" />
          <p>
            Gerçek kilitlemede panonu ve dilek listeni <strong>{UNLOCK_LABEL}’ye kadar göremez ve düzenleyemezsin.</strong>{' '}
            Gerçek kilit geri alınamaz.
          </p>
        </div>

        {empty && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            Kilitlemeden önce en az bir dilek ya da görsel ekle.
          </p>
        )}

        <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs text-ink-700">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            disabled={busy}
            className="mt-0.5 h-4 w-4 accent-terra-500"
          />
          <span>Anladım, panomu kalıcı olarak {UNLOCK_LABEL}’ye kadar kilitlemek istiyorum.</span>
        </label>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
          <button type="button" className="btn-ghost flex-1" onClick={onClose} disabled={busy}>
            Vazgeç
          </button>
          <button
            type="button"
            className="btn-accent flex-1"
            disabled={!agreed || busy || empty}
            onClick={onConfirm}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {step || 'Kilitleniyor…'}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> 2027’ye Kadar Kilitle
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
