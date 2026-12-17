import { useRef, useState } from 'react'
import {
  X, Plus, Trash2, Loader2, Check, ListChecks, SlidersHorizontal, Layers,
  ArrowUpToLine, ArrowDownToLine, ChevronUp, ChevronDown, RotateCcw, RotateCw,
  Copy, Replace, ImagePlus, Type, Sticker, AlignLeft, AlignCenter, AlignRight,
  Sparkles, RectangleVertical, RectangleHorizontal, PanelRightOpen, Move, ZoomIn,
} from 'lucide-react'
import { FONTS, TEXT_COLORS } from '../lib/constants'
import { PinkHeartDiceIcon } from './BoardEditor/LuckyCatDiceModal'

const IDEAS = [
  'İspanya’ya seyahat etmek',
  'İlk stajıma / hayalimdeki işe başlamak',
  'Kendi rutinimi & sabah ritüelimi kurmak',
  'Her ay en az 2 kitap bitirmek',
  'Haftada 3 gün pilates / yürüyüş',
  'Yeni bir dilde akıcı konuşmak',
]

const FRAME_STYLES = [
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'taped', label: 'Bantlı' },
  { id: 'plain', label: 'İnce Beyaz' },
  { id: 'none', label: 'Çerçevesiz' },
]

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0.5))

/* ------------------------------------------------------------------ */
/*  Çerçeve İçi Etkileşimli Fotoğraf Sürükleme / Hizalama Kutusu       */
/* ------------------------------------------------------------------ */

