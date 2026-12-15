const EXACT_MAP = {
  'Invalid login credentials': 'E-posta veya şifre hatalı.',
  'User already registered': 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.',
  'Email not confirmed': 'E-posta adresin henüz doğrulanmamış. Gelen kutunu (ve spam klasörünü) kontrol et.',
  'Password should be at least 6 characters.': 'Şifre en az 6 karakter olmalı.',
  'Password should be at least 6 characters': 'Şifre en az 6 karakter olmalı.',
  'Signup requires a valid password': 'Lütfen geçerli bir şifre girin.',
  'To signup, please provide your email': 'Kayıt olmak için e-posta adresini gir.',
  'Email logins are disabled': 'E-posta ile giriş Supabase panelinde kapalı.',
  'Signups not allowed for this instance': 'Yeni kayıt alımı şu anda kapalı.',
  access_denied: 'Giriş işlemi iptal edildi veya erişim izni verilmedi.',
}

const SUBSTRING_MAP = [
  ['invalid login credentials', 'E-posta veya şifre hatalı.'],
  ['user already registered', 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.'],
  ['email not confirmed', 'E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.'],
  ['at least 6 characters', 'Şifre en az 6 karakter olmalı.'],
  ['unable to validate email address', 'Lütfen geçerli bir e-posta adresi girin.'],
  ['invalid format', 'E-posta adresi formatı geçersiz.'],
  ['rate limit', 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.'],
  ['only request this after', 'Güvenlik nedeniyle lütfen birkaç saniye bekleyip tekrar deneyin.'],
  ['provider is not enabled', 'Google ile giriş Supabase panelinde etkinleştirilmemiş (Authentication > Providers > Google).'],
  ['unable to exchange external code', 'Google oturum kodu doğrulanamadı. Supabase Google Client Secret ve Redirect URI ayarlarını kontrol edin.'],
  ['bad_oauth_state', 'OAuth oturum durumu doğrulanamadı. Lütfen tekrar giriş yapmayı deneyin.'],
  ['redirect_uri_mismatch', 'Google OAuth yönlendirme adresi (Redirect URI) eşleşmiyor.'],
  ['database error saving new user', 'Yeni kullanıcı oluşturulurken veritabanı hatası oluştu.'],
  ['expired', 'Doğrulama bağlantısının süresi dolmuş. Lütfen tekrar giriş yapın.'],
  ['access_denied', 'Google girişi iptal edildi veya erişim izni verilmedi.'],
  ['failed to fetch', 'Sunucuya bağlanılamadı. İnternet bağlantını ve Supabase URL ayarını kontrol et.'],
  ['networkerror', 'Ağ hatası oluştu. İnternet bağlantını kontrol et.'],
]

export function translateAuthError(input) {
  const raw = (typeof input === 'string' ? input : input?.error_description || input?.message || '').trim()
  if (!raw) return 'Bilinmeyen bir kimlik doğrulama hatası oluştu.'

  const decoded = decodePlusAndUri(raw)
  if (EXACT_MAP[decoded]) return EXACT_MAP[decoded]

  const lower = decoded.toLowerCase()
  for (const [needle, message] of SUBSTRING_MAP) {
    if (lower.includes(needle)) return message
  }
  return decoded
}

function decodePlusAndUri(str) {
  try {
    return decodeURIComponent(str.replace(/\+/g, ' '))
  } catch {
    return str.replace(/\+/g, ' ')
  }
}

/**
 * window.location.search ve window.location.hash içindeki OAuth / Supabase
 * hata parametrelerini (?error=...&error_description=... veya #error=...) okur
 * ve URL'yi temizler.
 */
export function extractUrlAuthError() {
  if (typeof window === 'undefined') return null

  const searchParams = new URLSearchParams(window.location.search)
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  // Bazı yönlendirmelerde hash "#/path?error=..." şeklinde olabilir
  const hashQuery = rawHash.includes('?') ? rawHash.slice(rawHash.indexOf('?') + 1) : rawHash
  const hashParams = new URLSearchParams(hashQuery)

  const error = searchParams.get('error') || hashParams.get('error')
  const errorDescription = searchParams.get('error_description') || hashParams.get('error_description')
  const errorCode = searchParams.get('error_code') || hashParams.get('error_code')

  if (!error && !errorDescription && !errorCode) return null

  // Hata yakalandıktan hemen sonra URL'yi temizle
  window.history.replaceState({}, '', window.location.pathname)

  const detail = translateAuthError(errorDescription || error || errorCode)
  return `Giriş yapılırken bir sorun oluştu: ${detail}`
}

/**
 * URL'de şifre sıfırlama (PASSWORD_RECOVERY) geri dönüşü olup olmadığını kontrol eder.
 */
export function hasPasswordRecoveryParams() {
  if (typeof window === 'undefined') return false
  const search = new URLSearchParams(window.location.search)
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  const hashQuery = rawHash.includes('?') ? rawHash.slice(rawHash.indexOf('?') + 1) : rawHash
  const hash = new URLSearchParams(hashQuery)
  return search.get('type') === 'recovery' || hash.get('type') === 'recovery'
}

/**
 * URL'de aktif bir OAuth / magic link geri dönüş parametresi olup olmadığını kontrol eder.
 */
export function hasOAuthCallbackParams() {
  if (typeof window === 'undefined') return false
  const search = new URLSearchParams(window.location.search)
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  const hash = new URLSearchParams(rawHash)
  return Boolean(
    search.get('code') ||
      search.get('token_hash') ||
      hash.get('access_token') ||
      hash.get('refresh_token'),
  )
}
