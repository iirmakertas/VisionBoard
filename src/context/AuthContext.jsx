import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  supabase,
  consumeUrlAuthError,
  initialHasOAuthCallback,
  initialIsPasswordRecovery,
} from '../lib/supabase'
import { translateAuthError, hasOAuthCallbackParams } from '../lib/authErrors'
import { useToast } from './ToastContext'

const AuthContext = createContext(null)

function cleanAuthUrlIfNeeded() {
  if (typeof window === 'undefined') return
  const search = new URLSearchParams(window.location.search)
  if (hasOAuthCallbackParams() || search.get('type') === 'recovery' || window.location.hash === '#') {
    window.history.replaceState({}, '', window.location.pathname)
  }
}

export function AuthProvider({ children }) {
  const toast = useToast()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(initialIsPasswordRecovery)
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

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
        authEventReceived = true
        cleanAuthUrlIfNeeded()
        setLoading(false)
        return
      }

      if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        authEventReceived = true
        if (event === 'SIGNED_OUT') {
          setIsPasswordRecovery(false)
        }
        if (nextSession || event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
          cleanAuthUrlIfNeeded()
        }
        finishLoadingIfReady()
      }
    })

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

    const safetyTimer = setTimeout(
      () => {
        if (active) setLoading(false)
      },
      initialHasOAuthCallback || initialIsPasswordRecovery ? 6000 : 3500,
    )

    return () => {
      active = false
      clearTimeout(safetyTimer)
      sub.subscription.unsubscribe()
    }
  }, [reportAuthError])

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await supabase?.auth.signOut()
    } finally {
      setIsPasswordRecovery(false)
      setSession(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isPasswordRecovery,
      clearPasswordRecovery,
      signOut,
    }),
    [session, loading, isPasswordRecovery, clearPasswordRecovery, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı')
  return ctx
}
