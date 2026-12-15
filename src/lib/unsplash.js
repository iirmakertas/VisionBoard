const rawKey = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
const ACCESS_KEY = typeof rawKey === 'string' ? rawKey.trim().replace(/^['"]|['"]$/g, '') : ''
const API = 'https://api.unsplash.com'

export const isUnsplashConfigured = Boolean(ACCESS_KEY && !ACCESS_KEY.startsWith('your-'))

export async function searchUnsplash(query, page = 1, externalSignal) {
  if (!isUnsplashConfigured) {
    throw new Error('Unsplash anahtarı tanımlı değil. Cihazından fotoğraf yükleyebilirsin.')
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort('timeout'), 12000)
  const onExternalAbort = () => controller.abort()
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

  try {
    const params = new URLSearchParams({
      query,
      page: String(page),
      per_page: '24',
      content_filter: 'high',
    })

    const res = await fetch(`${API}/search/photos?${params}`, {
      headers: { Authorization: `Client-ID ${ACCESS_KEY}`, 'Accept-Version': 'v1' },
      signal: controller.signal,
    })

    if (res.status === 401) {
      throw new Error('Unsplash erişim anahtarı geçersiz. Cihazından fotoğraf yüklemeye devam edebilirsin.')
    }
    if (res.status === 403 || res.status === 429) {
      throw new Error(
        'Unsplash saatlik ücretsiz arama limiti doldu ✨ Cihazından fotoğraf yükleyebilir veya biraz sonra tekrar deneyebilirsin.',
      )
    }
    if (!res.ok) {
      throw new Error('Unsplash servisine şu an ulaşılamıyor. Lütfen biraz sonra tekrar dene.')
    }

    const data = await res.json()
    const list = Array.isArray(data?.results) ? data.results : []

    return {
      totalPages: data?.total_pages || 0,
      results: list.map((p) => ({
        id: p.id,
        thumb: p.urls?.small,
        url: p.urls?.regular,
        width: p.width,
        height: p.height,
        color: p.color || '#f3eef8',
        alt: p.alt_description || p.description || 'Unsplash fotoğrafı',
        author: p.user?.name || 'Unsplash',
        authorUrl: `${p.user?.links?.html || 'https://unsplash.com'}?utm_source=zaman_kapsulu&utm_medium=referral`,
        downloadLocation: p.links?.download_location,
      })),
    }
  } catch (err) {
    if (externalSignal?.aborted) throw err
    if (controller.signal.aborted && controller.signal.reason === 'timeout') {
      throw new Error('Unsplash yanıt vermekte gecikti. İnternet bağlantını kontrol edip tekrar dene.')
    }
    if (err?.message?.includes('Failed to fetch') || err?.name === 'TypeError') {
      throw new Error('Bağlantı kurulamadı. İnternet bağlantını kontrol et.')
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }
}

// Unsplash API kuralları: fotoğraf kullanıldığında download endpoint'i tetiklenmeli
export function trackUnsplashDownload(downloadLocation) {
  if (!downloadLocation || !isUnsplashConfigured) return
  fetch(downloadLocation, { headers: { Authorization: `Client-ID ${ACCESS_KEY}` } }).catch(() => {})
}
