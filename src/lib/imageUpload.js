import imageCompression from 'browser-image-compression'
import { supabase, STORAGE_BUCKET } from './supabase'
import { uid } from './board'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']

/**
 * Görseli istemcide max 1000px ve ~100KB altı WebP'ye sıkıştırır,
 * Supabase Storage'a yükler ve herkese açık URL döner.
 */
export async function compressAndUpload(file, { userId, boardId }) {
  if (!file) throw new Error('Dosya seçilmedi.')
  if (!ACCEPTED.includes(file.type)) {
    throw new Error('Desteklenmeyen dosya türü. JPG, PNG veya WebP yükleyin.')
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Dosya çok büyük (en fazla 25MB).')
  }

  let compressed
  try {
    compressed = await imageCompression(file, {
      maxSizeMB: 0.1,
      maxWidthOrHeight: 1000,
      fileType: 'image/webp',
      initialQuality: 0.82,
      useWebWorker: true,
    })
  } catch (e) {
    console.error(e)
    throw new Error('Görsel sıkıştırılamadı. Farklı bir fotoğraf deneyin.')
  }

  const dims = await readDimensions(compressed)
  const path = `${userId}/${boardId}/${uid()}.webp`

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, compressed, {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    console.error(error)
    throw new Error('Görsel yüklenemedi: ' + error.message)
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, ...dims }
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