function InteractivePhotoCropper({ item, onUpdateItem }) {
  const boxRef = useRef(null)
  const dragRef = useRef(null)

  const cropX = clamp01(item.cropX ?? 0.5)
  const cropY = clamp01(item.cropY ?? 0.5)
  const cropScale = Math.max(1, Number(item.cropScale) || 1)
  const aspect = Math.max(0.55, Math.min(1.8, (item.width || 1) / Math.max(1, item.height || 1)))

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startCropX: cropX,
      startCropY: cropY,
    }
  }

  const handlePointerMove = (e) => {
    if (!dragRef.current || !boxRef.current) return
    const rect = boxRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    // Parmağı sağa/aşağı çektikçe görsel o yöne kaysın
    const sensitivity = 1.35 / cropScale
    const dx = ((e.clientX - dragRef.current.startX) / rect.width) * sensitivity
    const dy = ((e.clientY - dragRef.current.startY) / rect.height) * sensitivity
    onUpdateItem(item.id, {
      cropX: Number(clamp01(dragRef.current.startCropX - dx).toFixed(4)),
      cropY: Number(clamp01(dragRef.current.startCropY - dy).toFixed(4)),
    })
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  return (
    <div className="space-y-2.5 rounded-2xl border border-terra-400/35 bg-cream-50/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-900">
          <Move className="h-3.5 w-3.5 text-terra-500" /> Fotoğrafı Çerçeve İçinde Hizala
        </span>
        <button
          type="button"
          onClick={() => onUpdateItem(item.id, { cropX: 0.5, cropY: 0.5, cropScale: 1 })}
          className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-plum-700 ring-1 ring-cream-300 hover:bg-cream-100"
        >
          Ortala
        </button>
      </div>

      <div
        ref={boxRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ aspectRatio: String(aspect), touchAction: 'none' }}
        className="relative mx-auto max-h-44 w-full cursor-grab overflow-hidden rounded-xl border-2 border-dashed border-terra-400/70 bg-white shadow-inner select-none active:cursor-grabbing"
      >
        <img
          src={item.src}
          alt="Hizalama önizlemesi"
          draggable={false}
          className="pointer-events-none h-full w-full object-cover transition-none"
          style={{
            objectPosition: `${Math.round(cropX * 100)}% ${Math.round(cropY * 100)}%`,
            transform: `scale(${cropScale})`,
            transformOrigin: `${Math.round(cropX * 100)}% ${Math.round(cropY * 100)}%`,
          }}
        />
        <span className="pointer-events-none absolute inset-x-2 bottom-1.5 rounded-full bg-ink-900/65 px-2.5 py-1 text-center text-[10px] font-medium text-white backdrop-blur-sm">
          ✥ Fotoğrafı sürükleyerek çerçeve içinde konumlandırabilirsiniz
        </span>
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <ZoomIn className="h-3.5 w-3.5 shrink-0 text-ink-500" />
        <span className="text-[11px] text-ink-500">Yakınlaştır</span>
        <input
          type="range"
          min={1}
          max={2.5}
          step={0.05}
          value={cropScale}
          onChange={(e) => onUpdateItem(item.id, { cropScale: Number(e.target.value) })}
          className="flex-1 accent-terra-500"
        />
        <span className="w-10 text-right text-[11px] tabular-nums font-medium text-ink-700">
          %{Math.round(cropScale * 100)}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Dilek Listesi Sekmesi                                              */
/* ------------------------------------------------------------------ */

function WishListTab({ wishes, onAdd, onRemove, onToggle, onOpenLuckyWish, readOnly }) {
  const [text, setText] = useState('')
  const [adding, setAdding] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const submit = async (value = text) => {
    const v = value.trim()
    if (!v || adding) return
    setAdding(true)
    try {
      const ok = await onAdd(v)
      if (ok && value === text) setText('')
    } finally {
      setAdding(false)
    }
  }

  const remove = async (id) => {
    setBusyId(id)
    try {
      await onRemove(id)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-3 pb-6">
      {!readOnly && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            className="flex gap-2"
          >
            <input
              className="input flex-1"
              placeholder="2027 için bir dilek yaz…"
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
              enterKeyHint="done"
            />
            <button
              type="submit"
              disabled={!text.trim() || adding}
              className="btn-accent h-10 w-10 shrink-0 rounded-2xl px-0"
              aria-label="Dilek ekle"
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-5 w-5" />}
            </button>
          </form>

          {onOpenLuckyWish && (
            <button
              type="button"
              onClick={onOpenLuckyWish}
              className="group flex w-full items-center justify-between gap-2 rounded-2xl border border-white/95 bg-gradient-to-r from-[#fde4f1] via-[#efe5ff] to-[#e2f1ff] px-3.5 py-2.5 text-left shadow-softer transition hover:scale-[1.015] hover:shadow-soft active:scale-[0.98]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/95 bg-white/90 shadow-softer transition group-hover:rotate-12">
                  <PinkHeartDiceIcon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink-900">Şansıma Dilek</p>
                  <p className="truncate text-[11px] text-ink-600">Şans kedisi 2027 dileği çeksin ♥</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-plum-800 ring-1 ring-gold-300">
                Zar At ✦
              </span>
            </button>
          )}
        </>
      )}

      <div className="space-y-2">
        {wishes.length === 0 && (
          <div className="rounded-3xl border border-dashed border-cream-300 bg-white/60 p-5 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-gold-500" />
            <p className="mt-2 font-serif text-lg font-semibold">Henüz dilek eklenmedi</p>
            {!readOnly && (
              <>
                <p className="mt-1 text-xs text-ink-500">İlham için birine dokunup hemen ekleyebilirsin:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {IDEAS.map((idea) => (
                    <button
                      type="button"
                      key={idea}
                      onClick={() => submit(idea)}
                      className="rounded-full border border-cream-300 bg-white px-2.5 py-1 text-xs text-ink-700 transition hover:border-gold-400 hover:bg-gold-100/40"
                    >
                      + {idea}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {wishes.map((w, i) => (
          <div
            key={w.id}
            className="group flex items-start gap-2.5 rounded-2xl border border-cream-200 bg-white/90 px-3 py-2.5 shadow-[0_2px_8px_-4px_rgba(40,30,28,0.08)] transition hover:border-cream-300"
          >
            {onToggle ? (
              <button
                type="button"
                onClick={() => onToggle(w.id, !w.is_completed)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  w.is_completed
                    ? 'border-sage-500 bg-sage-500 text-white'
                    : 'border-cream-400 bg-white hover:border-sage-400'
                }`}
                aria-label="Tamamlandı işaretle"
              >
                {w.is_completed && <Check className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="mt-0.5 font-hand text-lg leading-none text-terra-500">{i + 1}.</span>
            )}
            <p
              className={`flex-1 break-words text-sm leading-relaxed ${
                w.is_completed ? 'text-ink-300 line-through' : 'text-ink-900'
              }`}
            >
              {w.content}
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => remove(w.id)}
                disabled={busyId === w.id}
                className="shrink-0 rounded-full p-1.5 text-ink-300 transition hover:bg-red-50 hover:text-red-500"
                aria-label="Dileği sil"
              >
                {busyId === w.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Seçili Öğe Özellikleri (Inspector) Sekmesi                         */
/* ------------------------------------------------------------------ */

function PropertiesTab({
  selected,
  orientation,
  onChangeOrientation,
  onUpdateItem,
  onScaleItem,
  onRotateItem,
  onMoveLayer,
  onDuplicate,
  onDelete,
  onReplacePhoto,
  onOpenTool,
  itemCount,
}) {
  if (!selected) {
    return (
      <div className="space-y-4 pb-6">
        <div className="rounded-3xl border border-cream-200 bg-white/80 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Tuval Yönü</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {[
              { id: 'portrait', label: 'Dikey (3:4)', icon: RectangleVertical },
              { id: 'landscape', label: 'Yatay (4:3)', icon: RectangleHorizontal },
            ].map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => onChangeOrientation(id)}
                className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                  orientation === id
                    ? 'border-terra-500 bg-terra-500/10 text-terra-600'
                    : 'border-cream-300 bg-white text-ink-700 hover:border-gold-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-500">
            Tuvalde şu an <strong className="text-ink-900">{itemCount}</strong> öğe var. Sınırsız fotoğraf, not ve çıkartma ekleyebilirsin.
          </p>
        </div>

        <div className="rounded-3xl border border-dashed border-cream-300 bg-white/55 p-5 text-center">
          <SlidersHorizontal className="mx-auto h-6 w-6 text-gold-500" />
          <p className="mt-2 font-serif text-lg font-semibold">Öğe seçilmedi</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">
            Fotoğraf hizalama, boyut, açı, çerçeve veya katman ayarları için tuvaldeki bir öğeye dokun.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onOpenTool('photo')}
              className="flex flex-col items-center gap-1 rounded-2xl border border-cream-300 bg-white py-2.5 text-xs font-medium text-ink-700 transition hover:border-terra-400"
            >
              <ImagePlus className="h-4 w-4 text-terra-500" /> Fotoğraf
            </button>
            <button
              type="button"
              onClick={() => onOpenTool('text')}
              className="flex flex-col items-center gap-1 rounded-2xl border border-cream-300 bg-white py-2.5 text-xs font-medium text-ink-700 transition hover:border-terra-400"
            >
              <Type className="h-4 w-4 text-terra-500" /> Yazı
            </button>
            <button
              type="button"
              onClick={() => onOpenTool('sticker')}
              className="flex flex-col items-center gap-1 rounded-2xl border border-cream-300 bg-white py-2.5 text-xs font-medium text-ink-700 transition hover:border-terra-400"
            >
              <Sticker className="h-4 w-4 text-terra-500" /> Çıkartma
            </button>
          </div>
        </div>
      </div>
    )
  }

  const typeLabel =
    selected.type === 'image'
      ? selected.fromSlot
        ? 'Şablon Fotoğrafı'
        : 'Fotoğraf'
      : selected.type === 'text'
        ? 'Yazı / Not'
        : selected.type === 'sticker'
          ? 'Çıkartma'
          : 'Fotoğraf Çerçevesi'

  const rot = Math.round(selected.rotation || 0)
  const normalizedRot = (((rot + 180) % 360) + 360) % 360 - 180
  const isFixedSlotFrame = Boolean(selected.fromSlot || selected.type === 'slot')

  return (
    <div className="space-y-4 pb-6">
      {/* Görsel / Çerçeve Hizalama ve Sabit Çerçeve Notu EN ÜSTTE (hemen erişilebilir!) */}
      {(selected.type === 'image' || selected.type === 'slot') && (
        <div className="space-y-3 rounded-3xl border border-cream-200 bg-white/90 p-3.5">
          <div className="rounded-2xl border border-gold-300/80 bg-gold-100/40 px-3 py-2 text-xs leading-relaxed text-ink-700">
            <strong className="text-plum-800">📌 Not:</strong> Çerçeve boyutu sabittir ve büyümez. Fotoğrafınız bu sabit
            alana sığacak şekilde yerleşir.
          </div>

          {selected.type === 'image' && (
            <InteractivePhotoCropper item={selected} onUpdateItem={onUpdateItem} />
          )}

          <button type="button" onClick={onReplacePhoto} className="btn-ghost w-full py-2 text-xs">
            {selected.type === 'slot' ? (
              <>
                <ImagePlus className="h-4 w-4 text-terra-500" /> Çerçeveye Fotoğraf Seç
              </>
            ) : (
              <>
                <Replace className="h-4 w-4 text-terra-500" /> Fotoğrafı Değiştir
              </>
            )}
          </button>

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink-700">Çerçeve Stili</p>
            <div className="grid grid-cols-2 gap-1.5">
              {FRAME_STYLES.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => onUpdateItem(selected.id, { frame: f.id })}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                    (selected.frame || 'polaroid') === f.id
                      ? 'border-terra-500 bg-terra-500/10 text-terra-600'
                      : 'border-cream-200 bg-cream-50 text-ink-700 hover:border-gold-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {selected.type === 'image' && (selected.frame || 'polaroid') === 'polaroid' && (
            <div>
              <p className="mb-1 text-xs font-medium text-ink-700">Polaroid El Yazısı Notu</p>
              <input
                type="text"
                maxLength={40}
                placeholder="Ör. Barselona ’27 ♡"
                value={selected.caption || ''}
                onChange={(e) => onUpdateItem(selected.id, { caption: e.target.value })}
                className="input py-2 text-xs"
              />
            </div>
          )}
        </div>
      )}

      {/* Yazı Özel Kontrolleri */}
      {selected.type === 'text' && (
        <div className="space-y-3 rounded-3xl border border-cream-200 bg-white/90 p-3.5">
          <div>
            <p className="mb-1 text-xs font-medium text-ink-700">Metin</p>
            <textarea
              className="input min-h-[72px] resize-none text-xs"
              maxLength={300}
              value={selected.text}
              onChange={(e) => onUpdateItem(selected.id, { text: e.target.value })}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink-700">Yazı Tipi</p>
            <div className="grid grid-cols-2 gap-1.5">
              {FONTS.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => onUpdateItem(selected.id, { fontFamily: f.id })}
                  className={`truncate rounded-xl border px-2 py-1.5 text-sm transition ${
                    selected.fontFamily === f.id
                      ? 'border-terra-500 bg-terra-500/10'
                      : 'border-cream-200 bg-cream-50 hover:border-gold-400'
                  }`}
                  style={{ fontFamily: f.id }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink-700">Renk</p>
            <div className="flex flex-wrap items-center gap-2">
              {TEXT_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => onUpdateItem(selected.id, { fill: c })}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    selected.fill === c ? 'scale-110 border-terra-500' : 'border-white shadow-softer'
                  }`}
                  style={{ background: c }}
                  aria-label={`Renk ${c}`}
                />
              ))}
              <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border-2 border-white bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] shadow-softer">
                <input
                  type="color"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  value={selected.fill || '#2a2438'}
                  onChange={(e) => onUpdateItem(selected.id, { fill: e.target.value })}
                  aria-label="Özel renk"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {[
                ['left', AlignLeft],
                ['center', AlignCenter],
                ['right', AlignRight],
              ].map(([a, Icon]) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => onUpdateItem(selected.id, { align: a })}
                  className={`icon-btn h-8 w-8 border ${
                    (selected.align || 'center') === a
                      ? 'border-terra-500 bg-terra-500/10'
                      : 'border-cream-200 bg-cream-50'
                  }`}
                  aria-label={`Hizala ${a}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cream-200 bg-cream-50 px-2.5 py-1.5 text-xs font-medium text-ink-700">
              <input
                type="checkbox"
                checked={Boolean(selected.cardBg)}
                onChange={(e) =>
                  onUpdateItem(
                    selected.id,
                    e.target.checked
                      ? {
                          cardBg: '#fff7fb',
                          cardBorder: '#f3bfd9',
                          cardBadge: selected.cardBadge || '♥ 2027 Dileğim ✦',
                        }
                      : { cardBg: null },
                  )
                }
                className="h-3.5 w-3.5 accent-terra-500"
              />
              <span>Not Kartı</span>
            </label>
          </div>
        </div>
      )}

      {/* Boyut & Döndürme (Şablon çerçevelerinde boyut sabit tutulur) */}
      <div className="space-y-3.5 rounded-3xl border border-cream-200 bg-white/90 p-3.5">
        {!isFixedSlotFrame && (
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-700">Boyut</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onScaleItem(0.9)}
                  className="rounded-lg border border-cream-300 bg-cream-50 px-2 py-0.5 text-xs font-semibold hover:bg-cream-200"
                >
                  −10%
                </button>
                <button
                  type="button"
                  onClick={() => onScaleItem(1.1)}
                  className="rounded-lg border border-cream-300 bg-cream-50 px-2 py-0.5 text-xs font-semibold hover:bg-cream-200"
                >
                  +10%
                </button>
              </div>
            </div>
            {selected.type === 'text' ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="range"
                  min={14}
                  max={180}
                  value={selected.fontSize || 48}
                  onChange={(e) => onUpdateItem(selected.id, { fontSize: Number(e.target.value) })}
                  className="flex-1 accent-terra-500"
                />
                <span className="w-10 text-right text-xs tabular-nums text-ink-500">{selected.fontSize}px</span>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="range"
                  min={40}
                  max={900}
                  value={Math.round(selected.width || 200)}
                  onChange={(e) => {
                    const nextW = Number(e.target.value)
                    const ratio = (selected.height || 200) / Math.max(1, selected.width || 200)
                    onUpdateItem(selected.id, { width: nextW, height: Math.max(28, Math.round(nextW * ratio)) })
                  }}
                  className="flex-1 accent-terra-500"
                />
                <span className="w-12 text-right text-xs tabular-nums text-ink-500">{Math.round(selected.width)}px</span>
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink-700">Döndürme</span>
            <span className="tabular-nums text-ink-500">{normalizedRot}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={normalizedRot}
            onChange={(e) => onUpdateItem(selected.id, { rotation: Number(e.target.value) })}
            className="mt-1.5 w-full accent-terra-500"
          />
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onRotateItem(-15)}
              className="flex items-center justify-center gap-1 rounded-xl border border-cream-200 bg-cream-50 py-1.5 text-xs text-ink-700 hover:border-gold-400"
            >
              <RotateCcw className="h-3.5 w-3.5" /> -15°
            </button>
            <button
              type="button"
              onClick={() => onUpdateItem(selected.id, { rotation: 0 })}
              className="rounded-xl border border-cream-200 bg-cream-50 py-1.5 text-xs font-medium text-ink-700 hover:border-gold-400"
            >
              0° Sıfırla
            </button>
            <button
              type="button"
              onClick={() => onRotateItem(15)}
              className="flex items-center justify-center gap-1 rounded-xl border border-cream-200 bg-cream-50 py-1.5 text-xs text-ink-700 hover:border-gold-400"
            >
              <RotateCw className="h-3.5 w-3.5" /> +15°
            </button>
          </div>
        </div>

        {selected.type !== 'slot' && (
          <label className="flex cursor-pointer items-center justify-between border-t border-cream-200 pt-3 text-xs">
            <span className="font-medium text-ink-700">Yumuşak Gölge</span>
            <input
              type="checkbox"
              checked={selected.type === 'image' ? selected.shadow !== false : Boolean(selected.shadow)}
              onChange={(e) => onUpdateItem(selected.id, { shadow: e.target.checked })}
              className="h-4 w-4 accent-terra-500"
            />
          </label>
        )}
      </div>

      {/* Katman Sırası & Sil/Çoğalt */}
      <div className="rounded-3xl border border-cream-200 bg-white/90 p-3.5">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-plum-800">
            {typeLabel}
          </span>
          <div className="flex items-center gap-1">
            {!isFixedSlotFrame && (
              <button
                type="button"
                onClick={onDuplicate}
                className="icon-btn h-8 w-8"
                title="Çoğalt"
                aria-label="Çoğalt"
              >
                <Copy className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onDelete}
              className="icon-btn h-8 w-8 text-red-600 hover:bg-red-50"
              title="Sil"
              aria-label="Sil"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-3 text-[11px] font-medium text-ink-500">Katman Sırası</p>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => onMoveLayer('front')}
            className="flex flex-col items-center gap-0.5 rounded-xl border border-cream-200 bg-cream-50 py-2 text-[10px] font-medium text-ink-700 hover:border-gold-400"
          >
            <ArrowUpToLine className="h-3.5 w-3.5" /> En Öne
          </button>
          <button
            type="button"
            onClick={() => onMoveLayer('up')}
            className="flex flex-col items-center gap-0.5 rounded-xl border border-cream-200 bg-cream-50 py-2 text-[10px] font-medium text-ink-700 hover:border-gold-400"
          >
            <ChevronUp className="h-3.5 w-3.5" /> Bir Öne
          </button>
          <button
            type="button"
            onClick={() => onMoveLayer('down')}
            className="flex flex-col items-center gap-0.5 rounded-xl border border-cream-200 bg-cream-50 py-2 text-[10px] font-medium text-ink-700 hover:border-gold-400"
          >
            <ChevronDown className="h-3.5 w-3.5" /> Bir Arkaya
          </button>
          <button
            type="button"
            onClick={() => onMoveLayer('back')}
            className="flex flex-col items-center gap-0.5 rounded-xl border border-cream-200 bg-cream-50 py-2 text-[10px] font-medium text-ink-700 hover:border-gold-400"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" /> En Arkaya
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Katmanlar (Layers) Sekmesi                                         */
/* ------------------------------------------------------------------ */

function LayersTab({ items, selectedId, onSelect, onMoveItemById, onDeleteById }) {
  const reversed = [...items].reverse()

  return (
    <div className="space-y-1.5 pb-6">
      {reversed.length === 0 ? (
        <p className="py-8 text-center text-xs text-ink-500">Tuvalde henüz öğe yok.</p>
      ) : (
        reversed.map((it) => {
          const active = it.id === selectedId
          const title =
            it.type === 'text'
              ? it.text || 'Boş yazı'
              : it.type === 'image'
                ? it.caption || 'Fotoğraf'
                : it.type === 'sticker'
                  ? `Çıkartma (${it.stickerId || 'özel'})`
                  : 'Boş Çerçeve'

          return (
            <div
              key={it.id}
              onClick={() => onSelect(it.id)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-xs transition ${
                active
                  ? 'border-terra-500 bg-terra-500/10 font-semibold text-ink-900'
                  : 'border-cream-200 bg-white/85 text-ink-700 hover:border-gold-400'
              }`}
            >
              {it.type === 'image' || it.type === 'sticker' ? (
                <img src={it.src} alt="" className="h-8 w-8 shrink-0 rounded-lg bg-cream-100 object-cover" />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream-100 text-terra-500">
                  {it.type === 'text' ? <Type className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}
                </span>
              )}
              <span className="flex-1 truncate">{title}</span>
              <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onMoveItemById(it.id, 'up')}
                  className="rounded-lg p-1 text-ink-500 hover:bg-cream-200"
                  title="Bir öne al"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveItemById(it.id, 'down')}
                  className="rounded-lg p-1 text-ink-500 hover:bg-cream-200"
                  title="Bir arkaya al"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteById(it.id)}
                  className="rounded-lg p-1 text-ink-300 hover:bg-red-50 hover:text-red-500"
                  title="Sil"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Ana Sağ Panel Bileşeni (Masaüstü Sidebar + Mobil Kaydırılabilir Sheet) */
/* ------------------------------------------------------------------ */

export default function WishDrawer({
  open,
  onOpen,
  onClose,
  activeTab = 'wishes',
  onTabChange,
  wishes,
  onAdd,
  onRemove,
  onToggle,
  readOnly = false,
  items = [],
  selected = null,
  selectedId = null,
  onSelect,
  orientation = 'portrait',
  onChangeOrientation,
  onUpdateItem,
  onScaleItem,
  onRotateItem,
  onMoveLayer,
  onMoveItemById,
  onDuplicate,
  onDelete,
  onDeleteById,
  onReplacePhoto,
  onOpenTool,
  onOpenLuckyWish,
}) {
  const tab = readOnly ? 'wishes' : activeTab

  const tabs = readOnly
    ? [{ id: 'wishes', label: `Dilekler (${wishes.length})`, icon: ListChecks }]
    : [
        { id: 'props', label: 'Özellikler', icon: SlidersHorizontal },
        { id: 'layers', label: `Katman (${items.length})`, icon: Layers },
        { id: 'wishes', label: `Dilek (${wishes.length})`, icon: ListChecks },
      ]

  const headerAndTabs = (
    <div className="shrink-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold leading-tight text-ink-900">
            {tab === 'props' ? 'Öğe & Tuval' : tab === 'layers' ? 'Katmanlar' : '2027 Dileklerim'}
          </h2>
          <p className="text-[11px] text-ink-500">
            {tab === 'wishes'
              ? readOnly
                ? 'Bir yıl önce dilediklerin · gerçekleşenleri işaretle'
                : `${wishes.length} dilek · kilitlenince mühürlenecek`
              : tab === 'layers'
                ? 'Seçmek ve sıralamak için katmanlara dokun'
                : selected
                  ? 'Seçili öğeyi hizala ve özelleştir'
                  : 'Tuval yönü ve hızlı araçlar'}
          </p>
        </div>
        <button type="button" onClick={onClose} className="icon-btn -mr-1.5 shrink-0" aria-label="Paneli kapat">
          <X className="h-4 w-4" />
        </button>
      </div>

      {!readOnly && (
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-cream-200/80 p-1 text-xs font-medium">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => onTabChange?.(id)}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 transition ${
                tab === id ? 'bg-white text-ink-900 shadow-softer' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )

  const scrollableBody = (
    <div
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5"
      style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
    >
      {tab === 'wishes' && (
        <WishListTab
          wishes={wishes}
          onAdd={onAdd}
          onRemove={onRemove}
          onToggle={onToggle}
          onOpenLuckyWish={onOpenLuckyWish}
          readOnly={readOnly}
        />
      )}

      {tab === 'props' && !readOnly && (
        <PropertiesTab
          selected={selected}
          orientation={orientation}
          onChangeOrientation={onChangeOrientation}
          onUpdateItem={onUpdateItem}
          onScaleItem={onScaleItem}
          onRotateItem={onRotateItem}
          onMoveLayer={onMoveLayer}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onReplacePhoto={onReplacePhoto}
          onOpenTool={onOpenTool}
          itemCount={items.length}
        />
      )}

      {tab === 'layers' && !readOnly && (
        <LayersTab
          items={items}
          selectedId={selectedId}
          onSelect={onSelect}
          onMoveItemById={onMoveItemById}
          onDeleteById={onDeleteById}
        />
      )}
    </div>
  )

  return (
    <>
      {/* Masaüstü: kapalıyken sağ kenarda ince hızlı açma şeridi */}
      {!open && (
        <aside className="hidden shrink-0 flex-col items-center gap-2 border-l border-cream-200 bg-cream-50/90 px-1.5 py-4 lg:flex">
          <button
            type="button"
            onClick={() => {
              onTabChange?.('props')
              onOpen?.()
            }}
            className="icon-btn"
            title="Özellikler panelini aç"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                onTabChange?.('layers')
                onOpen?.()
              }}
              className="icon-btn"
              title="Katmanlar"
            >
              <Layers className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onTabChange?.('wishes')
              onOpen?.()
            }}
            className="icon-btn relative"
            title="2027 Dilek Listesi"
          >
            <ListChecks className="h-4 w-4" />
            {wishes.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terra-500 px-1 text-[10px] font-bold text-white">
                {wishes.length}
              </span>
            )}
          </button>
        </aside>
      )}

      {/* Masaüstü: açık sağ kenar çubuğu */}
      {open && (
        <aside className="z-20 hidden h-full min-h-0 w-[340px] shrink-0 flex-col border-l border-cream-200 bg-cream-50/95 p-4 backdrop-blur-md lg:flex">
          {headerAndTabs}
          {scrollableBody}
        </aside>
      )}

      {/* Mobil & Tablet: Kesin yükseklikli (h-[70dvh]), iOS Safari'de %100 pürüzsüz kaydırılabilir Bottom Sheet */}
      <div className={`fixed inset-0 z-30 lg:hidden ${open ? '' : 'pointer-events-none'}`}>
        <div
          className={`absolute inset-0 bg-ink-900/30 backdrop-blur-[2px] transition-opacity duration-200 ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
        />
        <div
          className={`absolute inset-x-0 flex h-[70dvh] max-h-[600px] flex-col rounded-t-3xl border-t border-white/90 bg-cream-50/98 px-4 pb-2 pt-2.5 shadow-[0_-18px_48px_-12px_rgba(116,96,178,0.3)] backdrop-blur-2xl transition-transform duration-300 landscape:h-[80dvh] ${
            readOnly
              ? 'bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]'
              : 'bottom-[calc(3.9rem+env(safe-area-inset-bottom))]'
          } ${open ? 'translate-y-0' : 'translate-y-[115%]'}`}
        >
          <div className="mx-auto mb-2 h-1.5 w-11 shrink-0 rounded-full bg-cream-300/90" />
          {headerAndTabs}
          {scrollableBody}
        </div>
      </div>
    </>
  )
}
