import { supabase } from './supabase'
import { UNLOCK_DATE_ISO } from './constants'

function friendly(error, fallback) {
  if (!error) return new Error(fallback)
  const msg = error.message || ''
  const code = error.code || ''

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes("Could not find the table 'public.boards'") ||
    msg.includes('relation "public.boards" does not exist')
  ) {
    return new Error(
      "Veritabanı tabloları henüz kurulmamış: Supabase panelinde SQL Editor'ü açıp supabase/schema.sql dosyasını çalıştırın.",
    )
  }
  if (msg.includes('JWT expired') || msg.includes('invalid claim: missing sub')) {
    return new Error('Oturum süren doldu. Taslağın cihazında güvende; sayfayı yenileyip tekrar giriş yap.')
  }
  if (msg.includes('kilitli') || msg.includes('Kilitli pano')) {
    return new Error('Bu pano kilitli, değişiklik yapılamaz.')
  }
  if (msg.includes('Failed to fetch')) {
    return new Error('Bağlantı hatası. İnternetini kontrol edip tekrar dene.')
  }
  return new Error(`${fallback} (${msg})`)
}

function isBoardOpen(row) {
  if (!row?.is_locked) return true
  if (!row?.unlock_date) return false
  return Date.now() >= new Date(row.unlock_date).getTime()
}

function buildCanvasPayload({ items, orientation = 'portrait', backgroundConfig = null, wishesBackup = null }) {
  const payload = {
    version: 2,
    orientation,
    items,
  }
  if (backgroundConfig) payload.backgroundConfig = backgroundConfig
  if (Array.isArray(wishesBackup)) payload.wishes_backup = wishesBackup
  return payload
}

/**
 * Kullanıcının panosunu getirir.
 * Önce güvenli RPC (get_my_board) dener; RPC tanımlı değilse doğrudan boards/wishes
 * tablolarından okur. Kayıt yoksa hata fırlatmaz, null döner.
 */
export async function fetchMyBoard(userId) {
  if (!supabase || !userId) return null

  const rpcRes = await supabase.rpc('get_my_board')
  if (!rpcRes.error) {
    return rpcRes.data ? { ...rpcRes.data, persisted: true } : null
  }

  let row = null
  const fullRes = await supabase
    .from('boards')
    .select('id, user_id, title, background_style, canvas_json, is_locked, unlock_date, locked_card_url, created_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (!fullRes.error) {
    row = fullRes.data
  } else {
    const metaRes = await supabase
      .from('boards')
      .select('id, user_id, title, background_style, is_locked, unlock_date, locked_card_url, created_at')
      .eq('user_id', userId)
      .maybeSingle()
    if (metaRes.error) throw friendly(metaRes.error, 'Pano yüklenemedi.')
    row = metaRes.data
  }

  if (!row) return null

  const open = isBoardOpen(row)
  let wishes = []
  let wishCount = 0

  if (open) {
    const wRes = await supabase
      .from('wishes')
      .select('id, content, is_completed, created_at')
      .eq('board_id', row.id)
      .order('created_at', { ascending: true })
    if (!wRes.error && Array.isArray(wRes.data)) {
      wishes = wRes.data
      wishCount = wishes.length
    } else if (Array.isArray(row.canvas_json?.wishes_backup)) {
      wishes = row.canvas_json.wishes_backup
      wishCount = wishes.length
    }
  } else {
    const cRes = await supabase
      .from('wishes')
      .select('id', { count: 'exact', head: true })
      .eq('board_id', row.id)
    if (!cRes.error && typeof cRes.count === 'number') {
      wishCount = cRes.count
    }
  }

  return {
    id: row.id,
    title: row.title,
    background_style: row.background_style || 'aura-y2k',
    is_locked: Boolean(row.is_locked),
    unlock_date: row.unlock_date,
    locked_card_url: row.locked_card_url,
    created_at: row.created_at,
    is_open: open,
    wish_count: wishCount,
    canvas_json: open ? row.canvas_json || { version: 2, items: [] } : null,
    wishes: open ? wishes : [],
    persisted: true,
  }
}

