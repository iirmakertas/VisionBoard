import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './context/ToastContext'
import { isSupabaseConfigured } from './lib/supabase'
import { createTemplate, uid } from './lib/board'
import { deleteBoard, fetchMyBoard } from './lib/boardService'
import Landing from './components/Landing'
import ResetPasswordModal from './components/ResetPasswordModal'

// Editör (Konva + sıkıştırma + konfeti) ve Kilitli Kasa yalnızca giriş yapıldıktan sonra yüklenir
const BoardEditor = lazy(() => import('./components/BoardEditor/BoardEditor'))
const LockedVault = lazy(() => import('./components/LockedVault'))

function LoadingScreen() {
  return (
    <div className="paper-bg flex min-h-full flex-col items-center justify-center gap-3 p-6 text-ink-700">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/90 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] shadow-softer">
        <svg viewBox="0 0 64 64" className="h-6 w-6 animate-pulse" aria-hidden>
          <path
            d="M32 6 C35 23 41 29 58 32 C41 35 35 41 32 58 C29 41 23 35 6 32 C23 29 29 23 32 6 Z"
            fill="#ffffff"
          />
        </svg>
      </span>
      <div className="flex items-center gap-2 text-sm text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin text-terra-500" /> Zaman kapsülü yükleniyor…
      </div>
    </div>
  )
}

function buildDraftBoard() {
  const tpl = createTemplate('free')
  return {
    id: uid(),
    title: '2027 Vision Board',
    background_style: tpl.background,
    canvas_json: { version: 2, orientation: 'portrait', items: tpl.items },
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
  const { user, loading: authLoading, isPasswordRecovery, clearPasswordRecovery, signOut } = useAuth()
  const toast = useToast()

  const [board, setBoard] = useState(null)
  const [loadedForUserId, setLoadedForUserId] = useState(null)
  const [cachedCard, setCachedCard] = useState(null)

  const [demoState, setDemoState] = useState(null)

  const userId = user?.id ?? null

  const loadBoard = useCallback(async () => {
    if (!userId) {
      setBoard(null)
      setLoadedForUserId(null)
      setDemoState(null)
      return
    }

    try {
      const data = await fetchMyBoard(userId)
      setBoard(data || buildDraftBoard())
    } catch (e) {
      if (import.meta.env.DEV) {
        console.warn('Boards sorgusu başarısız oldu, yeni taslak açılıyor:', e)
      }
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
        await deleteBoard(targetBoardId, userId)
      }
      setDemoState(null)
      setBoard(buildDraftBoard())
      toast.info('Pano sıfırlandı. Yeni bir başlangıç seçebilirsin ✦')
    } catch (e) {
      toast.error(e.message)
    }
  }

  const handleLocked = async (cardBlob) => {
    if (cardBlob) setCachedCard(cardBlob)
    await loadBoard()
  }

  const handleDemoLocked = useCallback(({ cardBlob, blurredPreviewUrl, snapshot }) => {
    if (cardBlob) setCachedCard(cardBlob)
    setDemoState({
      phase: 'locked',
      unlockDate: new Date(Date.now() + 10_000),
      blurredPreviewUrl,
      snapshot,
    })
  }, [])

  const handleDemoOpened = useCallback(() => {
    setDemoState((prev) => (prev ? { ...prev, phase: 'unlocked' } : null))
    toast.success('✦ Demo kapsülün açıldı! Dileklerini işaretleyip test edebilirsin.')
  }, [toast])

  const handleResetDemo = useCallback(
    (updatedWishes) => {
      if (demoState?.snapshot) {
        const nextWishes = Array.isArray(updatedWishes) ? updatedWishes : demoState.snapshot.wishes
        setBoard({
          ...demoState.snapshot,
          wishes: nextWishes,
          wish_count: nextWishes.length,
          canvas_json: {
            ...demoState.snapshot.canvas_json,
            wishes_backup: nextWishes,
          },
          is_locked: false,
          is_open: true,
          isNewDraft: false,
        })
      }
      setDemoState(null)
      toast.info('Demo kilidi sıfırlandı · Editöre döndün ✦')
    },
    [demoState, toast],
  )

  const isBoardChecking = Boolean(userId && loadedForUserId !== userId)

  if (authLoading || isBoardChecking) {
    return <LoadingScreen />
  }

  // Şifre sıfırlama bağlantısından dönüldüyse doğrudan editöre atmak yerine Yeni Şifre Belirle penceresini aç
  if (isPasswordRecovery) {
    return (
      <ResetPasswordModal
        onComplete={clearPasswordRecovery}
        onCancel={clearPasswordRecovery}
      />
    )
  }

  if (!user) {
    return (
      <>
        {!isSupabaseConfigured && (
          <div className="border-b border-white/80 bg-white/75 px-4 py-2.5 text-center text-xs text-ink-700 backdrop-blur">
            <strong>Kurulum bekleniyor:</strong> Giriş ve kayıt için <code className="rounded bg-cream-100 px-1.5 py-0.5">.env</code> dosyasına{' '}
            <code className="rounded bg-cream-100 px-1.5 py-0.5">VITE_SUPABASE_URL</code> ve{' '}
            <code className="rounded bg-cream-100 px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code> değerlerini ekleyin.
          </div>
        )}
        <Landing />
      </>
    )
  }

  // 1) Demo Modu: 10 Saniyelik Kilitli Kasa veya Açılmış Demo Kapsülü
  if (demoState?.phase === 'locked') {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <LockedVault
          isDemo
          unlockDate={demoState.unlockDate}
          blurredPreviewUrl={demoState.blurredPreviewUrl}
          board={{ ...demoState.snapshot, is_locked: true, is_open: false }}
          cachedCard={cachedCard}
          onOpened={handleDemoOpened}
          onResetDemo={() => handleResetDemo()}
          onSignOut={signOut}
        />
      </Suspense>
    )
  }

  if (demoState?.phase === 'unlocked') {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <BoardEditor
          key="demo-unlocked-board"
          board={{ ...demoState.snapshot, is_locked: true, is_open: true }}
          user={user}
          readOnly
          isDemoUnlocked
          onResetDemo={handleResetDemo}
          onSignOut={signOut}
        />
      </Suspense>
    )
  }

  const activeBoard = board || buildDraftBoard()

  // 2) Gerçek Kilitli Kasa (31 Aralık 2027'ye kadar)
  if (activeBoard.is_locked && !activeBoard.is_open) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <LockedVault board={activeBoard} cachedCard={cachedCard} onSignOut={signOut} onOpened={loadBoard} />
      </Suspense>
    )
  }

  // 3) Pano Editörü (veya 31 Aralık 2027 sonrası açılmış gerçek kapsül)
  return (
    <Suspense fallback={<LoadingScreen />}>
      <BoardEditor
        key={activeBoard.id}
        board={activeBoard}
        user={user}
        readOnly={Boolean(activeBoard.is_locked && activeBoard.is_open)}
        onLocked={handleLocked}
        onDemoLocked={handleDemoLocked}
        onReset={handleReset}
        onSignOut={signOut}
      />
    </Suspense>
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
