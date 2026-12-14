import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ImagePlus, Type, Sticker, Palette, LayoutGrid, Grid3x3, PenTool, ListChecks, Lock, Trash2,
  ArrowUpToLine, ArrowDownToLine, RotateCcw, RotateCw, Copy, Replace, PencilLine, Cloud, CloudOff,
  Loader2, Hourglass, MoreVertical, LogOut, RefreshCcw, Download, X, PartyPopper,
} from 'lucide-react'
import CanvasStage from './CanvasStage'
import PhotoPanel from './PhotoPanel'
import TextPanel from './TextPanel'
import { StickerPanel, BackgroundPanel, TemplatePanel } from './Panels'
import WishDrawer from '../WishDrawer'
import LockModal from '../LockModal'
import StoryCardGenerator, { generateStoryCard } from '../StoryCardGenerator'
import { useToast } from '../../context/ToastContext'
import { FONTS } from '../../lib/constants'
import { newImageItem, newStickerItem, newTextItem, fillSlot, createTemplate, uid } from '../../lib/board'
import { saveBoard, lockBoard, addWish, removeWish, toggleWish } from '../../lib/boardService'
import { uploadStoryCard } from '../../lib/imageUpload'

const TOOLS = [
  { id: 'template', label: 'Şablon', icon: LayoutGrid },
  { id: 'photo', label: 'Fotoğraf', icon: ImagePlus },
  { id: 'text', label: 'Yazı', icon: Type },
  { id: 'sticker', label: 'Sticker', icon: Sticker },
  { id: 'background', label: 'Arka Plan', icon: Palette },
]

const STARTER_TEMPLATES = [
  {
    id: 'polaroid6',
    title: '6’lı Polaroid',
    desc: 'Mantar pano üzerinde bantlı polaroidler.',
    icon: LayoutGrid,
  },
  {
    id: 'collage9',
    title: '9’lu Estetik Kolaj',
    desc: 'Krem kağıt üzerinde düzenli 3×3 kolaj.',
    icon: Grid3x3,
  },
  {
    id: 'free',
    title: 'Serbest Tuval',
    desc: 'Boş pano üzerinde özgür yerleşim.',
    icon: PenTool,
  },
]

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

// Konva yazıları doğru ölçebilsin diye fontları önceden yükle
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

