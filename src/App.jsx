import { useCallback, useEffect, useState } from 'react'
import { Hourglass, Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './context/ToastContext'
import { isSupabaseConfigured } from './lib/supabase'
import { createTemplate, uid } from './lib/board'
import { deleteBoard, fetchMyBoard } from './lib/boardService'
import Landing from './components/Landing'
import BoardEditor from './components/BoardEditor/BoardEditor'
import LockedVault from './components/LockedVault'

function buildDraftBoard() {
  const tpl = createTemplate('free')
  return {
    id: uid(),
    title: '2027 Vision Board',
    background_style: tpl.background,
    canvas_json: { version: 1, items: tpl.items },
    is_locked: false,
    unlock_date: null,
    locked_card_url: null,
    is_open: true,
    wish_count: 0,
    wishes: [],
    persisted: false,
    isNewDraft: true,
  }
}

function AppRouter() {
  const { user, loading: authLoading, signOut } = useAuth()
  const toast = useToast()

  const [board, setBoard] = useState(null)
  const [loadedForUserId, setLoadedForUserId] = useState(null)
  const [cachedCard, setCachedCard] = useState(null)

  const userId = user?.id ?? null

  const loadBoard = useCallback(async () => {
    if (!userId) {
      setBoard(null)
      setLoadedForUserId(null)
      return
    }

    try {
      const data = await fetchMyBoard(userId)
      setBoard(data || buildDraftBoard())
    } catch (e) {
      // Sorgu hata verse bile kullanıcıyı anasayfaya atma; doğrudan BoardEditor aç
      console.warn('Boards sorgusu başarısız oldu, yeni taslak açılıyor:', e)
      setBoard(buildDraftBoard())
    } finally {
      setLoadedForUserId(userId)
    }
  }, [userId])

  useEffect(() => {
    if (!authLoading) {
      loadBoard()
    }
  }, [authLoading, loadBoard])

  const handleReset = async (targetBoardId, isPersisted) => {
    try {
      if (isPersisted && targetBoardId) {
        await deleteBoard(targetBoardId)
      }
      setBoard(buildDraftBoard())
      toast.info('Pano sıfırlandı. Yeni bir başlangıç seçebilirsin.')
    } catch (e) {
      toast.error(e.message)
    }
  }

  const handleLocked = async (cardBlob) => {
    if (cardBlob) setCachedCard(cardBlob)
    await loadBoard()
  }

  const isBoardChecking = Boolean(userId && loadedForUserId !== userId)

  if (authLoading || isBoardChecking) {
    return (
      <div className="paper-bg flex min-h-full flex-col items-center justify-center gap-3 p-6 text-ink-700">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terra-500 text-white shadow-softer">
          <Hourglass className="h-6 w-6 animate-pulse" />
        </span>
        <div className="flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Zaman kapsülü yükleniyor…
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <>
        {!isSupabaseConfigured && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900">
            <strong>Kurulum bekleniyor:</strong> Giriş ve kayıt için <code className="rounded bg-white px-1.5 py-0.5">.env</code> dosyasına{' '}
            <code className="rounded bg-white px-1.5 py-0.5">VITE_SUPABASE_URL</code> ve{' '}
            <code className="rounded bg-white px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code> değerlerini ekleyin.
          </div>
        )}
        <Landing />
      </>
    )
  }

  const activeBoard = board || buildDraftBoard()

  // Kilitli ve açılış tarihi (31 Aralık 2027) henüz gelmemişse -> LockedVault
  if (activeBoard.is_locked && !activeBoard.is_open) {
    return <LockedVault board={activeBoard} cachedCard={cachedCard} onSignOut={signOut} onOpened={loadBoard} />
  }

  // Panosu yoksa, kilitli değilse veya açılış tarihi geçmişse -> doğrudan BoardEditor
  return (
    <BoardEditor
      key={activeBoard.id}
      board={activeBoard}
      user={user}
      readOnly={Boolean(activeBoard.is_locked && activeBoard.is_open)}
      onLocked={handleLocked}
      onReset={handleReset}
      onSignOut={signOut}
    />
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ToastProvider>
  )
}
