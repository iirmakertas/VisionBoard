import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { Stage, Layer, Rect, Group, Image as KImage, Text, Line, Transformer, Circle } from 'react-konva'
import useImage from '../../hooks/useImage'
import { BOARD_WIDTH, BOARD_HEIGHT } from '../../lib/constants'
import { getBackgroundPattern, hasNotebookMargin } from '../../lib/backgrounds'

const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

/* ---------- ortak yardımcılar ---------- */

function coverCrop(img, w, h) {
  if (!img) return undefined
  const s = Math.max(w / img.width, h / img.height)
  const cw = w / s
  const ch = h / s
  return { x: (img.width - cw) / 2, y: (img.height - ch) / 2, width: cw, height: ch }
}

function useCommonHandlers(item, { readOnly, onSelect, onChange }) {
  return {
    id: item.id,
    name: 'item',
    x: item.x,
    y: item.y,
    rotation: item.rotation || 0,
    draggable: !readOnly,
    onMouseDown: () => !readOnly && onSelect(item.id),
    onTouchStart: () => !readOnly && onSelect(item.id),
    onDragEnd: (e) => onChange(item.id, { x: e.target.x(), y: e.target.y() }),
    onMouseEnter: (e) => {
      if (!readOnly) e.target.getStage().container().style.cursor = 'move'
    },
    onMouseLeave: (e) => {
      e.target.getStage().container().style.cursor = 'default'
    },
  }
}

/** Boyutlandırmayı ölçek yerine gerçek genişlik/yüksekliğe çevirir (net görüntü için). */
function bakeTransform(node, item, onChange, { text = false } = {}) {
  const sx = node.scaleX()
  const sy = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  const width = Math.max(30, item.width * sx)
  const patch = { x: node.x(), y: node.y(), rotation: node.rotation(), width }
  if (text) patch.fontSize = Math.max(10, Math.round(item.fontSize * sy))
  else patch.height = Math.max(30, item.height * sy)
  onChange(item.id, patch)
}

/* ---------- öğeler ---------- */

function ImageItem({ item, ...ctx }) {
  const [img, status] = useImage(item.src)
  const common = useCommonHandlers(item, ctx)
  const { width: w, height: h, frame } = item

  const pad = frame === 'polaroid' ? 16 : frame === 'plain' ? 8 : 0
  const bottom = frame === 'polaroid' ? 64 : pad
  const iw = Math.max(1, w - pad * 2)
  const ih = Math.max(1, h - pad - bottom)

  return (
    <Group
      {...common}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      onTransform={(e) => bakeTransform(e.target, item, ctx.onChange)}
    >
      {frame !== 'none' && (
        <Rect
          width={w}
          height={h}
          fill="#fffdf9"
          cornerRadius={frame === 'plain' ? 6 : 2}
          shadowColor="#3b2a1f"
          shadowBlur={18}
          shadowOpacity={0.28}
          shadowOffsetY={8}
        />
      )}
      {img ? (
        <KImage
          image={img}
          x={pad}
          y={pad}
          width={iw}
          height={ih}
          crop={coverCrop(img, iw, ih)}
          cornerRadius={frame === 'plain' ? 4 : 0}
          shadowColor={frame === 'none' ? '#3b2a1f' : undefined}
          shadowBlur={frame === 'none' ? 16 : 0}
          shadowOpacity={0.25}
        />
      ) : (
        <>
          <Rect x={pad} y={pad} width={iw} height={ih} fill="#efe4d3" />
          <Text
            x={pad}
            y={pad + ih / 2 - 12}
            width={iw}
            align="center"
            text={status === 'failed' ? 'Görsel yüklenemedi' : 'Yükleniyor…'}
            fontSize={22}
            fontFamily="Inter"
            fill="#857466"
          />
        </>
      )}
    </Group>
  )
}

