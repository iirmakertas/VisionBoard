import { useState } from 'react'
import { X, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/authErrors'
import { useToast } from '../context/ToastContext'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export default function Auth({ onClose, initialMode = 'signin' }) {
  const toast = useToast()
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(null) // 'email' | 'google' | null
  const [error, setError] = useState('')

  const handleGoogle = async () => {
    if (!supabase) return setError('Supabase bağlantısı yapılandırılmamış (.env dosyasını kontrol edin).')
    setError('')
    setLoading('google')
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (oauthError) throw oauthError
    } catch (err) {
      const msg = translateAuthError(err)
      setError(msg)
      toast.error(`Giriş yapılırken bir sorun oluştu: ${msg}`)
      setLoading(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!supabase) return setError('Supabase bağlantısı yapılandırılmamış (.env dosyasını kontrol edin).')
    setError('')

    const cleanEmail = email.trim()
    if (!cleanEmail) return setError('Lütfen e-posta adresini gir.')
    if (password.length < 6) return setError('Şifre en az 6 karakter olmalı.')

    setLoading('email')
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (signUpError) throw signUpError

        // E-posta doğrulaması açıkken zaten kayıtlı kullanıcı kontrolü
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError('Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.')
          setMode('signin')
          return
        }

        if (!data.session) {
          toast.success('Kayıt başarılı! E-postana gelen doğrulama bağlantısına tıkla.', 7000)
          setMode('signin')
        } else {
          toast.success('Hoş geldin! ✨')
          onClose?.()
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (signInError) throw signInError
        toast.success('Tekrar hoş geldin!')
        onClose?.()
      }
    } catch (err) {
      setError(translateAuthError(err))
    } finally {
      setLoading(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="animate-sheet-in sm:animate-fade-up w-full max-w-md rounded-t-3xl bg-cream-50 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold">{mode === 'signup' ? 'Kapsülünü oluştur' : 'Tekrar hoş geldin'}</h2>
            <p className="mt-1 text-sm text-ink-500">
              {mode === 'signup' ? '2027 hayallerini kaydetmek için hesap aç.' : 'Panona kaldığın yerden devam et.'}
            </p>
          </div>
          <button className="icon-btn -mr-2 -mt-2" onClick={onClose} aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
        </div>

        <button onClick={handleGoogle} disabled={!!loading} className="btn-ghost w-full py-3">
          {loading === 'google' ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
          Google ile devam et
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-ink-300">
          <span className="h-px flex-1 bg-cream-300" /> veya e-posta ile <span className="h-px flex-1 bg-cream-300" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="relative block">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="E-posta adresin"
              className="input pl-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="relative block">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder="Şifre (en az 6 karakter)"
              className="input pl-11 pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-300 hover:text-ink-700"
              aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={!!loading} className="btn-primary w-full py-3">
            {loading === 'email' && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signup' ? 'Kayıt Ol' : 'Giriş Yap'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-500">
          {mode === 'signup' ? 'Zaten hesabın var mı?' : 'Hesabın yok mu?'}{' '}
          <button
            className="font-semibold text-terra-600 hover:underline"
            onClick={() => {
              setError('')
              setMode(mode === 'signup' ? 'signin' : 'signup')
            }}
          >
            {mode === 'signup' ? 'Giriş yap' : 'Kayıt ol'}
          </button>
        </p>
      </div>
    </div>
  )
}
