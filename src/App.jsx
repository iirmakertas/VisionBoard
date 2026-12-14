import { useCallback, useEffect, useState } from 'react'
import { Hourglass, Loader2, RefreshCcw, AlertTriangle, LogOut } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './context/ToastContext'
import { isSupabaseConfigured } from './lib/supabase'
import { createTemplate } from './lib/board'
import { createBoard, deleteBoard, fetchMyBoard } from './lib/boardService'
import Landing from './components/Landing'
import ModeSelect from './components/BoardEditor/ModeSelect'
import BoardEditor from './components/BoardEditor/BoardEditor'
import LockedVault from './components/LockedVault'

function AppRouter() {
  const { user, loading: authLoading, signOut } = useAuth()
  const toast = useToast()

  const [board, setBoard] = useState(undefined) // undefined: yükleniyor, null: pano yok, object: pano var
  const [boardError, setBoardError] = useState('')
  const [cachedCard, setCachedCard] = useState(null)

  const loadBoard = useCallback(async () => {
    if (!user) {
      setBoard(null)
      setBoardError('')
      return
    }
    setBoard(undefined)
    setBoardError('')
    try {
      const data = await fetchMyBoard()
      setBoard(data)
    } catch (e) {
      setBoardError(e.message || 'Pano bilgisi alınamadı.')
    }
  }, [user])

  useEffect(() => {
    if (!authLoading) loadBoard()
  }, [authLoading, loadBoard])

  const handleSelectMode = async (templateId) => {
    try {
      const { background, items } = createTemplate(templateId)
      const created = await createBoard({ userId: user.id, background, items })
      setBoard({
        ...created,
        is_open: true,
        wish_count: 0,
        wishes: [],
        canvas_json: { version: 1, items },
      })
      toast.success('Panon hazır! Tasarlamaya başlayabilirsin ✨')
    } catch (e) {
      toast.error(e.message)
    }
  }

  const handleReset = async () => {
    if (!board?.id) return
    try {
      await deleteBoard(board.id)
      setBoard(null)
      toast.info('Pano sıfırlandı. Yeni bir başlangıç seçebilirsin.')
    } catch (e) {
      toast.error(e.message)
    }
  }

  const handleLocked = async (cardBlob) => {
    if (cardBlob) setCachedCard(cardBlob)
    await loadBoard()
  }

  if (authLoading || (user && board === undefined && !boardError)) {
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

  if (boardError) {
    return (
      <div className="paper-bg flex min-h-full items-center justify-center p-6">
        <div className="card max-w-md p-6 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-terra-500" />
          <h2 className="mt-3 font-serif text-xl font-semibold">Bir sorun oluştu</h2>
          <p className="mt-2 text-sm text-ink-500">{boardError}</p>
          <p className="mt-2 text-xs text-ink-300">
            Supabase SQL Editor üzerinden <code>supabase/schema.sql</code> dosyasını çalıştırdığından emin ol.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button className="btn-primary" onClick={loadBoard}>
              <RefreshCcw className="h-4 w-4" /> Tekrar Dene
            </button>
            <button className="btn-ghost" onClick={signOut}>
              <LogOut className="h-4 w-4" /> Çıkış
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Kilitli ve açılış tarihi (31 Aralık 2027) henüz gelmemişse doğrudan Kilitli Kasa ekranı
  if (board?.is_locked && !board?.is_open) {
    return <LockedVault board={board} cachedCard={cachedCard} onSignOut={signOut} onOpened={loadBoard} />
  }

  // Henüz pano oluşturulmamışsa mod seçimi
  if (!board) {
    return <ModeSelect onSelect={handleSelectMode} onSignOut={signOut} />
  }

  // Taslak pano veya 31 Aralık 2027 sonrası açılmış kapsül (readOnly)
  return (
    <BoardEditor
      key={board.id}
      board={board}
      user={user}
      readOnly={Boolean(board.is_locked && board.is_open)}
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
