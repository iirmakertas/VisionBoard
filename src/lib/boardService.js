import { supabase } from './supabase'
import { UNLOCK_DATE_ISO } from './constants'

function friendly(error, fallback) {
  if (!error) return new Error(fallback)
  const msg = error.message || ''
  if (msg.includes('kilitli') || msg.includes('row-level security')) {
    return new Error('Bu pano kilitli, değişiklik yapılamaz.')
  }
  if (msg.includes('Failed to fetch')) return new Error('Bağlantı hatası. İnternetini kontrol et.')
  return new Error(`${fallback} (${msg})`)
}

function isBoardOpen(row) {
  if (!row?.is_locked) return true
  if (!row?.unlock_date) return false
  return Date.now() >= new Date(row.unlock_date).getTime()
}

/**
 * Kullanıcının panosunu getirir.
 * Önce güvenli RPC (get_my_board) dener; RPC tanımlı değilse doğrudan boards/wishes
 * tablolarından okur. Kayıt yoksa hata fırlatmaz, null döner.
 */
export async function fetchMyBoard(userId) {
  if (!supabase || !userId) return null

  // 1) Öncelik: RPC (kilitliyken canvas_json ve wishes içeriğini sunucuda gizler)
  const rpcRes = await supabase.rpc('get_my_board')
  if (!rpcRes.error) {
    return rpcRes.data ? { ...rpcRes.data, persisted: true } : null
  }

  // 2) Yedek: Doğrudan tablo sorgusu (ör. RPC henüz oluşturulmamışsa)
  let row = null
  const fullRes = await supabase
    .from('boards')
    .select('id, user_id, title, background_style, canvas_json, is_locked, unlock_date, locked_card_url, created_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (!fullRes.error) {
    row = fullRes.data
  } else {
    // Sütun seviyesinde canvas_json yetkisi kısıtlıysa canvas_json olmadan sorgula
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
    background_style: row.background_style || 'paper',
    is_locked: Boolean(row.is_locked),
    unlock_date: row.unlock_date,
    locked_card_url: row.locked_card_url,
    created_at: row.created_at,
    is_open: open,
    wish_count: wishCount,
    canvas_json: open ? row.canvas_json || { version: 1, items: [] } : null,
    wishes: open ? wishes : [],
    persisted: true,
  }
}

export async function createBoard({ id, userId, background, items }) {
  const payload = {
    user_id: userId,
    background_style: background,
    canvas_json: { version: 1, items },
  }
  if (id) payload.id = id

  const { data, error } = await supabase
    .from('boards')
    .upsert(payload, { onConflict: 'user_id' })
    .select('id, title, background_style, is_locked, unlock_date, locked_card_url, created_at')
    .single()
  if (error) throw friendly(error, 'Pano oluşturulamadı.')
  return { ...data, persisted: true }
}

/**
 * Panoyu kaydeder. Kayıt veritabanında henüz yoksa otomatik oluşturur (upsert),
 * varsa günceller ve gerçek pano kimliğini döner.
 */
export async function saveBoard(boardId, { userId, background, items, title, persisted = true }) {
  if (!persisted && userId) {
    const created = await createBoard({ id: boardId, userId, background, items })
    return created.id
  }

  const patch = { canvas_json: { version: 1, items } }
  if (background) patch.background_style = background
  if (title) patch.title = title

  const { data, error } = await supabase
    .from('boards')
    .update(patch)
    .eq('id', boardId)
    .select('id')
    .maybeSingle()

  if (error) throw friendly(error, 'Pano kaydedilemedi.')

  // Eğer satır henüz veritabanında yoksa upsert ile oluştur
  if (!data && userId) {
    const created = await createBoard({ id: boardId, userId, background, items })
    return created.id
  }

  return data?.id || boardId
}

/** Panoyu kilitler. Satır henüz oluşturulmamışsa önce taslak olarak ekler, ardından kilitler. */
export async function lockBoard(boardId, { userId, background, items, lockedCardUrl, persisted = true }) {
  let targetId = boardId
  if (!persisted && userId) {
    const created = await createBoard({ id: boardId, userId, background: background || 'paper', items })
    targetId = created.id
  }

  const { data, error } = await supabase
    .from('boards')
    .update({
      canvas_json: { version: 1, items },
      background_style: background,
      locked_card_url: lockedCardUrl || null,
      is_locked: true,
      unlock_date: UNLOCK_DATE_ISO,
    })
    .eq('id', targetId)
    .select('id')
    .maybeSingle()

  if (error) throw friendly(error, 'Pano kilitlenemedi.')

  if (!data && userId) {
    const created = await createBoard({ id: boardId, userId, background: background || 'paper', items })
    const retry = await supabase
      .from('boards')
      .update({
        canvas_json: { version: 1, items },
        background_style: background,
        locked_card_url: lockedCardUrl || null,
        is_locked: true,
        unlock_date: UNLOCK_DATE_ISO,
      })
      .eq('id', created.id)
    if (retry.error) throw friendly(retry.error, 'Pano kilitlenemedi.')
    return created.id
  }

  return targetId
}

/** Taslak panoyu sıfırla (sadece kilitli değilken). */
export async function deleteBoard(boardId) {
  const { error } = await supabase.from('boards').delete().eq('id', boardId)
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

export async function removeWish(id) {
  const { error } = await supabase.from('wishes').delete().eq('id', id)
  if (error) throw friendly(error, 'Dilek silinemedi.')
}

export async function toggleWish(id, isCompleted) {
  const { error } = await supabase.from('wishes').update({ is_completed: isCompleted }).eq('id', id)
  if (error) throw friendly(error, 'Dilek güncellenemedi.')
}