function StickerItem({ item, ...ctx }) {
  const [img] = useImage(item.src)
  const common = useCommonHandlers(item, ctx)
  return (
    <KImage
      {...common}
      image={img}
      width={item.width}
      height={item.height}
      offsetX={item.width / 2}
      offsetY={item.height / 2}
      onTransform={(e) => bakeTransform(e.target, item, ctx.onChange)}
    />
  )
}

function TextItem({ item, ...ctx }) {
  const ref = useRef(null)
  const common = useCommonHandlers(item, ctx)

  // Yüksekliği metne göre otomatik; döndürme merkezde kalsın diye offsetY'yi ölçerek ayarla
  useLayoutEffect(() => {
    const n = ref.current
    if (n) {
      n.offsetY(n.height() / 2)
      n.getLayer()?.batchDraw()
    }
  })

  return (
    <Text
      ref={ref}
      {...common}
      text={item.text}
      width={item.width}
      offsetX={item.width / 2}
      fontFamily={item.fontFamily}
      fontSize={item.fontSize}
      fill={item.fill}
      align={item.align || 'center'}
      lineHeight={1.15}
      padding={6}
      onTransform={(e) => bakeTransform(e.target, item, ctx.onChange, { text: true })}
      onDblClick={() => ctx.onEditText?.(item.id)}
      onDblTap={() => ctx.onEditText?.(item.id)}
    />
  )
}

function SlotItem({ item, onSlotClick, ...ctx }) {
  const common = useCommonHandlers(item, ctx)
  const { width: w, height: h, frame } = item
  const polaroid = frame === 'polaroid'
  const pad = polaroid ? 16 : 0
  const bottom = polaroid ? 64 : 0
  const iw = w - pad * 2
  const ih = h - pad - bottom
  const open = () => !ctx.readOnly && onSlotClick(item)
  return (
    <Group
      {...common}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      onClick={open}
      onTap={open}
      onTransform={(e) => bakeTransform(e.target, item, ctx.onChange)}
    >
      {polaroid ? (
        <Rect width={w} height={h} fill="#fffdf9" shadowColor="#3b2a1f" shadowBlur={18} shadowOpacity={0.28} shadowOffsetY={8} cornerRadius={2} />
      ) : (
        <Rect width={w} height={h} fill="rgba(255,255,255,0.55)" cornerRadius={8} />
      )}
      <Rect
        x={pad + (polaroid ? 0 : 6)}
        y={pad + (polaroid ? 0 : 6)}
        width={iw - (polaroid ? 0 : 12)}
        height={ih - (polaroid ? 0 : 12)}
        fill={polaroid ? '#f3e9da' : undefined}
        stroke="#c9a37f"
        strokeWidth={2.5}
        dash={[10, 8]}
        cornerRadius={polaroid ? 0 : 6}
      />
      <Circle x={w / 2} y={pad + ih / 2 - 14} radius={30} fill="#c9764f" opacity={0.92} />
      <Line points={[w / 2 - 12, pad + ih / 2 - 14, w / 2 + 12, pad + ih / 2 - 14]} stroke="#fff" strokeWidth={4} lineCap="round" />
      <Line points={[w / 2, pad + ih / 2 - 26, w / 2, pad + ih / 2 - 2]} stroke="#fff" strokeWidth={4} lineCap="round" />
      <Text x={0} y={pad + ih / 2 + 28} width={w} align="center" text="Fotoğraf ekle" fontSize={22} fontFamily="Inter" fill="#857466" />
    </Group>
  )
}

/* ---------- Tuval ---------- */

