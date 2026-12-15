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
    background_style: row.background_style || 'linen',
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

export async function createBoard({ id, userId, background, items, orientation, backgroundConfig, wishesBackup }) {
  const payload = {
    user_id: userId,
    background_style: background || 'linen',
    canvas_json: buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup }),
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

export async function saveBoard(
  boardId,
  { userId, background, items, orientation, backgroundConfig, wishesBackup, title, persisted = true },
) {
  if (!persisted && userId) {
    const created = await createBoard({ id: boardId, userId, background, items, orientation, backgroundConfig, wishesBackup })
    return created.id
  }

  const patch = {
    canvas_json: buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup }),
  }
  if (background) patch.background_style = background
  if (title) patch.title = title

  let query = supabase.from('boards').update(patch).eq('id', boardId)
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query.select('id').maybeSingle()

  if (error) throw friendly(error, 'Pano kaydedilemedi.')

  if (!data && userId) {
    const created = await createBoard({ id: boardId, userId, background, items, orientation, backgroundConfig, wishesBackup })
    return created.id
  }

  return data?.id || boardId
}

export async function lockBoard(
  boardId,
  { userId, background, items, orientation, backgroundConfig, wishesBackup, lockedCardUrl, persisted = true },
) {
  let targetId = boardId
  if (!persisted && userId) {
    const created = await createBoard({
      id: boardId,
      userId,
      background: background || 'linen',
      items,
      orientation,
      backgroundConfig,
      wishesBackup,
    })
    targetId = created.id
  }

  const lockPatch = {
    canvas_json: buildCanvasPayload({ items, orientation, backgroundConfig, wishesBackup }),
    background_style: background || 'linen',
    locked_card_url: lockedCardUrl || null,
    is_locked: true,
    unlock_date: UNLOCK_DATE_ISO,
  }

  let lockQuery = supabase.from('boards').update(lockPatch).eq('id', targetId)
  if (userId) lockQuery = lockQuery.eq('user_id', userId)
  const { data, error } = await lockQuery.select('id').maybeSingle()

  if (error) throw friendly(error, 'Pano kilitlenemedi.')

  if (!data && userId) {
    const created = await createBoard({
      id: boardId,
      userId,
      background: background || 'linen',
      items,
      orientation,
      backgroundConfig,
      wishesBackup,
    })
    const retry = await supabase.from('boards').update(lockPatch).eq('id', created.id)
    if (retry.error) throw friendly(retry.error, 'Pano kilitlenemedi.')
    return created.id
  }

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
