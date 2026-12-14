import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ImagePlus, Type, Sticker, Palette, LayoutGrid, ListChecks, Lock, Trash2,
  ArrowUpToLine, ArrowDownToLine, RotateCcw, RotateCw, Copy, Replace, PencilLine,
  Cloud, CloudOff, Loader2, Hourglass, MoreVertical, LogOut, RefreshCcw, Download,
  X, PartyPopper, SlidersHorizontal, RectangleVertical, RectangleHorizontal, Zap, RotateCcw as ResetIcon,
} from 'lucide-react'
import CanvasStage from './CanvasStage'
import ConfettiBurst from '../ConfettiBurst'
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

const TOOLS = [
  { id: 'template', label: 'Şablon', icon: LayoutGrid },
  { id: 'photo', label: 'Fotoğraf', icon: ImagePlus },
  { id: 'text', label: 'Yazı', icon: Type },
  { id: 'sticker', label: 'Sticker', icon: Sticker },
  { id: 'background', label: 'Zemin', icon: Palette },
]

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

function localWishesKey(userId) {
  return `zk_wishes_${userId || 'guest'}`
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

  const [orientation, setOrientation] = useState(() => board.canvas_json?.orientation || 'portrait')
  const [items, setItems] = useState(() => board.canvas_json?.items || [])
  const [backgroundConfig, setBackgroundConfig] = useState(() => initBgConfig(board))
  const [wishes, setWishes] = useState(() => {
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

  // Sağ panel: masaüstünde (>= 1024px) varsayılan açık
  const [rightOpen, setRightOpen] = useState(() => readOnly || (typeof window !== 'undefined' && window.innerWidth >= 1024))
  const [rightTab, setRightTab] = useState(() => (readOnly ? 'wishes' : 'wishes'))
  const [menuOpen, setMenuOpen] = useState(false)
  const [starterOpen, setStarterOpen] = useState(() => Boolean(board.isNewDraft && !readOnly))

  const [saveState, setSaveState] = useState(board.persisted ? 'saved' : 'dirty')
  const [lockOpen, setLockOpen] = useState(false)
  const [locking, setLocking] = useState(false)
  const [demoLocking, setDemoLocking] = useState(false)
  const [lockStep, setLockStep] = useState('')
  const [storyCard, setStoryCard] = useState(null)
  const [pendingDemoPayload, setPendingDemoPayload] = useState(null)

  const selected = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId])
  const background = backgroundConfig.presetId || 'aura-y2k'

  // Bir öğe seçildiğinde masaüstünde sağ panel açıksa ve kullanıcı özellik düzenlemek isterse kolay erişim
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
      if (!persistedRef.current) {
        saveTimer.current = setTimeout(() => persist({ silent: true }), 800)
      }
      return
    }
    setSaveState('dirty')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => persist({ silent: true }), 1200)
    return () => clearTimeout(saveTimer.current)
  }, [items, orientation, backgroundConfig, wishes, persist, readOnly])

  useEffect(() => {
    const h = (e) => {
      if (saveState === 'dirty' || saveState === 'saving') {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [saveState])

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
      console.warn('Supabase dilek kaydı başarısız, yerel taslak olarak eklendi:', e.message)
    }

    // Veritabanı tablosu henüz kurulmamışsa veya bağlantı hatası varsa yerel olarak anında ekle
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
        await removeWish(id)
      } catch (e) {
        console.warn('Dilek sunucudan silinemedi:', e.message)
      }
    }
  }

  const handleToggleWish = async (id, val) => {
    const target = wishes.find((w) => w.id === id)
    setWishes((l) => l.map((w) => (w.id === id ? { ...w, is_completed: val } : w)))
    if (target && !target.localOnly) {
      try {
        await toggleWish(id, val)
      } catch (e) {
        console.warn('Dilek durumu sunucuda güncellenemedi:', e.message)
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
        boardDataUrl = stageApi.current?.exportDataURL(0.75, 'image/jpeg')
      } catch (e) {
        console.warn('Tuval görüntüsü alınamadı', e)
      }

      setLockStep('Story kartı oluşturuluyor…')
      const blob = await generateStoryCard({ boardDataUrl, wishCount: wishes.length })

      setLockStep('Kart yükleniyor…')
      let cardUrl = null
      try {
        cardUrl = await uploadStoryCard(blob, { userId: user.id, boardId: boardIdRef.current })
      } catch (e) {
        console.warn('Kart yüklenemedi, yine de kilitleniyor', e)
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

      // Taslağı kalıcı kilitlemeden arka planda kaydet
      persist({ silent: true })

      let boardDataUrl = null
      try {
        boardDataUrl = stageApi.current?.exportDataURL(0.75, 'image/jpeg')
      } catch (e) {
        console.warn('Demo tuval görüntüsü alınamadı', e)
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
      toast.info('⚡ Demo kilidi aktif! Kartı inceledikten sonra 10 sn geri sayım başlayacak.')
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
    await onReset(boardIdRef.current, persistedRef.current)
  }

  const toggleTool = (id) => {
    setPhotoTarget(null)
    setTool((t) => (t === id ? null : id))
  }

  const openRightPanel = (tabName) => {
    setRightTab(tabName)
    setRightOpen(true)
  }

  /* ---------------- render ---------------- */
  const panelTitle = TOOLS.find((t) => t.id === tool)?.label

  const panel = tool && !readOnly && (
    <section className="order-2 flex max-h-[45dvh] min-h-0 shrink-0 flex-col border-t border-cream-200 bg-cream-50/95 backdrop-blur-md lg:order-none lg:max-h-none lg:w-[320px] lg:border-r lg:border-t-0">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <h3 className="font-serif text-xl font-semibold">{photoTarget ? 'Çerçeveye Fotoğraf' : panelTitle}</h3>
        <button type="button" className="icon-btn -mr-2 h-8 w-8" onClick={() => toggleTool(tool)} aria-label="Paneli kapat">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-5">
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
      </div>
    </section>
  )

  return (
    <div className="paper-bg flex h-[100dvh] flex-col">
      {isDemoUnlocked && <ConfettiBurst count={48} />}
      {/* Üst bar */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-cream-200/90 bg-cream-50/90 px-3 py-2.5 backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-terra-500 to-plum-700 text-white shadow-softer">
            <Hourglass className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-semibold leading-tight sm:text-xl">
              {readOnly ? 'Kapsül Açıldı 🎉' : '2027 Vision Board'}
            </p>
            {!readOnly && (
              <p className="flex items-center gap-1 text-[11px] text-ink-500">
                {saveState === 'saving' && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" /> Kaydediliyor…
                  </>
                )}
                {saveState === 'saved' && (
                  <>
                    <Cloud className="h-3 w-3 text-sage-500" /> Taslak kaydedildi
                  </>
                )}
                {saveState === 'dirty' && (
                  <>
                    <Cloud className="h-3 w-3" /> Değişiklikler…
                  </>
                )}
                {saveState === 'error' && (
                  <button type="button" className="flex items-center gap-1 text-terra-600 underline" onClick={() => persist()}>
                    <CloudOff className="h-3 w-3" /> Buluta kaydetmeyi dene
                  </button>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Hızlı Yön Değiştirme (Masaüstü) */}
        {!readOnly && (
          <div className="hidden items-center rounded-full border border-cream-300/80 bg-white/80 p-0.5 text-xs sm:flex">
            <button
              type="button"
              onClick={() => handleChangeOrientation('portrait')}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
                orientation === 'portrait' ? 'bg-ink-900 text-cream-50' : 'text-ink-500 hover:text-ink-900'
              }`}
              title="Dikey Tuval (3:4)"
            >
              <RectangleVertical className="h-3.5 w-3.5" /> Dikey
            </button>
            <button
              type="button"
              onClick={() => handleChangeOrientation('landscape')}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
                orientation === 'landscape' ? 'bg-ink-900 text-cream-50' : 'text-ink-500 hover:text-ink-900'
              }`}
              title="Yatay Tuval (4:3)"
            >
              <RectangleHorizontal className="h-3.5 w-3.5" /> Yatay
            </button>
          </div>
        )}

        {/* Sağ Panel: Özellikler & Dilekler Butonları */}
        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              if (rightOpen && rightTab === 'props') setRightOpen(false)
              else openRightPanel('props')
            }}
            className={`btn-ghost px-3 ${rightOpen && rightTab === 'props' ? 'border-terra-400 bg-white' : ''}`}
            title="Öğe Özellikleri & Katmanlar"
          >
            <SlidersHorizontal className="h-4 w-4 text-terra-500" />
            <span className="hidden md:inline">Özellikler</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (rightOpen && rightTab === 'wishes') setRightOpen(false)
            else openRightPanel('wishes')
          }}
          className={`btn-ghost relative px-3 sm:px-4 ${rightOpen && rightTab === 'wishes' ? 'border-terra-400 bg-white' : ''}`}
          aria-label="Dilek listesi"
        >
          <ListChecks className="h-4 w-4 text-terra-500" />
          <span className="hidden sm:inline">Dilekler</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-terra-500 px-1 text-[11px] font-semibold text-white">
            {wishes.length}
          </span>
        </button>

        {readOnly ? (
          <div className="flex items-center gap-2">
            {isDemoUnlocked && onResetDemo && (
              <button
                type="button"
                className="btn-accent px-3.5 sm:px-4"
                onClick={() => onResetDemo(wishes)}
              >
                <ResetIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Demo Kilidini Sıfırla (Editöre Dön)</span>
                <span className="sm:hidden">Editöre Dön</span>
              </button>
            )}
            <button type="button" className="btn-primary px-3 sm:px-4" onClick={downloadBoard}>
              <Download className="h-4 w-4" /> <span className="hidden sm:inline">Panoyu İndir</span>
            </button>
          </div>
        ) : (
          <button type="button" className="btn-accent px-3 sm:px-4" onClick={() => setLockOpen(true)}>
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">2027’ye Kadar Kilitle</span>
            <span className="sm:hidden">Kilitle</span>
          </button>
        )}

        <div className="relative">
          <button type="button" className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menü">
            <MoreVertical className="h-5 w-5" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-cream-200 bg-white py-1 shadow-soft">
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      downloadBoard()
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream-100"
                  >
                    <Download className="h-4 w-4" /> Taslağı PNG indir
                  </button>
                )}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <RefreshCcw className="h-4 w-4" /> Baştan başla
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream-100"
                >
                  <LogOut className="h-4 w-4" /> Çıkış yap
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Masaüstü sol araç çubuğu */}
        {!readOnly && (
          <nav className="hidden w-20 shrink-0 flex-col items-center gap-1.5 border-r border-cream-200/90 bg-cream-50/80 py-4 backdrop-blur-sm lg:flex">
            {TOOLS.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => toggleTool(id)}
                className={`flex w-16 flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-medium transition ${
                  tool === id ? 'bg-ink-900 text-cream-50 shadow-softer' : 'text-ink-700 hover:bg-cream-200/70'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </nav>
        )}

        {panel}

        {/* Tuval alanı */}
        <main className="relative order-1 min-h-0 flex-1 p-3 sm:p-6 lg:order-none">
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

          {/* Seçili öğe kayan hızlı araç çubuğu */}
          {selected && !readOnly && (
            <div className="absolute inset-x-0 top-2 z-10 flex justify-center px-2 sm:top-4">
              <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-cream-200 bg-white/95 p-1 shadow-soft backdrop-blur">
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
                <span className="mx-0.5 h-6 w-px bg-cream-200" />
                <ToolbarBtn icon={Trash2} label="Sil" danger onClick={deleteSelected} />
              </div>
            </div>
          )}

          {readOnly && (
            <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-3">
              <span className="chrome-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-plum-800 shadow-soft sm:text-sm">
                {isDemoUnlocked ? (
                  <>
                    <Zap className="h-4 w-4 text-terra-500" /> Demo Kapsül Açıldı! Sağdan dileklerini tikleyip test edebilirsin ✦
                  </>
                ) : (
                  <>
                    <PartyPopper className="h-4 w-4 text-terra-500" /> Bir yıl önceki hayallerin ✦
                  </>
                )}
              </span>
            </div>
          )}
        </main>

        {/* Sağ Panel: Özellikler + Katmanlar + 2027 Dilek Listesi */}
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
          onOpenTool={(t) => setTool(t)}
        />
      </div>

      {/* Mobil alt araç çubuğu */}
      {!readOnly && (
        <nav className="order-3 grid shrink-0 grid-cols-5 border-t border-cream-200 bg-cream-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => toggleTool(id)}
              className={`flex flex-col items-center gap-1 py-2 text-[10px] font-medium transition ${
                tool === id ? 'text-terra-600' : 'text-ink-500'
              }`}
            >
              <span className={`flex h-8 w-11 items-center justify-center rounded-full transition ${tool === id ? 'bg-terra-500/15' : ''}`}>
                <Icon className="h-5 w-5" />
              </span>
              {label}
            </button>
          ))}
        </nav>
      )}

      {/* Başlangıç Modu & Yön Seçimi Modalı (15'li / 30'lu / Sınırsız + Dikey / Yatay) */}
      {starterOpen && !readOnly && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink-900/50 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(e) => e.target === e.currentTarget && setStarterOpen(false)}
        >
          <div className="animate-sheet-in sm:animate-fade-up w-full max-w-2xl rounded-t-3xl border border-white/70 bg-cream-50 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block rounded-full bg-gold-100 px-3 py-0.5 text-xs font-semibold text-plum-800">
                  Yeni Vizyon Panosu
                </span>
                <h2 className="mt-2 font-serif text-3xl font-semibold">Tuvalini nasıl başlatmak istersin?</h2>
                <p className="mt-1 text-sm text-ink-500">
                  Önce yönü seç, ardından 15’li kolaj, 30’lu büyük pano veya sınırsız serbest tuvalle başla.
                </p>
              </div>
              <button type="button" className="icon-btn -mr-2 -mt-2" onClick={() => setStarterOpen(false)} aria-label="Kapat">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Yön Seçimi */}
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-cream-200 bg-white/80 p-2">
              <span className="px-2 text-xs font-semibold text-ink-500">Tuval Yönü:</span>
              <button
                type="button"
                onClick={() => handleChangeOrientation('portrait')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  orientation === 'portrait' ? 'bg-ink-900 text-cream-50 shadow-softer' : 'text-ink-700 hover:bg-cream-100'
                }`}
              >
                <RectangleVertical className="h-4 w-4" /> Dikey (3:4)
              </button>
              <button
                type="button"
                onClick={() => handleChangeOrientation('landscape')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                  orientation === 'landscape' ? 'bg-ink-900 text-cream-50 shadow-softer' : 'text-ink-700 hover:bg-cream-100'
                }`}
              >
                <RectangleHorizontal className="h-4 w-4" /> Yatay (4:3)
              </button>
            </div>

            {/* 3 Mod Kartı */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {TEMPLATE_OPTIONS.map(({ id, badge, title, desc, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => applyTemplate(id, { askConfirm: false, customOrientation: orientation })}
                  className="group flex flex-col items-start rounded-2xl border border-cream-200 bg-white p-4 text-left transition hover:-translate-y-1 hover:border-gold-400 hover:shadow-soft"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100/80 text-terra-600 transition group-hover:bg-terra-500 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-[11px] font-semibold text-ink-700">
                      {badge}
                    </span>
                  </div>
                  <span className="mt-3 font-serif text-lg font-semibold text-ink-900">{title}</span>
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
          title={pendingDemoPayload ? '⚡ Demo Kilitlendi · Story Kartın' : 'Panon kilitlendi 🔒'}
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
      className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition active:scale-95 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-ink-700 hover:bg-cream-200'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden xl:inline">{label}</span>
    </button>
  )
}
