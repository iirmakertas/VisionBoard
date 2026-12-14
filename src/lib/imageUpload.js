import imageCompression from 'browser-image-compression'
import { supabase, STORAGE_BUCKET } from './supabase'
import { uid } from './board'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']

const PRESETS = {
  photo: { maxSizeMB: 0.1, maxWidthOrHeight: 1000, initialQuality: 0.82 },
  sticker: { maxSizeMB: 0.08, maxWidthOrHeight: 600, initialQuality: 0.86 },
  background: { maxSizeMB: 0.18, maxWidthOrHeight: 1400, initialQuality: 0.84 },
}

/**
 * Görseli (fotoğraf, özel sticker veya özel arka plan) istemcide browser-image-compression
 * ile WebP formatına sıkıştırır (şeffaflık korunur), Supabase Storage'a yükler.
 * Storage erişilemezse sıkıştırılmış WebP'yi güvenli DataURL olarak döner.
 */
export async function compressAndUpload(file, { userId, boardId, kind = 'photo' }) {
  if (!file) throw new Error('Dosya seçilmedi.')
  if (!ACCEPTED.includes(file.type)) {
    throw new Error('Desteklenmeyen dosya türü. PNG, JPG veya WebP yükleyin.')
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Dosya çok büyük (en fazla 25MB).')
  }

  const preset = PRESETS[kind] || PRESETS.photo

  let compressed
  try {
    compressed = await imageCompression(file, {
      ...preset,
      fileType: 'image/webp',
      useWebWorker: true,
    })
  } catch (e) {
    console.error(e)
    throw new Error('Görsel sıkıştırılamadı. Farklı bir görsel deneyin.')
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
    console.warn('Storage yüklemesi başarısız oldu, yerel sıkıştırılmış görsel kullanılıyor:', error.message)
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
  const path = `${userId}/${boardId}/story-card.png`
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, {
    contentType: 'image/png',
    upsert: true,
  })
  if (error) throw error
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return `${data.publicUrl}?v=${Date.now()}`
}
