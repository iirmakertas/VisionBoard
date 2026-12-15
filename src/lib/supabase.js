import { createClient } from '@supabase/supabase-js'
import { extractUrlAuthError, hasOAuthCallbackParams, hasPasswordRecoveryParams } from './authErrors'

const clean = (v) => (typeof v === 'string' ? v.trim().replace(/^['"]|['"]$/g, '') : '')

const url = clean(import.meta.env.VITE_SUPABASE_URL)
const anonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)

// createClient çalışmadan ÖNCE URL'deki olası OAuth hatalarını ve callback durumunu yakala
// (GoTrueClient detectSessionInUrl sırasında URL'yi kendisi temizleyebildiği için).
let capturedUrlAuthError = extractUrlAuthError()
export const initialHasOAuthCallback = hasOAuthCallbackParams()
export const initialIsPasswordRecovery = hasPasswordRecoveryParams()

export function consumeUrlAuthError() {
  const err = capturedUrlAuthError || extractUrlAuthError()
  capturedUrlAuthError = null
  return err
}

export const isSupabaseConfigured = Boolean(
  url &&
    anonKey &&
    !url.includes('xxxx') &&
    !anonKey.startsWith('your-'),
)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null

export const STORAGE_BUCKET = 'board-images'