/**
 * ÖNEMLİ: schema.sql içinde canvas_json sütununda SELECT yetkisi gizlilik için kapalıdır.
 * PostgreSQL'de `.upsert()` (ON CONFLICT DO UPDATE SET canvas_json = EXCLUDED.canvas_json)
 * EXCLUDED.canvas_json okuması nedeniyle SELECT yetkisi ister ve 42501 hatası verir!
 * Bu yüzden önce mevcut satırı `id` üzerinden kontrol edip saf INSERT veya saf UPDATE
 * (return=minimal, RETURNING olmadan) çalıştırıyoruz.
 */
export async function createBoard({ id, userId, background, items, orientation, backgroundConfig, wishesBackup }) {
  if (!supabase || !userId) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

  const canvasPayload = buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup })
  const bgStyle = background || 'aura-y2k'

  // 1) Kullanıcının zaten bir panosu var mı kontrol et (sadece id ve is_locked okunur)
  const existingRes = await supabase
    .from('boards')
    .select('id, is_locked')
    .eq('user_id', userId)
    .maybeSingle()

  if (existingRes.error) {
    throw friendly(existingRes.error, 'Pano oluşturulamadı.')
  }

  if (existingRes.data?.id) {
    if (!existingRes.data.is_locked) {
      const updRes = await supabase
        .from('boards')
        .update({
          background_style: bgStyle,
          canvas_json: canvasPayload,
        })
        .eq('id', existingRes.data.id)
        .eq('user_id', userId)

      if (updRes.error) throw friendly(updRes.error, 'Pano kaydedilemedi.')
    }
    return { id: existingRes.data.id, persisted: true }
  }

  // 2) Kayıt yoksa saf INSERT çalıştır (RETURNING / ON CONFLICT yok -> sütun gizliliğiyle %100 uyumlu)
  const newId =
    id ||
    (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-0000-4000-8000-000000000000`)

  const insRes = await supabase.from('boards').insert({
    id: newId,
    user_id: userId,
    background_style: bgStyle,
    canvas_json: canvasPayload,
  })

  if (insRes.error) {
    // Eşzamanlı iki kayıt isteği çakıştıysa (23505 unique_violation), mevcut satırı bulup güncelle
    if (insRes.error.code === '23505') {
      const retryExisting = await supabase
        .from('boards')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle()

      if (retryExisting.data?.id) {
        const upd = await supabase
          .from('boards')
          .update({
            background_style: bgStyle,
            canvas_json: canvasPayload,
          })
          .eq('id', retryExisting.data.id)
          .eq('user_id', userId)
        if (upd.error) throw friendly(upd.error, 'Pano kaydedilemedi.')
        return { id: retryExisting.data.id, persisted: true }
      }
    }
    throw friendly(insRes.error, 'Pano oluşturulamadı.')
  }

  return { id: newId, persisted: true }
}

export async function saveBoard(
  boardId,
  { userId, background, items, orientation, backgroundConfig, wishesBackup, title, persisted = true },
) {
  if (!supabase || !userId) throw new Error('Oturum bulunamadı.')

  if (!persisted) {
    const created = await createBoard({
      id: boardId,
      userId,
      background,
      items,
      orientation,
      backgroundConfig,
      wishesBackup,
    })
    return created.id
  }

  // Satırın gerçekten sunucuda var olduğundan emin ol
  const checkRes = await supabase
    .from('boards')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (checkRes.error) throw friendly(checkRes.error, 'Pano kaydedilemedi.')

  if (!checkRes.data?.id) {
    const created = await createBoard({
      id: boardId,
      userId,
      background,
      items,
      orientation,
      backgroundConfig,
      wishesBackup,
    })
    return created.id
  }

  const realId = checkRes.data.id
  const patch = {
    canvas_json: buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup }),
  }
  if (background) patch.background_style = background
  if (title) patch.title = title

  const { error } = await supabase
    .from('boards')
    .update(patch)
    .eq('id', realId)
    .eq('user_id', userId)

  if (error) throw friendly(error, 'Pano kaydedilemedi.')
  return realId
}

/**
 * Yerel taslakta biriken dilekleri (pano henüz kilitlenmeden önce!) public.wishes tablosuna eşitler.
 * Böylece pano kilitlendiğinde get_my_board() doğru dilek sayısını döner.
 */
export async function syncLocalWishesToBoard(boardId, userId, wishesList) {
  if (!supabase || !boardId || !userId || !Array.isArray(wishesList) || wishesList.length === 0) return

  try {
    const existingRes = await supabase
      .from('wishes')
      .select('id, content')
      .eq('board_id', boardId)
      .eq('user_id', userId)

    if (existingRes.error) return

    const existingContents = new Set(
      (existingRes.data || []).map((w) => (w.content || '').trim().toLowerCase()),
    )

    const toInsert = wishesList
      .map((w) => (typeof w?.content === 'string' ? w.content.trim() : ''))
      .filter((c) => c.length > 0 && c.length <= 200 && !existingContents.has(c.toLowerCase()))
      .map((content) => ({
        board_id: boardId,
        user_id: userId,
        content,
      }))

    if (toInsert.length > 0) {
      await supabase.from('wishes').insert(toInsert)
    }
  } catch {
    /* dilek eşitlemesi başarısız olsa bile canvas_json.wishes_backup içinde yedeği korunur */
  }
}

export async function lockBoard(
  boardId,
  { userId, background, items, orientation, backgroundConfig, wishesBackup, lockedCardUrl },
) {
  if (!supabase || !userId) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.')

  // 1) Önce açık (kilitlenmemiş) pano kaydının sunucuda oluştuğundan emin ol
  const created = await createBoard({
    id: boardId,
    userId,
    background: background || 'aura-y2k',
    items,
    orientation,
    backgroundConfig,
    wishesBackup,
  })
  const targetId = created.id

  // 2) Pano hala açıkken yerel dilekleri wishes tablosuna aktar (kilitlendikten sonra RLS yazmayı kapatır!)
  if (Array.isArray(wishesBackup) && wishesBackup.length > 0) {
    await syncLocalWishesToBoard(targetId, userId, wishesBackup)
  }

  // 3) Şimdi panoyu 31 Aralık 2027'ye kadar mühürle (RETURNING olmadan saf UPDATE)
  const lockPatch = {
    canvas_json: buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup }),
    background_style: background || 'aura-y2k',
    locked_card_url: lockedCardUrl || null,
    is_locked: true,
    unlock_date: UNLOCK_DATE_ISO,
  }

  let { error } = await supabase
    .from('boards')
    .update(lockPatch)
    .eq('id', targetId)
    .eq('user_id', userId)

  // Eski şemada locked_card_url sütunu eksikse sütunsuz tekrar dene
  if (error && (error.message || '').includes('locked_card_url')) {
    const { locked_card_url: _omit, ...fallbackPatch } = lockPatch
    const retry = await supabase
      .from('boards')
      .update(fallbackPatch)
      .eq('id', targetId)
      .eq('user_id', userId)
    error = retry.error
  }

  if (error) throw friendly(error, 'Pano kilitlenemedi.')
  return targetId
}

export async function deleteBoard(boardId, userId) {
  let q = supabase.from('boards').delete().eq('id', boardId)
  if (userId) q = q.eq('user_id', userId)
  const { error } = await q
  if (error) throw friendly(error, 'Pano silinemedi.')
}

export async function addWish({ boardId, userId, content }) {
  const { data, error } = await supabase
    .from('wishes')
    .insert({ board_id: boardId, user_id: userId, content })
    .select('id, content, is_completed, created_at')
    .single()
  if (error) throw friendly(error, 'Dilek eklenemedi.')
  return data
}

export async function removeWish(id, userId) {
  let q = supabase.from('wishes').delete().eq('id', id)
  if (userId) q = q.eq('user_id', userId)
  const { error } = await q
  if (error) throw friendly(error, 'Dilek silinemedi.')
}

export async function toggleWish(id, isCompleted, userId) {
  let q = supabase.from('wishes').update({ is_completed: isCompleted }).eq('id', id)
  if (userId) q = q.eq('user_id', userId)
  const { error } = await q
  if (error) throw friendly(error, 'Dilek güncellenemedi.')
}