const CanvasStage = forwardRef(function CanvasStage(
  { items, background, selectedId, onSelect, onChange, onSlotClick, onEditText, readOnly = false },
  ref,
) {
  const wrapRef = useRef(null)
  const stageRef = useRef(null)
  const trRef = useRef(null)
  const [scale, setScale] = useState(0.5)

  // Kapsayıcıya sığacak şekilde ölçekle
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const fit = () => {
      const { width, height } = el.getBoundingClientRect()
      const s = Math.min(width / BOARD_WIDTH, height / BOARD_HEIGHT)
      if (s > 0) setScale(s)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Transformer'ı seçili öğeye bağla
  const selected = items.find((i) => i.id === selectedId)
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selectedId ? stage.findOne('#' + CSS.escape(selectedId)) : null
    tr.nodes(node && !readOnly ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedId, items, readOnly])

  useImperativeHandle(ref, () => ({
    /** Transformer gizlenmiş halde tuvalin görüntüsünü verir. ratio=1 → 900x1200 */
    exportDataURL(ratio = 1, mime = 'image/png') {
      const stage = stageRef.current
      const tr = trRef.current
      const prev = tr?.nodes() || []
      tr?.nodes([])
      const url = stage.toDataURL({ pixelRatio: ratio / scale, mimeType: mime, quality: 0.92 })
      tr?.nodes(prev)
      return url
    },
  }))

  const deselectIfEmpty = (e) => {
    const t = e.target
    if (t === t.getStage() || t.name() === 'background') onSelect(null)
  }

  const pattern = getBackgroundPattern(background)
  const ctx = { readOnly, onSelect, onChange, onEditText }

  const isText = selected?.type === 'text'
  const isImageLike = selected?.type === 'image' || selected?.type === 'slot'

  return (
    <div ref={wrapRef} className="flex h-full w-full items-center justify-center" style={{ touchAction: 'none' }}>
      <div
        className="overflow-hidden rounded-2xl shadow-[0_20px_50px_-20px_rgba(59,42,31,0.45)] ring-1 ring-black/5"
        style={{ width: BOARD_WIDTH * scale, height: BOARD_HEIGHT * scale }}
      >
        <Stage
          ref={stageRef}
          width={BOARD_WIDTH * scale}
          height={BOARD_HEIGHT * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={deselectIfEmpty}
          onTouchStart={deselectIfEmpty}
        >
          <Layer>
            <Rect
              name="background"
              width={BOARD_WIDTH}
              height={BOARD_HEIGHT}
              fillPatternImage={pattern}
              fillPatternRepeat="repeat"
              fillPatternScale={background === 'cork' ? { x: 1.4, y: 1.4 } : { x: 1, y: 1 }}
            />
            {hasNotebookMargin(background) && (
              <Line name="background" points={[90, 0, 90, BOARD_HEIGHT]} stroke="#e8a3a3" strokeWidth={2} listening={false} />
            )}
            {background === 'cork' && (
              <Rect
                width={BOARD_WIDTH}
                height={BOARD_HEIGHT}
                stroke="#8a5f37"
                strokeWidth={22}
                listening={false}
                opacity={0.9}
              />
            )}
          </Layer>
          <Layer>
            {items.map((item) => {
              if (item.type === 'image') return <ImageItem key={item.id} item={item} {...ctx} />
              if (item.type === 'sticker') return <StickerItem key={item.id} item={item} {...ctx} />
              if (item.type === 'text') return <TextItem key={item.id} item={item} {...ctx} />
              if (item.type === 'slot')
                return readOnly ? null : <SlotItem key={item.id} item={item} onSlotClick={onSlotClick} {...ctx} />
              return null
            })}
            <Transformer
              ref={trRef}
              rotateEnabled
              keepRatio={!isImageLike}
              enabledAnchors={
                isImageLike
                  ? ['top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']
                  : ['top-left', 'top-right', 'bottom-left', 'bottom-right']
              }
              anchorSize={isCoarse ? 18 : 11}
              anchorCornerRadius={isCoarse ? 9 : 6}
              anchorStroke="#c9764f"
              anchorFill="#fffdf9"
              borderStroke="#c9764f"
              borderStrokeWidth={1.5}
              rotateAnchorOffset={isCoarse ? 34 : 26}
              rotationSnaps={[0, 90, 180, 270]}
              rotationSnapTolerance={4}
              padding={isText ? 2 : 0}
              boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 24 || Math.abs(newBox.height) < 24 ? oldBox : newBox)}
            />
          </Layer>
        </Stage>
      </div>
    </div>
  )
})

export default CanvasStage