export default function BoardEditor({ board, user, readOnly = false, onLocked, onReset, onSignOut }) {
  const toast = useToast()
  const stageApi = useRef(null)
  const fontsReady = useFontsReady()

  const [boardId, setBoardId] = useState(board.id)
  const boardIdRef = useRef(board.id)
  const persistedRef = useRef(Boolean(board.persisted))

  const [items, setItems] = useState(() => board.canvas_json?.items || [])
  const [background, setBackground] = useState(board.background_style || 'paper')
  const [wishes, setWishes] = useState(board.wishes || [])
  const [selectedId, setSelectedId] = useState(null)
  const [tool, setTool] = useState(null)
  const [photoTarget, setPhotoTarget] = useState(null) // slot ya da değiştirilecek görsel
  const [photoFrame, setPhotoFrame] = useState('polaroid')
  const [wishOpen, setWishOpen] = useState(() => readOnly || window.innerWidth >= 1280)
  const [menuOpen, setMenuOpen] = useState(false)
  const [starterOpen, setStarterOpen] = useState(() => Boolean(board.isNewDraft && !readOnly))

  const [saveState, setSaveState] = useState(board.persisted ? 'saved' : 'dirty') // saved | dirty | saving | error
  const [lockOpen, setLockOpen] = useState(false)
  const [locking, setLocking] = useState(false)
  const [lockStep, setLockStep] = useState('')
  const [storyCard, setStoryCard] = useState(null)

  const selected = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId])

  /* ---------------- otomatik kayıt ---------------- */
  const firstRender = useRef(true)
  const saveTimer = useRef(null)
  const latest = useRef({ items, background })
  latest.current = { items, background }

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
    if (firstRender.current) {
      firstRender.current = false
      // Yeni oluşturulmuş taslaksa ilk kaydı arka planda sessizce başlat
      if (!persistedRef.current) {
        saveTimer.current = setTimeout(() => persist({ silent: true }), 800)
      }
      return
    }
    setSaveState('dirty')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => persist(), 1200)
    return () => clearTimeout(saveTimer.current)
  }, [items, background, persist, readOnly])

  // Kaydedilmemiş değişiklik varken sayfadan çıkışta uyar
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

  /* ---------------- şablon uygulama ---------------- */
  const applyTemplate = (templateId, { askConfirm = true } = {}) => {
    const hasUserContent = items.some((i) => i.type === 'image')
    if (askConfirm && hasUserContent) {
      if (!window.confirm('Şablon değiştirmek mevcut tuval yerleşimini sıfırlar. Devam edilsin mi?')) return
    }
    const tpl = createTemplate(templateId)
    setSelectedId(null)
    setBackground(tpl.background)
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

  const deleteSelected = useCallback(() => {
    if (!selectedId) return
    setItems((l) => l.filter((i) => i.id !== selectedId))
    setSelectedId(null)
  }, [selectedId])

  const moveLayer = (dir) => {
    setItems((l) => {
      const idx = l.findIndex((i) => i.id === selectedId)
      if (idx < 0) return l
      const copy = [...l]
      const [it] = copy.splice(idx, 1)
      if (dir === 'front') copy.push(it)
      else copy.unshift(it)
      return copy
    })
  }

  const rotate = (deg) => selected && updateItem(selected.id, { rotation: ((selected.rotation || 0) + deg) % 360 })

  const duplicate = () => {
    if (!selected) return
    addItem({ ...selected, id: uid(), x: selected.x + 30, y: selected.y + 30 })
  }

  // Klavye kısayolları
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
    addItem(newImageItem({ ...photo, frame: photoFrame }))
  }

  /* ---------------- dilekler ---------------- */
  const handleAddWish = async (content) => {
    try {
      let targetBoardId = boardIdRef.current
      if (!persistedRef.current) {
        const savedId = await persist()
        if (!savedId) return false
        targetBoardId = savedId
      }
      const w = await addWish({ boardId: targetBoardId, userId: user.id, content })
      setWishes((l) => [...l, w])
      return true
    } catch (e) {
      toast.error(e.message)
      return false
    }
  }
  const handleRemoveWish = async (id) => {
    try {
      await removeWish(id)
      setWishes((l) => l.filter((w) => w.id !== id))
    } catch (e) {
      toast.error(e.message)
    }
  }
  const handleToggleWish = async (id, val) => {
    setWishes((l) => l.map((w) => (w.id === id ? { ...w, is_completed: val } : w)))
    try {
      await toggleWish(id, val)
    } catch (e) {
      setWishes((l) => l.map((w) => (w.id === id ? { ...w, is_completed: !val } : w)))
      toast.error(e.message)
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
        boardDataUrl = stageApi.current?.exportDataURL(0.6, 'image/jpeg')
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
        lockedCardUrl: cardUrl,
        persisted: persistedRef.current,
      })
      persistedRef.current = true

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
    await onReset(boardIdRef.current, persistedRef.current)
  }

  const toggleTool = (id) => {
    setPhotoTarget(null)
    setTool((t) => (t === id ? null : id))
  }

  /* ---------------- render ---------------- */
  const panelTitle = TOOLS.find((t) => t.id === tool)?.label

  const panel = tool && !readOnly && (
    <section className="order-2 flex max-h-[44dvh] min-h-0 shrink-0 flex-col border-t border-cream-200 bg-cream-50/95 lg:order-none lg:max-h-none lg:w-[320px] lg:border-r lg:border-t-0">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <h3 className="font-serif text-lg font-semibold">{photoTarget ? 'Çerçeveye fotoğraf' : panelTitle}</h3>
        <button className="icon-btn -mr-2 h-8 w-8" onClick={() => toggleTool(tool)} aria-label="Paneli kapat">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        {tool === 'template' && <TemplatePanel onApply={(id) => applyTemplate(id)} />}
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
          <TextPanel selected={selected} onAdd={(o) => addItem(newTextItem(o))} onUpdate={updateItem} />
        )}
        {tool === 'sticker' && <StickerPanel onAdd={(s) => addItem(newStickerItem(s))} />}
        {tool === 'background' && <BackgroundPanel value={background} onChange={setBackground} />}
      </div>
    </section>
  )

  return (
    <div className="flex h-[100dvh] flex-col bg-cream-100">
      {/* Üst bar */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-cream-200 bg-cream-50/90 px-3 py-2.5 backdrop-blur sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-terra-500 text-white">
            <Hourglass className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-semibold leading-tight sm:text-lg">
              {readOnly ? 'Kapsül açıldı 🎉' : '2027 Vision Board'}
            </p>
            {!readOnly && (
              <p className="flex items-center gap-1 text-[11px] text-ink-500">
                {saveState === 'saving' && (<><Loader2 className="h-3 w-3 animate-spin" /> Kaydediliyor…</>)}
                {saveState === 'saved' && (<><Cloud className="h-3 w-3" /> Taslak kaydedildi</>)}
                {saveState === 'dirty' && (<><Cloud className="h-3 w-3" /> Değişiklikler…</>)}
                {saveState === 'error' && (
                  <button className="flex items-center gap-1 text-red-600" onClick={() => persist()}>
                    <CloudOff className="h-3 w-3" /> Kaydedilemedi · tekrar dene
                  </button>
                )}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={() => setWishOpen((o) => !o)}
          className={`btn-ghost relative px-3 sm:px-4 ${wishOpen ? 'border-terra-400' : ''}`}
          aria-label="Dilek listesi"
        >
          <ListChecks className="h-4 w-4" />
          <span className="hidden sm:inline">Dilekler</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-terra-500 px-1 text-[11px] font-semibold text-white">
            {wishes.length}
          </span>
        </button>

        {readOnly ? (
          <button className="btn-primary px-3 sm:px-4" onClick={downloadBoard}>
            <Download className="h-4 w-4" /> <span className="hidden sm:inline">Panoyu İndir</span>
          </button>
        ) : (
          <button className="btn-accent px-3 sm:px-4" onClick={() => setLockOpen(true)}>
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">2027’ye Kadar Kilitle</span>
            <span className="sm:hidden">Kilitle</span>
          </button>
        )}

        <div className="relative">
          <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menü">
            <MoreVertical className="h-5 w-5" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-cream-200 bg-white py-1 shadow-soft">
                {!readOnly && (
                  <button onClick={downloadBoard} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream-100">
                    <Download className="h-4 w-4" /> Taslağı PNG indir
                  </button>
                )}
                {!readOnly && (
                  <button onClick={handleReset} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                    <RefreshCcw className="h-4 w-4" /> Baştan başla
                  </button>
                )}
                <button onClick={onSignOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-cream-100">
                  <LogOut className="h-4 w-4" /> Çıkış yap
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Masaüstü araç çubuğu */}
        {!readOnly && (
          <nav className="hidden w-20 shrink-0 flex-col items-center gap-1 border-r border-cream-200 bg-cream-50/80 py-4 lg:flex">
            {TOOLS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => toggleTool(id)}
                className={`flex w-16 flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-medium transition ${
                  tool === id ? 'bg-ink-900 text-cream-50' : 'text-ink-700 hover:bg-cream-200'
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
              selectedId={selectedId}
              onSelect={setSelectedId}
              onChange={updateItem}
              onSlotClick={(slot) => openPhotoFor(slot)}
              onEditText={() => setTool('text')}
              readOnly={readOnly}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-terra-500" />
            </div>
          )}

          {/* Seçili öğe araç çubuğu */}
          {selected && !readOnly && (
            <div className="absolute inset-x-0 top-2 z-10 flex justify-center px-2 sm:top-4">
              <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-cream-200 bg-white/95 p-1 shadow-soft backdrop-blur">
                {selected.type === 'text' && (
                  <ToolbarBtn icon={PencilLine} label="Düzenle" onClick={() => setTool('text')} />
                )}
                {selected.type === 'image' && (
                  <ToolbarBtn icon={Replace} label="Değiştir" onClick={() => openPhotoFor(selected)} />
                )}
                {selected.type === 'slot' && (
                  <ToolbarBtn icon={ImagePlus} label="Fotoğraf" onClick={() => openPhotoFor(selected)} />
                )}
                <ToolbarBtn icon={RotateCcw} label="Sola döndür" onClick={() => rotate(-15)} />
                <ToolbarBtn icon={RotateCw} label="Sağa döndür" onClick={() => rotate(15)} />
                <ToolbarBtn icon={ArrowUpToLine} label="Öne getir" onClick={() => moveLayer('front')} />
                <ToolbarBtn icon={ArrowDownToLine} label="Arkaya gönder" onClick={() => moveLayer('back')} />
                <ToolbarBtn icon={Copy} label="Çoğalt" onClick={duplicate} />
                <span className="mx-0.5 h-6 w-px bg-cream-200" />
                <ToolbarBtn icon={Trash2} label="Sil" danger onClick={deleteSelected} />
              </div>
            </div>
          )}

          {readOnly && (
            <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
              <span className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm shadow-soft">
                <PartyPopper className="h-4 w-4 text-terra-500" /> Bir yıl önceki hayallerin
              </span>
            </div>
          )}
        </main>

        <WishDrawer
          open={wishOpen}
          onClose={() => setWishOpen(false)}
          wishes={wishes}
          onAdd={handleAddWish}
          onRemove={handleRemoveWish}
          onToggle={readOnly ? handleToggleWish : undefined}
          readOnly={readOnly}
        />
      </div>

      {/* Mobil alt araç çubuğu */}
      {!readOnly && (
        <nav className="order-3 grid shrink-0 grid-cols-5 border-t border-cream-200 bg-cream-50 pb-[env(safe-area-inset-bottom)] lg:hidden">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => toggleTool(id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition ${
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

      {/* İlk kez açılan pano için hızlı başlangıç modu seçimi */}
      {starterOpen && !readOnly && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink-900/45 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(e) => e.target === e.currentTarget && setStarterOpen(false)}
        >
          <div className="animate-sheet-in sm:animate-fade-up w-full max-w-xl rounded-t-3xl bg-cream-50 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-soft sm:rounded-3xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold">Panonu nasıl başlatmak istersin?</h2>
                <p className="mt-1 text-sm text-ink-500">Bir şablon seç veya doğrudan serbest tuvalle devam et.</p>
              </div>
              <button className="icon-btn -mr-2 -mt-2" onClick={() => setStarterOpen(false)} aria-label="Kapat">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {STARTER_TEMPLATES.map(({ id, title, desc, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => applyTemplate(id, { askConfirm: false })}
                  className="flex flex-col items-start rounded-2xl border border-cream-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-terra-400 hover:shadow-softer"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream-100 text-terra-500">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-3 font-serif text-base font-semibold">{title}</span>
                  <span className="mt-1 text-xs text-ink-500">{desc}</span>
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
        wishCount={wishes.length}
        itemCount={items.filter((i) => i.type !== 'slot').length}
        loading={locking}
        step={lockStep}
      />

      {storyCard && (
        <StoryCardGenerator
          blob={storyCard}
          onClose={() => {
            const b = storyCard
            setStoryCard(null)
            onLocked?.(b)
          }}
        />
      )}
    </div>
  )
}

function ToolbarBtn({ icon: Icon, label, onClick, danger }) {
  return (
    <button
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
