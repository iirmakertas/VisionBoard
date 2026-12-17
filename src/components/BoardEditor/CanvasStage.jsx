import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer, Rect, Group, Image as KImage, Text, Line, Transformer, Circle } from 'react-konva'
import useImage from '../../hooks/useImage'
import { getBoardSize } from '../../lib/constants'
import { getBackgroundPattern, hasNotebookMargin, renderAuraY2KCanvas, renderCustomBackgroundCanvas } from '../../lib/backgrounds'

const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0.5))

/* ---------- ortak yardımcılar ---------- */

export function coverCrop(img, w, h, cropX = 0.5, cropY = 0.5, cropScale = 1) {
  if (!img || !img.width || !img.height) return undefined
  const baseScale = Math.max(w / img.width, h / img.height)
  const zoom = Math.max(1, Number(cropScale) || 1)
  const cw = Math.max(1, w / (baseScale * zoom))
  const ch = Math.max(1, h / (baseScale * zoom))
  const maxX = Math.max(0, img.width - cw)
  const maxY = Math.max(0, img.height - ch)
  return {
    x: maxX * clamp01(cropX),
    y: maxY * clamp01(cropY),
    width: cw,
    height: ch,
  }
}

function useCommonHandlers(item, { readOnly, selectedId, onSelect, onChange, onEditText, registerNode, isCropEditing }) {
  const refCb = useCallback(
    (node) => {
      registerNode(item.id, node)
    },
    [item.id, registerNode],
  )

  return {
    ref: refCb,
    id: item.id,
    name: 'item',
    x: item.x,
    y: item.y,
    rotation: item.rotation || 0,
    draggable: !readOnly && !isCropEditing,
    onClick: () => {
      if (readOnly) return
      if (item.type === 'text' && selectedId === item.id) {
        onEditText?.(item.id)
      } else {
        onSelect(item.id)
      }
    },
    onTap: () => {
      if (readOnly) return
      if (item.type === 'text' && selectedId === item.id) {
        onEditText?.(item.id)
      } else {
        onSelect(item.id)
      }
    },
    onMouseDown: () => !readOnly && onSelect(item.id),
    onTouchStart: (e) => {
      if (e.evt?.touches?.length > 1) return
      if (!readOnly) onSelect(item.id)
    },
    onDragStart: (e) => {
      if (e.evt?.touches?.length > 1 || isCropEditing) {
        e.target.stopDrag()
        return
      }
      if (!readOnly) onSelect(item.id)
    },
    onDragMove: (e) => {
      if (e.evt?.touches?.length > 1 || isCropEditing) {
        e.target.stopDrag()
      }
    },
    onDragEnd: (e) => {
      if (!isCropEditing) {
        onChange(item.id, { x: Math.round(e.target.x()), y: Math.round(e.target.y()) })
      }
    },
    onMouseEnter: (e) => {
      if (!readOnly) e.target.getStage().container().style.cursor = isCropEditing ? 'grab' : 'move'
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
  const width = Math.max(28, Math.round(item.width * sx))
  const patch = {
    x: Math.round(node.x()),
    y: Math.round(node.y()),
    rotation: Math.round(node.rotation()),
    width,
  }
  if (text) patch.fontSize = Math.max(10, Math.round(item.fontSize * sy))
  else patch.height = Math.max(28, Math.round(item.height * sy))
  onChange(item.id, patch)
}

/* ---------- öğeler ---------- */

function ImageItem({ item, cropEditId, onToggleCropEdit, ...ctx }) {
  const [img, status] = useImage(item.src)
  const [tapeImg] = useImage('/stickers/washi-lilac.svg')
  const isCropEditing = !ctx.readOnly && cropEditId === item.id
  const common = useCommonHandlers(item, { ...ctx, isCropEditing })
  const panDragRef = useRef(null)

  const { width: w, height: h, frame = 'polaroid' } = item
  const hasShadow = item.shadow !== false

  const isPolaroid = frame === 'polaroid'
  const isPlain = frame === 'plain' || frame === 'taped'
  const pad = isPolaroid
    ? Math.max(8, Math.min(16, Math.round(w * 0.05)))
    : isPlain
      ? Math.max(5, Math.min(10, Math.round(w * 0.035)))
      : 0
  const bottom = isPolaroid ? Math.max(28, Math.min(62, Math.round(h * 0.17))) : pad
  const iw = Math.max(1, w - pad * 2)
  const ih = Math.max(1, h - pad - bottom)

  // Çerçeve içinde doğrudan parmakla/fareyle fotoğraf kaydırma (pan)
  const startCropPan = (e) => {
    if (!isCropEditing || !img) return
    if (e.evt?.touches?.length > 1) return
    e.cancelBubble = true
    const stage = e.target.getStage()
    const pos = stage?.getPointerPosition()
    if (!pos) return
    panDragRef.current = {
      startX: pos.x,
      startY: pos.y,
      cropX: clamp01(item.cropX ?? 0.5),
      cropY: clamp01(item.cropY ?? 0.5),
    }
  }

  const moveCropPan = (e) => {
    if (!isCropEditing || !panDragRef.current || !img) return
    if (e.evt?.touches?.length > 1) {
      panDragRef.current = null
      return
    }
    e.cancelBubble = true
    e.evt?.preventDefault?.()
    const stage = e.target.getStage()
    const pos = stage?.getPointerPosition()
    if (!pos) return

    const stageScale = stage.scaleX() || 1
    // Ekran piksel farkını tuval ve öğe döndürme açısına göre yerel eksene çevir
    const rawDx = (pos.x - panDragRef.current.startX) / stageScale
    const rawDy = (pos.y - panDragRef.current.startY) / stageScale
    const rad = (-(item.rotation || 0) * Math.PI) / 180
    const localDx = rawDx * Math.cos(rad) - rawDy * Math.sin(rad)
    const localDy = rawDx * Math.sin(rad) + rawDy * Math.cos(rad)

    const baseScale = Math.max(iw / img.width, ih / img.height)
    const zoom = Math.max(1, Number(item.cropScale) || 1)
    const cw = iw / (baseScale * zoom)
    const ch = ih / (baseScale * zoom)
    const maxX = Math.max(0, img.width - cw)
    const maxY = Math.max(0, img.height - ch)

    const patch = {}
    if (maxX > 0.5) {
      const deltaSrcX = -localDx / (baseScale * zoom)
      patch.cropX = Number(clamp01(panDragRef.current.cropX + deltaSrcX / maxX).toFixed(4))
    }
    if (maxY > 0.5) {
      const deltaSrcY = -localDy / (baseScale * zoom)
      patch.cropY = Number(clamp01(panDragRef.current.cropY + deltaSrcY / maxY).toFixed(4))
    }
    if (Object.keys(patch).length > 0) {
      ctx.onChange(item.id, patch)
    }
  }

  const endCropPan = () => {
    panDragRef.current = null
  }

  return (
    <Group
      {...common}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      onDblClick={() => !ctx.readOnly && onToggleCropEdit?.(item.id)}
      onDblTap={() => !ctx.readOnly && onToggleCropEdit?.(item.id)}
      onMouseDown={(e) => {
        common.onMouseDown?.(e)
        startCropPan(e)
      }}
      onMouseMove={moveCropPan}
      onMouseUp={endCropPan}
      onMouseLeave={(e) => {
        common.onMouseLeave?.(e)
        endCropPan()
      }}
      onTouchStart={(e) => {
        common.onTouchStart?.(e)
        startCropPan(e)
      }}
      onTouchMove={moveCropPan}
      onTouchEnd={endCropPan}
      onTransformEnd={(e) => bakeTransform(e.target, item, ctx.onChange)}
    >
      {frame !== 'none' && (
        <Rect
          width={w}
          height={h}
          fill="#fffdf9"
          cornerRadius={isPlain ? 6 : 3}
          shadowEnabled={hasShadow}
          shadowColor="#2e2018"
          shadowBlur={20}
          shadowOpacity={0.24}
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
          crop={coverCrop(img, iw, ih, item.cropX, item.cropY, item.cropScale)}
          cornerRadius={isPlain ? 4 : frame === 'none' ? 6 : 0}
          shadowEnabled={frame === 'none' && hasShadow}
          shadowColor="#2e2018"
          shadowBlur={18}
          shadowOpacity={0.24}
          shadowOffsetY={6}
        />
      ) : (
        <>
          <Rect x={pad} y={pad} width={iw} height={ih} fill="#efe4d3" />
          <Text
            x={pad}
            y={pad + ih / 2 - 10}
            width={iw}
            align="center"
            text={status === 'failed' ? 'Görsel yüklenemedi' : 'Yükleniyor…'}
            fontSize={Math.max(12, Math.min(20, Math.round(iw * 0.1)))}
            fontFamily="Plus Jakarta Sans"
            fill="#7c6963"
          />
        </>
      )}

      {/* Hizalama (Crop Pan) Modu Aktifken Parlak Kılavuz Çerçeve */}
      {isCropEditing && (
        <>
          <Rect
            x={pad}
            y={pad}
            width={iw}
            height={ih}
            stroke="#e374a4"
            strokeWidth={3}
            dash={[8, 6]}
            listening={false}
          />
          <Line
            points={[pad + iw / 3, pad, pad + iw / 3, pad + ih]}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth={1.2}
            listening={false}
          />
          <Line
            points={[pad + (iw * 2) / 3, pad, pad + (iw * 2) / 3, pad + ih]}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth={1.2}
            listening={false}
          />
          <Line
            points={[pad, pad + ih / 3, pad + iw, pad + ih / 3]}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth={1.2}
            listening={false}
          />
          <Line
            points={[pad, pad + (ih * 2) / 3, pad + iw, pad + (ih * 2) / 3]}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth={1.2}
            listening={false}
          />
        </>
      )}

      {isPolaroid && item.caption && (
        <Text
          x={pad}
          y={pad + ih + Math.max(4, (bottom - 26) / 2)}
          width={iw}
          align="center"
          text={item.caption}
          fontSize={Math.max(15, Math.min(26, Math.round(bottom * 0.45)))}
          fontFamily="Caveat"
          fill="#4c3b37"
          listening={false}
        />
      )}
      {frame === 'taped' && tapeImg && (
        <KImage
          image={tapeImg}
          x={w / 2}
          y={2}
          width={Math.min(140, w * 0.55)}
          height={Math.min(36, w * 0.15)}
          offsetX={Math.min(140, w * 0.55) / 2}
          offsetY={Math.min(36, w * 0.15) / 2}
          rotation={-3}
          listening={false}
        />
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
      shadowEnabled={Boolean(item.shadow)}
      shadowColor="#2e2018"
      shadowBlur={14}
      shadowOpacity={0.22}
      shadowOffsetY={4}
      onTransformEnd={(e) => bakeTransform(e.target, item, ctx.onChange)}
    />
  )
}

function TextItem({ item, ...ctx }) {
  const textNodeRef = useRef(null)
  const cardTextRef = useRef(null)
  const [cardHeight, setCardHeight] = useState(150)
  const { registerNode } = ctx
  const common = useCommonHandlers(item, ctx)

  const combinedRef = useCallback(
    (node) => {
      textNodeRef.current = node
      registerNode(item.id, node)
    },
    [item.id, registerNode],
  )

  useLayoutEffect(() => {
    if (item.cardBg) {
      const tn = cardTextRef.current
      if (tn) {
        const badgeSpace = Math.max(28, Math.round((item.fontSize || 34) * 0.9))
        const measured = Math.max(96, Math.round(badgeSpace + tn.height() + 24))
        if (Math.abs(measured - cardHeight) > 1) {
          setCardHeight(measured)
        }
      }
      const tr = textNodeRef.current?.getLayer()?.findOne('Transformer')
      if (tr) {
        tr.forceUpdate()
        tr.getLayer()?.batchDraw()
      }
      return
    }
    const n = textNodeRef.current
    if (n) {
      n.offsetY(n.height() / 2)
      n.getLayer()?.batchDraw()
    }
  })

  if (item.cardBg) {
    const w = Math.max(140, item.width || 380)
    const badgeFontSize = Math.max(11, Math.min(20, Math.round((item.fontSize || 34) * 0.36)))
    const topContentY = Math.max(30, Math.round(badgeFontSize * 2.25))
    const padX = Math.max(16, Math.round(w * 0.055))

    return (
      <Group
        {...common}
        ref={combinedRef}
        width={w}
        height={cardHeight}
        offsetX={w / 2}
        offsetY={cardHeight / 2}
        onTransformEnd={(e) => bakeTransform(e.target, item, ctx.onChange, { text: true })}
        onDblClick={() => ctx.onEditText?.(item.id)}
        onDblTap={() => ctx.onEditText?.(item.id)}
      >
        <Rect
          width={w}
          height={cardHeight}
          fill={item.cardBg}
          stroke={item.cardBorder || '#f3bfd9'}
          strokeWidth={2}
          cornerRadius={20}
          shadowEnabled={item.shadow !== false}
          shadowColor="rgba(146,125,204,0.3)"
          shadowBlur={20}
          shadowOffsetY={7}
        />
        <Rect
          x={7}
          y={7}
          width={Math.max(16, w - 14)}
          height={Math.max(16, cardHeight - 14)}
          stroke="rgba(227,116,164,0.32)"
          strokeWidth={1.1}
          dash={[5, 5]}
          cornerRadius={15}
          listening={false}
        />
        <Text
          x={padX}
          y={13}
          width={Math.max(24, w - padX * 2)}
          align="center"
          text={item.cardBadge || '♥ 2027 Şans Dileğim ✦'}
          fontFamily="Plus Jakarta Sans"
          fontStyle="bold"
          fontSize={badgeFontSize}
          fill="#cb598b"
          listening={false}
        />
        <Text
          ref={cardTextRef}
          x={padX}
          y={topContentY}
          width={Math.max(24, w - padX * 2)}
          text={item.text}
          fontFamily={item.fontFamily}
          fontSize={item.fontSize}
          fill={item.fill}
          align={item.align || 'center'}
          lineHeight={1.2}
          listening={false}
        />
      </Group>
    )
  }

  return (
    <Text
      {...common}
      ref={combinedRef}
      text={item.text}
      width={item.width}
      offsetX={item.width / 2}
      fontFamily={item.fontFamily}
      fontSize={item.fontSize}
      fill={item.fill}
      align={item.align || 'center'}
      lineHeight={1.15}
      padding={12}
      hitStrokeWidth={14}
      shadowEnabled={Boolean(item.shadow)}
      shadowColor="rgba(40,30,28,0.28)"
      shadowBlur={10}
      shadowOffsetY={3}
      onTransformEnd={(e) => bakeTransform(e.target, item, ctx.onChange, { text: true })}
      onDblClick={() => ctx.onEditText?.(item.id)}
      onDblTap={() => ctx.onEditText?.(item.id)}
    />
  )
}

function SlotItem({ item, onSlotClick, ...ctx }) {
  const common = useCommonHandlers(item, ctx)
  const { width: w, height: h, frame } = item
  const polaroid = frame === 'polaroid'
  const pad = polaroid ? Math.max(7, Math.min(14, Math.round(w * 0.055))) : 0
  const bottom = polaroid ? Math.max(22, Math.min(48, Math.round(h * 0.16))) : 0
  const iw = Math.max(20, w - pad * 2)
  const ih = Math.max(20, h - pad - bottom)
  const minDim = Math.min(iw, ih)
  const btnRadius = Math.max(13, Math.min(24, Math.round(minDim * 0.16)))
  const crossHalf = Math.round(btnRadius * 0.42)
  const showLabel = minDim >= 115
  const cy = pad + ih / 2 - (showLabel ? 10 : 0)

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
      onTransformEnd={(e) => bakeTransform(e.target, item, ctx.onChange)}
    >
      {polaroid ? (
        <Rect
          width={w}
          height={h}
          fill="#fffdf9"
          shadowColor="#2e2018"
          shadowBlur={14}
          shadowOpacity={0.22}
          shadowOffsetY={6}
          cornerRadius={3}
        />
      ) : (
        <Rect width={w} height={h} fill="rgba(255,253,249,0.62)" cornerRadius={6} />
      )}
      <Rect
        x={pad + (polaroid ? 0 : 4)}
        y={pad + (polaroid ? 0 : 4)}
        width={iw - (polaroid ? 0 : 8)}
        height={ih - (polaroid ? 0 : 8)}
        fill={polaroid ? '#f8f5fe' : undefined}
        stroke="#c9bcee"
        strokeWidth={1.8}
        dash={[7, 6]}
        cornerRadius={polaroid ? 2 : 5}
      />
      <Circle x={w / 2} y={cy} radius={btnRadius} fill="#e374a4" opacity={0.92} />
      <Line
        points={[w / 2 - crossHalf, cy, w / 2 + crossHalf, cy]}
        stroke="#fff"
        strokeWidth={Math.max(2, btnRadius * 0.15)}
        lineCap="round"
      />
      <Line
        points={[w / 2, cy - crossHalf, w / 2, cy + crossHalf]}
        stroke="#fff"
        strokeWidth={Math.max(2, btnRadius * 0.15)}
        lineCap="round"
      />
      {showLabel && (
        <Text
          x={0}
          y={cy + btnRadius + 8}
          width={w}
          align="center"
          text="Fotoğraf ekle"
          fontSize={Math.max(12, Math.min(17, Math.round(minDim * 0.1)))}
          fontFamily="Plus Jakarta Sans"
          fill="#7c6963"
        />
      )}
    </Group>
  )
}

/* ---------- Tuval ---------- */

const CanvasStage = forwardRef(function CanvasStage(
  {
    items,
    background,
    backgroundConfig,
    orientation = 'portrait',
    selectedId,
    cropEditId = null,
    onToggleCropEdit,
    onSelect,
    onChange,
    onSlotClick,
    onEditText,
    readOnly = false,
  },
  ref,
) {
  const wrapRef = useRef(null)
  const stageRef = useRef(null)
  const trRef = useRef(null)
  const nodeRefs = useRef(new Map())
  const pinchRef = useRef(null)
  const bgPanRef = useRef(null)
  const [scale, setScale] = useState(0.5)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  const { width: boardW, height: boardH } = getBoardSize(orientation)

  const registerNode = useCallback((id, node) => {
    if (node) nodeRefs.current.set(id, node)
    else nodeRefs.current.delete(id)
  }, [])

  const resetZoom = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const fit = () => {
      const { width, height } = el.getBoundingClientRect()
      const s = Math.min(width / boardW, height / boardH)
      if (s > 0) setScale(s)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [boardW, boardH])

  const selected = items.find((i) => i.id === selectedId)
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    // Fotoğraf çerçeve içi kaydırma modundayken dış boyutlandırma tutamaçlarını gizle
    if (cropEditId && cropEditId === selectedId) {
      tr.nodes([])
      tr.getLayer()?.batchDraw()
      return
    }
    let node = selectedId ? nodeRefs.current.get(selectedId) : null
    if (!node && selectedId) {
      node = stage.findOne((n) => n.id() === selectedId && n.name() === 'item')
    }
    tr.nodes(node && !readOnly ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedId, cropEditId, items, readOnly, orientation])

  useImperativeHandle(ref, () => ({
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

  const handleBackgroundDown = (e) => {
    const t = e.target
    if (t === t.getStage() || t.name() === 'background') {
      onSelect(null)
      // Yakınlaştırılmış tuvalde boş zeminden tek parmakla da tuvali kaydırabilsin
      if (zoom > 1.02) {
        const touch = e.evt?.touches?.[0]
        const clientX = touch ? touch.clientX : e.evt?.clientX
        const clientY = touch ? touch.clientY : e.evt?.clientY
        if (typeof clientX === 'number') {
          bgPanRef.current = { startX: clientX, startY: clientY, startPan: pan }
        }
      }
    }
  }

  // Mobil iki parmak yakınlaştırma (pinch-to-zoom, 3x'e kadar) ve tek/iki parmak kaydırma
  const handleTouchMoveStage = (e) => {
    const touches = e.evt?.touches
    if (touches && touches.length === 2) {
      e.evt.preventDefault()
      bgPanRef.current = null
      const [t1, t2] = [touches[0], touches[1]]
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
      const midX = (t1.clientX + t2.clientX) / 2
      const midY = (t1.clientY + t2.clientY) / 2

      if (!pinchRef.current) {
        pinchRef.current = { startDist: dist, startZoom: zoom, startMidX: midX, startMidY: midY, startPan: pan }
        return
      }
      const nextZoom = Math.min(3, Math.max(1, (dist / pinchRef.current.startDist) * pinchRef.current.startZoom))
      setZoom(nextZoom)
      if (nextZoom <= 1.02) {
        setPan({ x: 0, y: 0 })
      } else {
        setPan({
          x: pinchRef.current.startPan.x + (midX - pinchRef.current.startMidX),
          y: pinchRef.current.startPan.y + (midY - pinchRef.current.startMidY),
        })
      }
      return
    }

    if (touches && touches.length === 1 && bgPanRef.current && zoom > 1.02) {
      e.evt.preventDefault()
      const t1 = touches[0]
      setPan({
        x: bgPanRef.current.startPan.x + (t1.clientX - bgPanRef.current.startX),
        y: bgPanRef.current.startPan.y + (t1.clientY - bgPanRef.current.startY),
      })
    }
  }

  const handleMouseMoveStage = (e) => {
    if (bgPanRef.current && zoom > 1.02 && e.evt) {
      setPan({
        x: bgPanRef.current.startPan.x + (e.evt.clientX - bgPanRef.current.startX),
        y: bgPanRef.current.startPan.y + (e.evt.clientY - bgPanRef.current.startY),
      })
    }
  }

  const handlePointerEndStage = () => {
    pinchRef.current = null
    bgPanRef.current = null
  }

  const isCustomBg = backgroundConfig?.type === 'custom' && Boolean(backgroundConfig?.customSrc)
  const [customBgImg] = useImage(isCustomBg ? backgroundConfig.customSrc : null)
  const bgOpacity = typeof backgroundConfig?.opacity === 'number' ? backgroundConfig.opacity : 1
  const bgBlur = typeof backgroundConfig?.blur === 'number' ? backgroundConfig.blur : 0

  const customBgCanvas = useMemo(() => {
    if (!isCustomBg || !customBgImg) return null
    return renderCustomBackgroundCanvas(customBgImg, boardW, boardH, bgBlur)
  }, [isCustomBg, customBgImg, boardW, boardH, bgBlur])

  const activePreset = backgroundConfig?.presetId || background || 'aura-y2k'
  const isAuraPreset = !isCustomBg && activePreset === 'aura-y2k'
  const auraCanvas = useMemo(
    () => (isAuraPreset ? renderAuraY2KCanvas(boardW, boardH) : null),
    [isAuraPreset, boardW, boardH],
  )
  const pattern = isAuraPreset ? null : getBackgroundPattern(activePreset)
  const blurredPresetCanvas = useMemo(() => {
    if (isCustomBg) return null
    if (isAuraPreset) {
      return bgBlur > 0.5 ? renderCustomBackgroundCanvas(auraCanvas, boardW, boardH, bgBlur) : auraCanvas
    }
    if (bgBlur <= 0.5) return null
    return renderCustomBackgroundCanvas(pattern, boardW, boardH, bgBlur)
  }, [isCustomBg, isAuraPreset, auraCanvas, pattern, boardW, boardH, bgBlur])

  const ctx = { readOnly, selectedId, onSelect, onChange, onEditText, registerNode }
  const isText = selected?.type === 'text'
  // Şablon çerçevesinden gelen fotoğrafların çerçeve boyutu sabit kalsın (kullanıcı yanlışlıkla çerçeveyi sündürmesin)
  const isFreeResizableImage = (selected?.type === 'image' && !selected?.fromSlot) || false

  return (
    <div
      ref={wrapRef}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${
        readOnly ? 'animate-unblur-reveal' : ''
      }`}
      style={{ touchAction: 'none' }}
    >
      <div
        className="overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(116,96,178,0.38)] ring-1 ring-white/90 transition-[width,height] duration-200"
        style={{
          width: boardW * scale,
          height: boardH * scale,
          transform:
            zoom !== 1 || pan.x !== 0 || pan.y !== 0
              ? `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
              : undefined,
          transformOrigin: 'center center',
        }}
      >
        <Stage
          ref={stageRef}
          width={boardW * scale}
          height={boardH * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={handleBackgroundDown}
          onMouseMove={handleMouseMoveStage}
          onMouseUp={handlePointerEndStage}
          onTouchStart={handleBackgroundDown}
          onTouchMove={handleTouchMoveStage}
          onTouchEnd={handlePointerEndStage}
        >
          <Layer>
            <Rect name="background" width={boardW} height={boardH} fill="#fcfbff" />

            {isCustomBg && customBgCanvas ? (
              <KImage
                name="background"
                image={customBgCanvas}
                width={boardW}
                height={boardH}
                opacity={bgOpacity}
              />
            ) : blurredPresetCanvas ? (
              <KImage
                name="background"
                image={blurredPresetCanvas}
                width={boardW}
                height={boardH}
                opacity={bgOpacity}
              />
            ) : (
              <Rect
                name="background"
                width={boardW}
                height={boardH}
                fillPatternImage={pattern}
                fillPatternRepeat="repeat"
                fillPatternScale={activePreset === 'cork' ? { x: 1.4, y: 1.4 } : { x: 1, y: 1 }}
                opacity={bgOpacity}
              />
            )}

            {!isCustomBg && hasNotebookMargin(activePreset) && (
              <Line
                name="background"
                points={[84, 0, 84, boardH]}
                stroke="#e3a6a6"
                strokeWidth={2}
                opacity={bgOpacity}
                listening={false}
              />
            )}
            {!isCustomBg && activePreset === 'cork' && (
              <Rect
                width={boardW}
                height={boardH}
                stroke="#8a5f37"
                strokeWidth={20}
                listening={false}
                opacity={0.88 * bgOpacity}
              />
            )}
          </Layer>
          <Layer>
            {items.map((item) => {
              if (item.type === 'image')
                return (
                  <ImageItem
                    key={item.id}
                    item={item}
                    cropEditId={cropEditId}
                    onToggleCropEdit={onToggleCropEdit}
                    {...ctx}
                  />
                )
              if (item.type === 'sticker') return <StickerItem key={item.id} item={item} {...ctx} />
              if (item.type === 'text') return <TextItem key={item.id} item={item} {...ctx} />
              if (item.type === 'slot')
                return readOnly ? null : <SlotItem key={item.id} item={item} onSlotClick={onSlotClick} {...ctx} />
              return null
            })}
            <Transformer
              ref={trRef}
              rotateEnabled={!selected?.fromSlot}
              resizeEnabled={!selected?.fromSlot}
              keepRatio={!isFreeResizableImage}
              enabledAnchors={
                selected?.fromSlot
                  ? []
                  : isFreeResizableImage
                    ? [
                        'top-left',
                        'top-center',
                        'top-right',
                        'middle-left',
                        'middle-right',
                        'bottom-left',
                        'bottom-center',
                        'bottom-right',
                      ]
                    : ['top-left', 'top-right', 'bottom-left', 'bottom-right']
              }
              anchorSize={isCoarse ? 22 : 12}
              anchorCornerRadius={isCoarse ? 11 : 6}
              anchorStroke="#c49df8"
              anchorFill="#ffffff"
              borderStroke="#e374a4"
              borderStrokeWidth={isCoarse ? 2 : 1.6}
              rotateAnchorOffset={isCoarse ? 40 : 28}
              rotationSnaps={[0, 90, 180, 270]}
              rotationSnapTolerance={4}
              padding={isText ? 2 : 0}
              boundBoxFunc={(oldBox, newBox) =>
                Math.abs(newBox.width) < 24 || Math.abs(newBox.height) < 24 ? oldBox : newBox
              }
            />
          </Layer>
        </Stage>
      </div>

      {/* Kompakt Yakınlaştırma Kontrolü (özellikle mobilde ve yatay şablonda rahat düzenleme için) */}
      {!readOnly && (
        <div className="chrome-pill absolute bottom-2 right-2 z-10 flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold text-ink-700 shadow-softer">
          <button
            type="button"
            onClick={() => {
              const z = Math.max(1, Number((zoom - 0.3).toFixed(2)))
              setZoom(z)
              if (z === 1) setPan({ x: 0, y: 0 })
            }}
            className="px-1.5 py-0.5 text-sm leading-none hover:text-terra-600"
            aria-label="Uzaklaştır"
          >
            −
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="px-1.5 tabular-nums hover:text-terra-600"
            title="Ekrana sığdır"
          >
            %{Math.round(zoom * 100)}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.3).toFixed(2))))}
            className="px-1.5 py-0.5 text-sm leading-none hover:text-terra-600"
            aria-label="Yakınlaştır"
          >
            +
          </button>
        </div>
      )}
    </div>
  )
})

export default CanvasStage
