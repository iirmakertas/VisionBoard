const ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY
const API = 'https://api.unsplash.com'

export const isUnsplashConfigured = Boolean(ACCESS_KEY && !ACCESS_KEY.startsWith('your-'))

export async function searchUnsplash(query, page = 1, signal) {
  if (!isUnsplashConfigured) throw new Error('Unsplash erişim anahtarı tanımlı değil (.env).')
  const params = new URLSearchParams({ query, page: String(page), per_page: '24', content_filter: 'high' })
  const res = await fetch(`${API}/search/photos?${params}`, {
    headers: { Authorization: `Client-ID ${ACCESS_KEY}`, 'Accept-Version': 'v1' },
    signal,
  })
  if (res.status === 403 || res.status === 429) throw new Error('Unsplash istek limiti doldu. Biraz sonra tekrar deneyin.')
  if (!res.ok) throw new Error('Unsplash araması başarısız oldu.')
  const data = await res.json()
  return {
    totalPages: data.total_pages,
    results: data.results.map((p) => ({
      id: p.id,
      thumb: p.urls.small,
      // 1080px genişlik: tuval için yeterli, hafif
      url: p.urls.regular,
      width: p.width,
      height: p.height,
      color: p.color,
      alt: p.alt_description || p.description || 'Unsplash fotoğrafı',
      author: p.user?.name,
      authorUrl: `${p.user?.links?.html}?utm_source=zaman_kapsulu&utm_medium=referral`,
      downloadLocation: p.links?.download_location,
    })),
  }
}

// Unsplash API kuralları: fotoğraf kullanıldığında download endpoint'i tetiklenmeli
export function trackUnsplashDownload(downloadLocation) {
  if (!downloadLocation || !isUnsplashConfigured) return
  fetch(downloadLocation, { headers: { Authorization: `Client-ID ${ACCESS_KEY}` } }).catch(() => {})
}
