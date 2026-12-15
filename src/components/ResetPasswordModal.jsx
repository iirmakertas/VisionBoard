import { useState } from 'react'
import { Lock, Eye, EyeOff, Loader2, KeyRound, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { useToast } from '../context/ToastContext'

export default function ResetPasswordModal({ onComplete, onCancel }) {
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      return setError('Yeni şifren en az 6 karakter olmalı.')
    }
    if (password !== confirmPassword) {
      return setError('Girdiğin şifreler birbiriyle eşleşmiyor.')
    }

    setLoading(true)
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password })
      if (updateErr) throw updateErr
      toast.success('Şifren başarıyla güncellendi! ✨', 5000)
      onComplete?.()
    } catch (err) {
      setError(translateAuthError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="paper-bg fixed inset-0 z-50 flex items-center justify-center p-5">
      <div className="aura-card-bg animate-fade-up w-full max-w-md rounded-3xl border border-white/95 p-6 shadow-soft sm:p-8">
        <div className="mb-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] text-white shadow-softer">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-3xl italic text-ink-900">Yeni Şifre Belirle</h2>
              <p className="text-xs text-ink-500">Hesabın için yeni bir parola oluştur.</p>
            </div>
          </div>
          {onCancel && (
            <button type="button" onClick={onCancel} className="icon-btn -mr-2 -mt-1" aria-label="Kapat">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="relative block">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Yeni parola (en az 6 karakter)"
              className="input pl-11 pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-300 hover:text-ink-700"
              aria-label={showPw ? 'Parolayı gizle' : 'Parolayı göster'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>

          <label className="relative block">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Yeni parola tekrar"
              className={`input pl-11 ${
                confirmPassword && password !== confirmPassword ? 'border-red-400 ring-red-200' : ''
              }`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>

          {confirmPassword && password !== confirmPassword && (
            <p className="px-1 text-xs font-medium text-red-500">Parolalar eşleşmiyor.</p>
          )}

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

          <button type="submit" disabled={loading} className="btn-accent w-full py-3">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Yeni Şifremi Kaydet
          </button>
        </form>
      </div>
    </div>
  )
}
