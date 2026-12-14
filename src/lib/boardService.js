import { supabase } from './supabase'

function friendly(error, fallback) {
  if (!error) return new Error(fallback)
  const msg = error.message || ''
  if (msg.includes('kilitli') || msg.includes('row-level security')) {
    return new Error('Bu pano kilitli, değişiklik yapılamaz.')
  }
  if (msg.includes('Failed to fetch')) return new Error('Bağlantı hatası. İnternetini kontrol et.')
  return new Error(`${fallback} (${msg})`)
}

/** Kullanıcının panosunu güvenli RPC ile getirir. Kilitliyse içerik dönmez. */
export async function fetchMyBoard() {
  const { data, error } = await supabase.rpc('get_my_board')
  if (error) throw friendly(error, 'Pano yüklenemedi.')
  return data // null | board objesi
}

export async function createBoard({ userId, background, items }) {
  const { data, error } = await supabase
    .from('boards')
    .insert({
      user_id: userId,
      background_style: background,
      canvas_json: { version: 1, items },
    })
    .select('id, title, background_style, is_locked, unlock_date, locked_card_url, created_at')
    .single()
  if (error) throw friendly(error, 'Pano oluşturulamadı.')
  return data
}

export async function saveBoard(boardId, { background, items, title }) {
  const patch = { canvas_json: { version: 1, items } }
  if (background) patch.background_style = background
  if (title) patch.title = title
  const { error } = await supabase.from('boards').update(patch).eq('id', boardId)
  if (error) throw friendly(error, 'Pano kaydedilemedi.')
}

/** Panoyu kilitler. unlock_date sunucudaki tetikleyici tarafından 2027-12-31 olarak sabitlenir. */
export async function lockBoard(boardId, { background, items, lockedCardUrl }) {
  const { error } = await supabase
    .from('boards')
    .update({
      canvas_json: { version: 1, items },
      background_style: background,
      locked_card_url: lockedCardUrl || null,
      is_locked: true,
      unlock_date: '2027-12-31T00:00:00Z',
    })
    .eq('id', boardId)
  if (error) throw friendly(error, 'Pano kilitlenemedi.')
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
