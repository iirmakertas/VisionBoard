import imageCompression from 'browser-image-compression'
import { supabase, STORAGE_BUCKET } from './supabase'
import { uid } from './board'

const ACCEPTED_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']
const ACCEPTED_EXT = /\.(jpe?g|png|webp|gif|bmp)$/i
const HEIC_EXT = /\.(heic|heif)$/i

const PRESETS = {
  photo: { maxSizeMB: 0.1, maxWidthOrHeight: 1000, initialQuality: 0.82 },
  sticker: { maxSizeMB: 0.08, maxWidthOrHeight: 600, initialQuality: 0.86 },
  background: { maxSizeMB: 0.18, maxWidthOrHeight: 1400, initialQuality: 0.84 },
}

function isHeic(file) {
  const t = (file.type || '').toLowerCase()
  return t === 'image/heic' || t === 'image/heif' || HEIC_EXT.test(file.name || '')
}

function isSupportedImage(file) {
  if (isHeic(file)) return true
  if (file.type && ACCEPTED_MIMES.includes(file.type.toLowerCase())) return true
  return ACCEPTED_EXT.test(file.name || '')
}

/**
 * Görseli istemcide browser-image-compression ile WebP formatına sıkıştırır
 * ve Supabase Storage'a yükler. Storage erişilemezse sıkıştırılmış WebP'yi DataURL döner.
 */
export async function compressAndUpload(file, { userId, boardId, kind = 'photo' }) {
  if (!file) throw new Error('Lütfen bir görsel seçin.')

  if (!isSupportedImage(file)) {
    throw new Error('Bu dosya formatı desteklenmiyor. Lütfen JPG, PNG veya WebP görsel seçin.')
  }

  // Ham dosya için 50 MB üst sınır (istemcide <150 KB WebP'ye sıkıştırılır)
  if (file.size > 50 * 1024 * 1024) {
    throw new Error('Görsel boyutu çok yüksek (en fazla 50 MB). Lütfen daha küçük bir fotoğraf seçin.')
  }

  const preset = PRESETS[kind] || PRESETS.photo
  let compressed

  try {
    compressed = await imageCompression(file, {
      ...preset,
      fileType: 'image/webp',
      useWebWorker: true,
    })
  } catch {
    // Mobil Safari / WebView WebWorker kısıtlaması durumunda ana iş parçacığında tekrar dene
    try {
      compressed = await imageCompression(file, {
        ...preset,
        fileType: 'image/webp',
        useWebWorker: false,
      })
    } catch {
      if (isHeic(file)) {
        throw new Error('iPhone HEIC formatı bu tarayıcıda açılamadı. Lütfen fotoğrafı JPG veya PNG olarak yükleyin.')
      }
      throw new Error('Görsel işlenirken bir sorun oluştu. Lütfen farklı bir fotoğraf deneyin.')
    }
  }

  const dims = await readDimensions(compressed)

  if (supabase && userId) {
    const folder = kind === 'photo' ? boardId || 'draft' : `${boardId || 'draft'}/${kind}s`
    const path = `${userId}/${folder}/${uid()}.webp`
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, compressed, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })
    if (!error) {
      const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
      return { url: data.publicUrl, ...dims }
    }
    if (import.meta.env.DEV) {
      console.warn('Storage yüklemesi başarısız, yerel sıkıştırılmış WebP kullanılıyor:', error.message)
    }
  }

  const dataUrl = await blobToDataUrl(compressed)
  return { url: dataUrl, ...dims }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Görsel okunamadı.'))
    reader.readAsDataURL(blob)
  })
}

function readDimensions(blob) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      resolve({ naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight })
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      resolve({ naturalWidth: 1, naturalHeight: 1 })
      URL.revokeObjectURL(url)
    }
    img.src = url
  })
}

export async function uploadStoryCard(blob, { userId, boardId }) {
  const path = `${userId}/${boardId}/story-card-v2.png`
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, {
    contentType: 'image/png',
    upsert: true,
  })
  if (error) throw error
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return `${data.publicUrl}?v=${Date.now()}`
}
