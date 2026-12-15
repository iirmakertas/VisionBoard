import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ImagePlus, Type, Sticker, Palette, LayoutGrid, ListChecks, Lock, Trash2,
  ArrowUpToLine, ArrowDownToLine, RotateCcw, RotateCw, Copy, Replace, PencilLine,
  Cloud, CloudOff, Loader2, MoreVertical, LogOut, RefreshCcw, Download,
  X, Sparkles, SlidersHorizontal, RectangleVertical, RectangleHorizontal, Zap, RotateCcw as ResetIcon,
} from 'lucide-react'
import CanvasStage from './CanvasStage'
import ConfettiBurst, { fireY2KCelebration } from '../ConfettiBurst'
import PhotoPanel from './PhotoPanel'
import TextPanel from './TextPanel'
import { StickerPanel, BackgroundPanel, TemplatePanel, TEMPLATE_OPTIONS } from './Panels'
import WishDrawer from '../WishDrawer'
import LockModal from '../LockModal'
import StoryCardGenerator, { generateStoryCard } from '../StoryCardGenerator'
import { useToast } from '../../context/ToastContext'
import { FONTS } from '../../lib/constants'
import {
  newImageItem,
  newStickerItem,
  newCustomStickerItem,
  newTextItem,
  fillSlot,
  createTemplate,
  reorientItems,
  uid,
} from '../../lib/board'
import { saveBoard, lockBoard, addWish, removeWish, toggleWish } from '../../lib/boardService'
import { uploadStoryCard } from '../../lib/imageUpload'

const DESKTOP_TOOLS = [
  { id: 'template', label: 'Şablon', icon: LayoutGrid },
  { id: 'photo', label: 'Fotoğraf', icon: ImagePlus },
  { id: 'text', label: 'Yazı', icon: Type },
  { id: 'sticker', label: 'Çıkartma', icon: Sticker },
  { id: 'background', label: 'Zemin', icon: Palette },
]

// Mobil alt çubuk: Fotoğraf, Çıkartma, Yazı, Zemin, Şablon ve DİLEK EKLE her zaman görünür!
const MOBILE_TOOLS = [
  { id: 'photo', label: 'Fotoğraf', icon: ImagePlus },
  { id: 'sticker', label: 'Çıkartma', icon: Sticker },
  { id: 'text', label: 'Yazı', icon: Type },
  { id: 'background', label: 'Zemin', icon: Palette },
  { id: 'template', label: 'Şablon', icon: LayoutGrid },
]

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

function localWishesKey(userId) {
  return `zk_wishes_${userId || 'guest'}`
}

function localDraftBoardKey(userId) {
  return `zk_board_draft_v2_${userId || 'guest'}`
}

