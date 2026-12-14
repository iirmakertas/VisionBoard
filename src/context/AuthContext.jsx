import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, consumeUrlAuthError, initialHasOAuthCallback } from '../lib/supabase'
import { translateAuthError, hasOAuthCallbackParams } from '../lib/authErrors'
import { useToast } from './ToastContext'

const AuthContext = createContext(null)

function cleanAuthUrlIfNeeded() {
  if (typeof window === 'undefined') return
  if (hasOAuthCallbackParams() || window.location.hash === '#') {
    window.history.replaceState({}, '', window.location.pathname)
  }
}

export function AuthProvider({ children }) {
  const toast = useToast()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const shownErrorRef = useRef(false)

  const reportAuthError = useCallback(
    (msg) => {
      if (!msg || shownErrorRef.current) return
      shownErrorRef.current = true
      toast.error(msg, 8000)
    },
    [toast],
  )

  useEffect(() => {
    // 1) URL'de ?error=... veya #error=... varsa yakala, Türkçe göster ve URL'yi temizle
    const urlError = consumeUrlAuthError()
    if (urlError) {
      reportAuthError(urlError)
    }

    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    let getSessionDone = false
    let authEventReceived = false

    const finishLoadingIfReady = () => {
      if (!active) return
      if (getSessionDone && authEventReceived) {
        setLoading(false)
      }
    }

    // 2) onAuthStateChange (INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED, SIGNED_OUT)
    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        authEventReceived = true
        if (nextSession || event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
          cleanAuthUrlIfNeeded()
        }
        finishLoadingIfReady()
      }
    })

    // 3) getSession() ile mevcut veya URL'den çözümlenen oturumu doğrula
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          cleanAuthUrlIfNeeded()
          reportAuthError(`Giriş yapılırken bir sorun oluştu: ${translateAuthError(error)}`)
        }
        if (data?.session) {
          setSession(data.session)
          cleanAuthUrlIfNeeded()
        }
      })
      .catch((err) => {
        if (!active) return
        cleanAuthUrlIfNeeded()
        reportAuthError(`Giriş yapılırken bir sorun oluştu: ${translateAuthError(err)}`)
      })
      .finally(() => {
        if (!active) return
        getSessionDone = true
        finishLoadingIfReady()
      })

    // Güvenlik zaman aşımı: ağ takılırsa sonsuz yükleme ekranında kalmasın
    const safetyTimer = setTimeout(
      () => {
        if (active) setLoading(false)
      },
      initialHasOAuthCallback ? 6000 : 3500,
    )

    return () => {
      active = false
      clearTimeout(safetyTimer)
      sub.subscription.unsubscribe()
    }
  }, [reportAuthError])

  const signOut = useCallback(async () => {
    try {
      await supabase?.auth.signOut()
    } finally {
      setSession(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signOut,
    }),
    [session, loading, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı')
  return ctx
}