function readLocalDraftBoard(userId) {
  try {
    const raw = localStorage.getItem(localDraftBoardKey(userId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeLocalDraftBoard(userId, draft) {
  try {
    if (!draft) localStorage.removeItem(localDraftBoardKey(userId))
    else localStorage.setItem(localDraftBoardKey(userId), JSON.stringify(draft))
  } catch {
    /* localStorage kotası aşılırsa sessizce geç */
  }
}

function readLocalWishes(userId) {
  try {
    const raw = localStorage.getItem(localWishesKey(userId))
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalWishes(userId, list) {
  try {
    localStorage.setItem(localWishesKey(userId), JSON.stringify(list))
  } catch {
    /* kota aşılırsa sessizce geç */
  }
}

function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!document.fonts) return setReady(true)
    const timeout = setTimeout(() => setReady(true), 2500)
    Promise.all(FONTS.map((f) => document.fonts.load(`40px "${f.id}"`)))
      .catch(() => {})
      .finally(() => {
        clearTimeout(timeout)
        setReady(true)
      })
    return () => clearTimeout(timeout)
  }, [])
  return ready
}

function initBgConfig(board) {
  const saved = board.canvas_json?.backgroundConfig
  const presetId = board.background_style || 'aura-y2k'
  if (saved && typeof saved === 'object') {
    return {
      type: saved.type === 'custom' && saved.customSrc ? 'custom' : 'preset',
      presetId: saved.presetId || presetId,
      customSrc: saved.customSrc || null,
      blur: typeof saved.blur === 'number' ? saved.blur : 0,
      opacity: typeof saved.opacity === 'number' ? saved.opacity : 1,
    }
  }
  return { type: 'preset', presetId, customSrc: null, blur: 0, opacity: 1 }
}

function DiamondBadge() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-gradient-to-br from-[#f8a5cb] via-[#c7a8fa] to-[#98ceff] shadow-softer sm:h-9 sm:w-9">
      <svg viewBox="0 0 64 64" className="h-4 w-4" aria-hidden>
        <path
          d="M32 6 C35 23 41 29 58 32 C41 35 35 41 32 58 C29 41 23 35 6 32 C23 29 29 23 32 6 Z"
          fill="#ffffff"
        />
      </svg>
    </span>
  )
}

export default function BoardEditor({
  board,
  user,
  readOnly = false,
  isDemoUnlocked = false,
  onLocked,
  onDemoLocked,
  onResetDemo,
  onReset,
  onSignOut,
}) {
  const toast = useToast()
  const stageApi = useRef(null)
  const fontsReady = useFontsReady()

  const [boardId, setBoardId] = useState(board.id)
  const boardIdRef = useRef(board.id)
  const persistedRef = useRef(Boolean(board.persisted))

  // Henüz buluta senkronize olmamış yerel taslak varsa (ör. sayfa yenilendiyse) geri yükle
  const recoveredDraft = useMemo(() => {
    if (readOnly) return null
    const d = readLocalDraftBoard(user?.id)
    if (d && d.unsynced && Array.isArray(d.items) && (!board.persisted || d.boardId === board.id)) {
      return d
    }
    return null
  }, [board.id, board.persisted, readOnly, user?.id])

  const [orientation, setOrientation] = useState(
    () => recoveredDraft?.orientation || board.canvas_json?.orientation || 'portrait',
  )
  const [items, setItems] = useState(() => recoveredDraft?.items || board.canvas_json?.items || [])
  const [backgroundConfig, setBackgroundConfig] = useState(
    () => recoveredDraft?.backgroundConfig || initBgConfig(board),
  )
  const [wishes, setWishes] = useState(() => {
    if (Array.isArray(recoveredDraft?.wishes) && recoveredDraft.wishes.length > 0) return recoveredDraft.wishes
    if (Array.isArray(board.wishes) && board.wishes.length > 0) return board.wishes
    if (Array.isArray(board.canvas_json?.wishes_backup) && board.canvas_json.wishes_backup.length > 0) {
      return board.canvas_json.wishes_backup
    }
    return readLocalWishes(user?.id)
  })

  const [selectedId, setSelectedId] = useState(null)
  const [tool, setTool] = useState(null)
  const [photoTarget, setPhotoTarget] = useState(null)
  const [photoFrame, setPhotoFrame] = useState('polaroid')

  // Masaüstünde (>= 1024px) sağ panel varsayılan açık; mobilde ise alt bardan Bottom Sheet olarak açılır
  const [rightOpen, setRightOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024,
  )
  const [rightTab, setRightTab] = useState('wishes')
  const [menuOpen, setMenuOpen] = useState(false)
  const [starterOpen, setStarterOpen] = useState(() => Boolean(board.isNewDraft && !recoveredDraft && !readOnly))
  const [welcomeBannerOpen, setWelcomeBannerOpen] = useState(true)

  const [saveState, setSaveState] = useState(
    board.persisted && !recoveredDraft ? 'saved' : 'dirty',
  )
  const [lockOpen, setLockOpen] = useState(false)
  const [locking, setLocking] = useState(false)
  const [demoLocking, setDemoLocking] = useState(false)
  const [lockStep, setLockStep] = useState('')
  const [storyCard, setStoryCard] = useState(null)
  const [pendingDemoPayload, setPendingDemoPayload] = useState(null)

  const selected = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId])
  const background = backgroundConfig.presetId || 'aura-y2k'

  const handleSelectItem = useCallback((id) => {
    setSelectedId(id)
  }, [])

  /* ---------------- otomatik kayıt ---------------- */
  const firstRender = useRef(true)
  const saveTimer = useRef(null)
  const latest = useRef({ items, background, orientation, backgroundConfig, wishesBackup: wishes })
  latest.current = { items, background, orientation, backgroundConfig, wishesBackup: wishes }

  const persist = useCallback(
    async ({ silent = false } = {}) => {
      clearTimeout(saveTimer.current)
      setSaveState('saving')
      try {
        const realId = await saveBoard(boardIdRef.current, {
          userId: user.id,
          ...latest.current,
          persisted: persistedRef.current,
        })
        if (realId && realId !== boardIdRef.current) {
          boardIdRef.current = realId
          setBoardId(realId)
        }
        persistedRef.current = true
        setSaveState('saved')
        writeLocalDraftBoard(user.id, {
          boardId: realId || boardIdRef.current,
          unsynced: false,
          updatedAt: Date.now(),
        })
        if (!silent) toast.success('Taslak kaydedildi ✦')
        return realId || boardIdRef.current
      } catch (e) {
        setSaveState('error')
        if (!silent) toast.error(e.message)
        return null
      }
    },
    [user.id, toast],
  )

  useEffect(() => {
    if (readOnly) return
    writeLocalWishes(user?.id, wishes)
  }, [wishes, user?.id, readOnly])

  useEffect(() => {
    if (readOnly) return
    if (firstRender.current) {
      firstRender.current = false
      if (!persistedRef.current || recoveredDraft) {
        saveTimer.current = setTimeout(() => persist({ silent: true }), 600)
      }
      return
    }
    setSaveState('dirty')
    // Anlık yerel yedek: sayfa hemen yenilense bile veri kaybolmasın
    writeLocalDraftBoard(user?.id, {
      boardId: boardIdRef.current,
      unsynced: true,
      updatedAt: Date.now(),
      orientation,
      backgroundConfig,
      items,
      wishes,
    })
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => persist({ silent: true }), 1200)
    return () => clearTimeout(saveTimer.current)
  }, [items, orientation, backgroundConfig, wishes, persist, readOnly, recoveredDraft, user?.id])

  // Sekme arka plana alındığında veya kapatılırken bekleyen kaydı gönder + masaüstünde uyar
  useEffect(() => {
    if (readOnly) return
    const onBeforeUnload = (e) => {
      if (saveState === 'dirty' || saveState === 'saving') {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && saveState === 'dirty') {
        persist({ silent: true })
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [saveState, persist, readOnly])

  /* ---------------- yön & şablon ---------------- */
  const handleChangeOrientation = useCallback(
    (nextOrientation) => {
      if (nextOrientation === orientation) return
      setItems((prev) => reorientItems(prev, orientation, nextOrientation))
      setOrientation(nextOrientation)
    },
    [orientation],
  )

  const applyTemplate = (templateId, { askConfirm = true, customOrientation = orientation } = {}) => {
    const hasUserImages = items.some((i) => i.type === 'image')
    if (askConfirm && hasUserImages) {
      if (!window.confirm('Şablon değiştirmek mevcut tuval yerleşimini yeniler. Devam edilsin mi?')) return
    }
    const tpl = createTemplate(templateId, customOrientation)
    setSelectedId(null)
    setOrientation(customOrientation)
    setBackgroundConfig((prev) => ({
      ...prev,
      type: 'preset',
      presetId: tpl.background,
    }))
    setItems(tpl.items)
    setStarterOpen(false)
    if (window.innerWidth < 1024) setTool(null)
  }

  /* ---------------- öğe işlemleri ---------------- */
  const updateItem = useCallback((id, patch) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }, [])

  const addItem = (item) => {
    setItems((l) => [...l, item])
    setSelectedId(item.id)
  }

  const deleteById = useCallback(
    (id) => {
      if (!id) return
      setItems((l) => l.filter((i) => i.id !== id))
      if (selectedId === id) setSelectedId(null)
    },
    [selectedId],
  )

  const deleteSelected = useCallback(() => {
    if (selectedId) deleteById(selectedId)
  }, [selectedId, deleteById])

  const moveItemById = useCallback((id, dir) => {
    setItems((l) => {
      const idx = l.findIndex((i) => i.id === id)
      if (idx < 0) return l
      const copy = [...l]
      if (dir === 'front') {
        const [it] = copy.splice(idx, 1)
        copy.push(it)
      } else if (dir === 'back') {
        const [it] = copy.splice(idx, 1)
        copy.unshift(it)
      } else if (dir === 'up' && idx < copy.length - 1) {
        ;[copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]]
      } else if (dir === 'down' && idx > 0) {
        ;[copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]]
      }
      return copy
    })
  }, [])

  const moveLayer = useCallback(
    (dir) => {
      if (selectedId) moveItemById(selectedId, dir)
    },
    [selectedId, moveItemById],
  )

  const rotateSelected = useCallback(
    (deg) => {
      if (!selected) return
      updateItem(selected.id, { rotation: Math.round(((selected.rotation || 0) + deg) % 360) })
    },
    [selected, updateItem],
  )

  const scaleSelected = useCallback(
    (factor) => {
      if (!selected) return
      if (selected.type === 'text') {
        updateItem(selected.id, {
          fontSize: Math.max(12, Math.min(200, Math.round((selected.fontSize || 48) * factor))),
          width: Math.max(80, Math.round((selected.width || 300) * factor)),
        })
      } else {
        updateItem(selected.id, {
          width: Math.max(32, Math.round((selected.width || 160) * factor)),
          height: Math.max(32, Math.round((selected.height || 160) * factor)),
        })
      }
    },
    [selected, updateItem],
  )

  const duplicateSelected = useCallback(() => {
    if (!selected) return
    addItem({ ...selected, id: uid(), x: selected.x + 28, y: selected.y + 28 })
  }, [selected])

  useEffect(() => {
    if (readOnly) return
    const h = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        deleteSelected()
      }
      if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [selectedId, deleteSelected, readOnly])

  /* ---------------- fotoğraf ---------------- */
  const openPhotoFor = (target) => {
    if (window.innerWidth < 1024) setRightOpen(false)
    setPhotoTarget(target)
    setTool('photo')
  }

  const handlePick = (photo) => {
    if (photoTarget?.type === 'slot') {
      const filled = fillSlot(photoTarget, photo)
      setItems((l) => l.map((i) => (i.id === photoTarget.id ? filled : i)))
      setSelectedId(filled.id)
      setPhotoTarget(null)
      if (window.innerWidth < 1024) setTool(null)
      return
    }
    if (photoTarget?.type === 'image') {
      updateItem(photoTarget.id, { src: photo.src, source: photo.source, credit: photo.credit || null })
      setPhotoTarget(null)
      if (window.innerWidth < 1024) setTool(null)
      return
    }
    addItem(newImageItem({ ...photo, frame: photoFrame, orientation }))
  }

  /* ---------------- dilekler (Supabase + yerel yedek) ---------------- */
  const handleAddWish = async (content) => {
    const clean = content.trim()
    if (!clean) return false

    try {
      let targetBoardId = boardIdRef.current
      if (!persistedRef.current) {
        const savedId = await persist({ silent: true })
        if (savedId) targetBoardId = savedId
      }
      if (persistedRef.current) {
        const w = await addWish({ boardId: targetBoardId, userId: user.id, content: clean })
        setWishes((l) => [...l, w])
        return true
      }
    } catch (e) {
      if (import.meta.env.DEV) console.warn('Supabase dilek kaydı başarısız, yerel taslak olarak eklendi:', e.message)
    }

    const fallbackWish = {
      id: uid(),
      content: clean,
      is_completed: false,
      created_at: new Date().toISOString(),
      localOnly: true,
    }
    setWishes((l) => [...l, fallbackWish])
    return true
  }

  const handleRemoveWish = async (id) => {
    const target = wishes.find((w) => w.id === id)
    setWishes((l) => l.filter((w) => w.id !== id))
    if (target && !target.localOnly) {
      try {
        await removeWish(id, user.id)
      } catch (e) {
        if (import.meta.env.DEV) console.warn('Dilek sunucudan silinemedi:', e.message)
      }
    }
  }

  const handleToggleWish = async (id, val) => {
    const target = wishes.find((w) => w.id === id)
    setWishes((l) => l.map((w) => (w.id === id ? { ...w, is_completed: val } : w)))
    if (target && !target.localOnly) {
      try {
        await toggleWish(id, val, user.id)
      } catch (e) {
        if (import.meta.env.DEV) console.warn('Dilek durumu sunucuda güncellenemedi:', e.message)
      }
    }
  }

  /* ---------------- kilitleme ---------------- */
  const handleLock = async () => {
    setLocking(true)
    clearTimeout(saveTimer.current)
    try {
      setSelectedId(null)
      setLockStep('Görsel hazırlanıyor…')
      await nextFrame()

      let boardDataUrl = null
      try {
        boardDataUrl = stageApi.current?.exportDataURL(1.2, 'image/jpeg')
      } catch (e) {
        if (import.meta.env.DEV) console.warn('Tuval görüntüsü alınamadı', e)
      }

      setLockStep('Paylaşım kartı oluşturuluyor…')
      const blob = await generateStoryCard({ boardDataUrl, wishCount: wishes.length })

      setLockStep('Kart yükleniyor…')
      let cardUrl = null
      try {
        cardUrl = await uploadStoryCard(blob, { userId: user.id, boardId: boardIdRef.current })
      } catch (e) {
        if (import.meta.env.DEV) console.warn('Kart yüklenemedi, yine de kilitleniyor', e)
      }

      setLockStep('Kapsül mühürleniyor…')
      await lockBoard(boardIdRef.current, {
        userId: user.id,
        background,
        items,
        orientation,
        backgroundConfig,
        wishesBackup: wishes,
        lockedCardUrl: cardUrl,
        persisted: persistedRef.current,
      })
      persistedRef.current = true
      writeLocalWishes(user?.id, [])
      writeLocalDraftBoard(user?.id, null)

      setSaveState('saved')
      setLockOpen(false)
      setStoryCard(blob)
      toast.success('Kapsülün 2027 sonuna kadar mühürlendi 🔒', 5000)
    } catch (e) {
      toast.error(e.message || 'Kilitleme başarısız oldu.')
    } finally {
      setLocking(false)
      setLockStep('')
    }
  }

  /* ---------------- 10 saniyelik demo kilidi ---------------- */
  const handleDemoLock = async () => {
    setDemoLocking(true)
    clearTimeout(saveTimer.current)
    try {
      setSelectedId(null)
      await nextFrame()

      persist({ silent: true })

      let boardDataUrl = null
      try {
        boardDataUrl = stageApi.current?.exportDataURL(1.2, 'image/jpeg')
      } catch (e) {
        if (import.meta.env.DEV) console.warn('Demo tuval görüntüsü alınamadı', e)
      }

      const blob = await generateStoryCard({ boardDataUrl, wishCount: wishes.length })

      const snapshot = {
        id: boardIdRef.current,
        title: board.title || '2027 Vision Board',
        background_style: background,
        canvas_json: {
          version: 2,
          orientation,
          backgroundConfig,
          items,
          wishes_backup: wishes,
        },
        wishes,
        wish_count: wishes.length,
        persisted: persistedRef.current,
      }

      setPendingDemoPayload({ cardBlob: blob, blurredPreviewUrl: boardDataUrl, snapshot })
      setLockOpen(false)
      setStoryCard(blob)
      toast.info('⚡ Demo kilidi aktif! Kartı kapattığında 10 sn geri sayım başlayacak.')
    } catch (e) {
      toast.error(e.message || 'Demo kilidi başlatılamadı.')
    } finally {
      setDemoLocking(false)
    }
  }

  const downloadBoard = () => {
    try {
      setSelectedId(null)
      const url = stageApi.current.exportDataURL(2)
      const a = document.createElement('a')
      a.href = url
      a.download = 'vision-board-2027.png'
      a.click()
    } catch {
      toast.error('Pano indirilemedi.')
    }
  }

  const handleReset = async () => {
    setMenuOpen(false)
    if (!window.confirm('Panon ve tüm dileklerin silinecek. Baştan başlamak istediğine emin misin?')) return
    clearTimeout(saveTimer.current)
    writeLocalWishes(user?.id, [])
    writeLocalDraftBoard(user?.id, null)
    await onReset(boardIdRef.current, persistedRef.current)
  }

  const toggleTool = (id) => {
    setPhotoTarget(null)
    if (window.innerWidth < 1024) setRightOpen(false)
    setTool((t) => (t === id ? null : id))
  }

  const openRightPanel = (tabName) => {
    if (window.innerWidth < 1024) setTool(null)
    setRightTab(tabName)
    setRightOpen(true)
  }

  const toggleMobileWishes = () => {
    setTool(null)
    if (rightOpen && rightTab === 'wishes') {
      setRightOpen(false)
    } else {
      setRightTab('wishes')
      setRightOpen(true)
    }
  }

  /* ---------------- Araç Paneli İçeriği ---------------- */
  const panelTitle = DESKTOP_TOOLS.find((t) => t.id === tool)?.label

  const toolBody = (
    <>
      {tool === 'template' && (
        <TemplatePanel
          orientation={orientation}
          onChangeOrientation={handleChangeOrientation}
          onApply={(id) => applyTemplate(id)}
        />
      )}
      {tool === 'photo' && (
        <PhotoPanel
          userId={user.id}
          boardId={boardId}
          onPick={handlePick}
          target={photoTarget}
          frame={photoFrame}
          setFrame={setPhotoFrame}
        />
      )}
      {tool === 'text' && (
        <TextPanel
          selected={selected}
          onAdd={(o) => addItem(newTextItem(o, orientation))}
          onUpdate={updateItem}
        />
      )}
      {tool === 'sticker' && (
        <StickerPanel
          userId={user.id}
          boardId={boardId}
          onAdd={(s) => addItem(newStickerItem(s, orientation))}
          onAddCustom={(cs) => addItem(newCustomStickerItem(cs, orientation))}
        />
      )}
      {tool === 'background' && (
        <BackgroundPanel
          userId={user.id}
          boardId={boardId}
          backgroundConfig={backgroundConfig}
          onChangeConfig={setBackgroundConfig}
        />
      )}
    </>
  )

  return (
    <div className="paper-bg flex h-[100dvh] flex-col overflow-hidden">
      {/* Kapsül açıldığında (hem gerçek açılış hem demo açılışı) çok katmanlı Y2K konfeti şöleni */}
      {readOnly && <ConfettiBurst showGlow />}

      {/* Üst Navbar: Mobilde sade, tek satır, asla taşmayan kompakt yapı */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/85 bg-white/75 px-3 backdrop-blur-xl sm:h-16 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <DiamondBadge />
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0">
              <p className="truncate font-serif text-xl italic leading-none text-ink-900 sm:text-2xl">
                {readOnly ? 'Hoş Geldin 2027 ✨' : 'Vision Board'}
              </p>
              <p className="hidden truncate text-[10px] font-semibold tracking-[0.14em] text-ink-500 sm:block">
                2027 HAYALLER &amp; ZAMAN KAPSÜLÜ
              </p>
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={() => persist({ silent: false })}
                title={
                  saveState === 'saving'
                    ? 'Kaydediliyor…'
                    : saveState === 'error'
                      ? 'Buluta kaydetmek için dokun'
                      : 'Taslağı kaydet'
                }
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition ${
                  saveState === 'error'
                    ? 'bg-terra-400/15 text-terra-600 hover:bg-terra-400/25'
                    : 'bg-white/80 text-ink-500 hover:bg-white'
                }`}
              >
                {saveState === 'saving' && <Loader2 className="h-3.5 w-3.5 animate-spin text-plum-700" />}
                {saveState === 'saved' && <Cloud className="h-3.5 w-3.5 text-sage-600" />}
                {saveState === 'dirty' && <Cloud className="h-3.5 w-3.5 text-ink-400" />}
                {saveState === 'error' && <CloudOff className="h-3.5 w-3.5 text-terra-600" />}
                <span className="hidden md:inline">
                  {saveState === 'saving'
                    ? 'Kaydediliyor…'
                    : saveState === 'error'
                      ? 'Kaydet'
                      : 'Kaydedildi'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Sağ Aksiyonlar */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Masaüstü Yön Seçici */}
          {!readOnly && (
            <div className="hidden items-center rounded-full border border-white/90 bg-white/80 p-0.5 text-xs ring-1 ring-cream-200 lg:flex">
              <button
                type="button"
                onClick={() => handleChangeOrientation('portrait')}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                  orientation === 'portrait' ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <RectangleVertical className="h-3.5 w-3.5" /> Dikey
              </button>
              <button
                type="button"
                onClick={() => handleChangeOrientation('landscape')}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                  orientation === 'landscape' ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <RectangleHorizontal className="h-3.5 w-3.5" /> Yatay
              </button>
            </div>
          )}

          {/* Masaüstü Özellikler & Dilekler Butonları (Mobilde alt çubukta sabit!) */}
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                if (rightOpen && rightTab === 'props') setRightOpen(false)
                else openRightPanel('props')
              }}
              className={`btn-ghost hidden whitespace-nowrap px-3.5 py-2 text-xs lg:inline-flex ${
                rightOpen && rightTab === 'props' ? 'ring-2 ring-terra-400/60' : ''
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-terra-500" /> Özellikler
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (rightOpen && rightTab === 'wishes') setRightOpen(false)
              else openRightPanel('wishes')
            }}
            className={`btn-ghost hidden whitespace-nowrap px-3.5 py-2 text-xs lg:inline-flex ${
              rightOpen && rightTab === 'wishes' ? 'ring-2 ring-terra-400/60' : ''
            }`}
          >
            <ListChecks className="h-3.5 w-3.5 text-terra-500" />
            <span>Dilekler</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-terra-500 px-1 text-[11px] font-bold text-white">
              {wishes.length}
            </span>
          </button>

          {readOnly ? (
            <>
              {isDemoUnlocked && onResetDemo && (
                <button
                  type="button"
                  className="btn-accent shrink-0 whitespace-nowrap px-3 py-2 text-xs sm:px-4"
                  onClick={() => onResetDemo(wishes)}
                >
                  <ResetIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Demo Kilidini Sıfırla (Editöre Dön)</span>
                  <span className="sm:hidden">Editöre Dön</span>
                </button>
              )}
              <button
                type="button"
                className="btn-primary hidden shrink-0 whitespace-nowrap px-4 py-2 text-xs sm:inline-flex"
                onClick={downloadBoard}
              >
                <Download className="h-3.5 w-3.5" /> Panoyu İndir
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn-accent shrink-0 whitespace-nowrap px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
              onClick={() => setLockOpen(true)}
            >
              <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">2027’ye Kadar Kilitle</span>
              <span className="sm:hidden">Kilitle</span>
            </button>
          )}

          <div className="relative shrink-0">
            <button type="button" className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menü">
              <MoreVertical className="h-5 w-5" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-2xl border border-white/90 bg-white/95 py-1.5 shadow-soft backdrop-blur-xl">
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        handleChangeOrientation(orientation === 'portrait' ? 'landscape' : 'portrait')
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-ink-700 hover:bg-cream-100 lg:hidden"
                    >
                      {orientation === 'portrait' ? (
                        <>
                          <RectangleHorizontal className="h-4 w-4 text-plum-700" /> Yatay Tuvale Geç (4:3)
                        </>
                      ) : (
                        <>
                          <RectangleVertical className="h-4 w-4 text-plum-700" /> Dikey Tuvale Geç (3:4)
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      downloadBoard()
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-ink-700 hover:bg-cream-100"
                  >
                    <Download className="h-4 w-4 text-plum-700" /> PNG Olarak İndir
                  </button>
                  {readOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        fireY2KCelebration()
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-ink-700 hover:bg-cream-100"
                    >
                      <Sparkles className="h-4 w-4 text-terra-500" /> Konfetiyi Tekrar Patlat ✨
                    </button>
                  )}
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <RefreshCcw className="h-4 w-4" /> Panoyu Sıfırla
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-ink-700 hover:bg-cream-100"
                  >
                    <LogOut className="h-4 w-4" /> Çıkış Yap
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Masaüstü Sol Araç Çubuğu */}
        {!readOnly && (
          <nav className="hidden w-20 shrink-0 flex-col items-center gap-1.5 border-r border-white/80 bg-white/65 py-4 backdrop-blur-xl lg:flex">
            {DESKTOP_TOOLS.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => toggleTool(id)}
                className={`flex w-16 flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition ${
                  tool === id ? 'bg-ink-900 text-white shadow-softer' : 'text-ink-700 hover:bg-white/80'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </nav>
        )}

        {/* Masaüstü Sol Açılır Panel */}
        {tool && !readOnly && (
          <section className="hidden min-h-0 w-[320px] shrink-0 flex-col border-r border-white/80 bg-white/75 backdrop-blur-xl lg:flex">
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <h3 className="font-serif text-2xl italic text-ink-900">
                {photoTarget ? 'Çerçeveye Fotoğraf' : panelTitle}
              </h3>
              <button
                type="button"
                className="icon-btn -mr-2 h-8 w-8"
                onClick={() => toggleTool(tool)}
                aria-label="Paneli kapat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-5">{toolBody}</div>
          </section>
        )}

        {/* Tuval Alanı (Mobilde çekmeceler overlay olduğu için her zaman tam boy ve ferah!) */}
        <main className="relative min-h-0 flex-1 p-2.5 sm:p-5">
          {fontsReady ? (
            <CanvasStage
              ref={stageApi}
              items={items}
              background={background}
              backgroundConfig={backgroundConfig}
              orientation={orientation}
              selectedId={selectedId}
              onSelect={handleSelectItem}
              onChange={updateItem}
              onSlotClick={(slot) => openPhotoFor(slot)}
              onEditText={() => openRightPanel('props')}
              readOnly={readOnly}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-terra-500" />
            </div>
          )}

          {/* Seçili Öğe Kayan Hızlı Araç Çubuğu */}
          {selected && !readOnly && (
            <div className="absolute inset-x-0 top-2 z-10 flex justify-center px-2 sm:top-3">
              <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/95 bg-white/95 p-1 shadow-soft backdrop-blur-xl">
                <ToolbarBtn icon={SlidersHorizontal} label="Özellikler" onClick={() => openRightPanel('props')} />
                {selected.type === 'text' && (
                  <ToolbarBtn icon={PencilLine} label="Yazı" onClick={() => openRightPanel('props')} />
                )}
                {selected.type === 'image' && (
                  <ToolbarBtn icon={Replace} label="Değiştir" onClick={() => openPhotoFor(selected)} />
                )}
                {selected.type === 'slot' && (
                  <ToolbarBtn icon={ImagePlus} label="Fotoğraf" onClick={() => openPhotoFor(selected)} />
                )}
                <ToolbarBtn icon={RotateCcw} label="Sola" onClick={() => rotateSelected(-15)} />
                <ToolbarBtn icon={RotateCw} label="Sağa" onClick={() => rotateSelected(15)} />
                <ToolbarBtn icon={ArrowUpToLine} label="Öne" onClick={() => moveLayer('front')} />
                <ToolbarBtn icon={ArrowDownToLine} label="Arkaya" onClick={() => moveLayer('back')} />
                <ToolbarBtn icon={Copy} label="Çoğalt" onClick={duplicateSelected} />
                <span className="mx-0.5 h-5 w-px bg-cream-200" />
                <ToolbarBtn icon={Trash2} label="Sil" danger onClick={deleteSelected} />
              </div>
            </div>
          )}

          {/* Açılış Kutlama Başlığı (Kapsül Açıldığında) */}
          {readOnly && welcomeBannerOpen && (
            <div className="animate-fade-up absolute inset-x-0 top-3 z-10 flex justify-center px-3">
              <div className="chrome-pill flex max-w-md items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold text-plum-800 shadow-soft">
                <button
                  type="button"
                  onClick={() => fireY2KCelebration()}
                  className="shrink-0 text-base transition hover:scale-125"
                  title="Konfetiyi tekrar patlat"
                >
                  ✨
                </button>
                <span className="truncate">
                  {isDemoUnlocked
                    ? 'Hoş Geldin 2027 · Kapsülün Açıldı! Dileklerini tikleyebilirsin ✦'
                    : 'Hoş Geldin 2027 · Kapsülün Açıldı ✨'}
                </span>
                <button
                  type="button"
                  onClick={() => setWelcomeBannerOpen(false)}
                  className="shrink-0 rounded-full p-0.5 text-ink-400 hover:text-ink-800"
                  aria-label="Kapat"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Mobil Yukarı Açılan Araç Çekmecesi (Bottom Sheet - Fotoğraf, Sticker, Yazı, Zemin, Şablon) */}
        {!readOnly && (
          <div className={`fixed inset-0 z-30 lg:hidden ${tool ? '' : 'pointer-events-none'}`}>
            <div
              className={`absolute inset-0 bg-ink-900/30 backdrop-blur-[2px] transition-opacity duration-200 ${
                tool ? 'opacity-100' : 'opacity-0'
              }`}
              onClick={() => setTool(null)}
            />
            <section
              className={`absolute inset-x-0 bottom-[calc(3.9rem+env(safe-area-inset-bottom))] flex max-h-[65dvh] flex-col rounded-t-3xl border-t border-white/95 bg-cream-50/95 px-4 pb-4 pt-2.5 shadow-[0_-18px_48px_-12px_rgba(116,96,178,0.3)] backdrop-blur-2xl transition-transform duration-300 ${
                tool ? 'translate-y-0' : 'translate-y-[115%]'
              }`}
            >
              <div className="mx-auto mb-2 h-1.5 w-11 shrink-0 rounded-full bg-cream-300/90" />
              <div className="flex items-center justify-between pb-2">
                <h3 className="font-serif text-2xl italic text-ink-900">
                  {photoTarget ? 'Çerçeveye Fotoğraf' : panelTitle}
                </h3>
                <button
                  type="button"
                  className="icon-btn -mr-1.5 h-8 w-8"
                  onClick={() => setTool(null)}
                  aria-label="Paneli kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-2">{toolBody}</div>
            </section>
          </div>
        )}

        {/* Sağ Panel (Masaüstünde Sidebar, Mobilde Yukarı Açılan Dilek / Özellikler Bottom Sheet) */}
        <WishDrawer
          open={rightOpen}
          onOpen={() => setRightOpen(true)}
          onClose={() => setRightOpen(false)}
          activeTab={rightTab}
          onTabChange={setRightTab}
          wishes={wishes}
          onAdd={handleAddWish}
          onRemove={handleRemoveWish}
          onToggle={handleToggleWish}
          readOnly={readOnly}
          items={items}
          selected={selected}
          selectedId={selectedId}
          onSelect={handleSelectItem}
          orientation={orientation}
          onChangeOrientation={handleChangeOrientation}
          onUpdateItem={updateItem}
          onScaleItem={scaleSelected}
          onRotateItem={rotateSelected}
          onMoveLayer={moveLayer}
          onMoveItemById={moveItemById}
          onDuplicate={duplicateSelected}
          onDelete={deleteSelected}
          onDeleteById={deleteById}
          onReplacePhoto={() => selected && openPhotoFor(selected)}
          onOpenTool={(t) => {
            setRightOpen(false)
            setTool(t)
          }}
        />
      </div>

      {/* Mobil Alt Navigasyon Çubuğu: Fotoğraf · Sticker · Yazı · Zemin · Şablon · DİLEK EKLE (Asla Kaybolmaz!) */}
      {!readOnly ? (
        <nav className="relative z-40 grid shrink-0 grid-cols-6 border-t border-white/90 bg-white/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
          {MOBILE_TOOLS.map(({ id, label, icon: Icon }) => {
            const active = tool === id
            return (
              <button
                type="button"
                key={id}
                onClick={() => toggleTool(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  active ? 'text-terra-600' : 'text-ink-500'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                    active ? 'bg-terra-400/20 text-terra-600' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </button>
            )
          })}

          {/* Her Zaman Erişilebilir "Dilek Ekle" Sekmesi */}
          <button
            type="button"
            onClick={toggleMobileWishes}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition ${
              rightOpen && rightTab === 'wishes' ? 'text-plum-800' : 'text-terra-600'
            }`}
          >
            <span
              className={`relative flex h-7 w-10 items-center justify-center rounded-full transition ${
                rightOpen && rightTab === 'wishes'
                  ? 'bg-gradient-to-r from-[#f69ec6] to-[#c6a6f9] text-white shadow-softer'
                  : 'bg-terra-400/15 text-terra-600'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-plum-700 px-1 text-[9px] font-bold text-white">
                {wishes.length}
              </span>
            </span>
            <span className="max-w-full truncate">Dilek Ekle</span>
          </button>
        </nav>
      ) : (
        /* Açılmış Kapsül Mobil Alt Barı: Dilekleri Tikle & Panoyu İndir */
        <div className="relative z-40 flex shrink-0 items-center gap-2.5 border-t border-white/90 bg-white/90 px-4 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-2xl lg:hidden">
          <button
            type="button"
            onClick={() => setRightOpen((o) => !o)}
            className="btn-accent flex-1 py-2.5 text-xs"
          >
            <ListChecks className="h-4 w-4" />
            2027 Dilek Listem ({wishes.length})
          </button>
          <button type="button" onClick={downloadBoard} className="btn-ghost shrink-0 px-4 py-2.5 text-xs">
            <Download className="h-4 w-4" /> İndir
          </button>
        </div>
      )}

      {/* Başlangıç Modu & Yön Seçimi Modalı */}
      {starterOpen && !readOnly && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/45 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(e) => e.target === e.currentTarget && setStarterOpen(false)}
        >
          <div className="aura-card-bg animate-sheet-in sm:animate-fade-up w-full max-w-2xl rounded-t-3xl border border-white/90 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <span className="chrome-pill inline-block rounded-full px-3 py-0.5 text-xs font-semibold text-plum-800">
                  ✦ Yeni Vizyon Panosu
                </span>
                <h2 className="mt-2 font-serif text-3xl italic text-ink-900">Tuvalini nasıl başlatmak istersin?</h2>
                <p className="mt-1 text-sm text-ink-500">
                  Önce yönü seç, ardından 15’li kolaj, 30’lu büyük pano veya sınırsız serbest tuvalle başla.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn -mr-2 -mt-2"
                onClick={() => setStarterOpen(false)}
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/90 bg-white/75 p-2">
              <span className="px-2 text-xs font-semibold text-ink-500">Tuval Yönü:</span>
              <button
                type="button"
                onClick={() => handleChangeOrientation('portrait')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  orientation === 'portrait' ? 'bg-ink-900 text-white shadow-softer' : 'text-ink-700 hover:bg-cream-100'
                }`}
              >
                <RectangleVertical className="h-4 w-4" /> Dikey (3:4)
              </button>
              <button
                type="button"
                onClick={() => handleChangeOrientation('landscape')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  orientation === 'landscape' ? 'bg-ink-900 text-white shadow-softer' : 'text-ink-700 hover:bg-cream-100'
                }`}
              >
                <RectangleHorizontal className="h-4 w-4" /> Yatay (4:3)
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {TEMPLATE_OPTIONS.map(({ id, badge, title, desc, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => applyTemplate(id, { askConfirm: false, customOrientation: orientation })}
                  className="group flex flex-col items-start rounded-2xl border border-white/90 bg-white/85 p-4 text-left shadow-softer transition hover:-translate-y-1 hover:bg-white hover:shadow-soft"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream-100 text-plum-800 transition group-hover:bg-terra-500 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold text-ink-700">
                      {badge}
                    </span>
                  </div>
                  <span className="mt-3 font-serif text-xl italic text-ink-900">{title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-ink-500">{desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <LockModal
        open={lockOpen}
        onClose={() => setLockOpen(false)}
        onConfirm={handleLock}
        onDemoConfirm={handleDemoLock}
        wishCount={wishes.length}
        itemCount={items.filter((i) => i.type !== 'slot').length}
        loading={locking}
        demoLoading={demoLocking}
        step={lockStep}
      />

      {storyCard && (
        <StoryCardGenerator
          title={pendingDemoPayload ? '⚡ Demo Kilitlendi · Paylaşım Kartın' : 'Panon Kilitlendi 🔒'}
          blob={storyCard}
          onClose={() => {
            const b = storyCard
            const demoPayload = pendingDemoPayload
            setStoryCard(null)
            setPendingDemoPayload(null)
            if (demoPayload) {
              onDemoLocked?.(demoPayload)
            } else {
              onLocked?.(b)
            }
          }}
        />
      )}
    </div>
  )
}

function ToolbarBtn({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition active:scale-95 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-ink-700 hover:bg-cream-100'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden xl:inline">{label}</span>
    </button>
  )
}
