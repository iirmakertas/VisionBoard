import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { X, Loader2, Check } from 'lucide-react'
import { fetchLuckyPhoto, pickLuckyWish } from '../../lib/luckyPool'
import { trackUnsplashDownload } from '../../lib/unsplash'

/* ------------------------------------------------------------------ */
/*  Butonlar İçin Özel Mini Pembe Kalpli Y2K Zar İkonu                 */
/* ------------------------------------------------------------------ */

export function PinkHeartDiceIcon({ className = 'h-4 w-4' }) {
  const uid = useId()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`mini-die-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f3ebff" />
          <stop offset="100%" stopColor="#fde3f1" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="8.5"
        fill={`url(#mini-die-bg-${uid})`}
        stroke="#bfaee8"
        strokeWidth="1.8"
      />
      <path
        d="M7 7.5 C10 5.5 18 5.2 23 7"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Sol üst pembe kalp */}
      <path
        d="M10.5 12.6 C10.5 10.9 8.2 10.6 8.2 12.3 C8.2 13.8 10.5 15.2 10.5 15.2 C10.5 15.2 12.8 13.8 12.8 12.3 C12.8 10.6 10.5 10.9 10.5 12.6 Z"
        fill="#e56ba1"
      />
      {/* Merkez büyük pembe kalp */}
      <path
        d="M16.2 16.4 C16.2 14.3 13.3 13.9 13.3 16.1 C13.3 18 16.2 19.8 16.2 19.8 C16.2 19.8 19.1 18 19.1 16.1 C19.1 13.9 16.2 14.3 16.2 16.4 Z"
        fill="#df5794"
      />
      {/* Sağ alt pembe kalp */}
      <path
        d="M21.6 20.5 C21.6 19 19.5 18.7 19.5 20.2 C19.5 21.6 21.6 22.9 21.6 22.9 C21.6 22.9 23.7 21.6 23.7 20.2 C23.7 18.7 21.6 19 21.6 20.5 Z"
        fill="#ec7eb0"
      />
      {/* Gümüş parıltı (✦) */}
      <path
        d="M22 9 L22.7 11 L24.7 11.7 L22.7 12.4 L22 14.4 L21.3 12.4 L19.3 11.7 L21.3 11 Z"
        fill="#9f8cd6"
      />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Özel Tasarım Büyük Pembe Kalpli & Gümüş Parıltılı Y2K Zar (SVG)    */
/* ------------------------------------------------------------------ */

function HeartPip({ cx, cy, scale = 1, fill = '#e4639d' }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <path
        d="M0 -3.2 C0 -7.6 -6.8 -7.8 -6.8 -3.1 C-6.8 1.2 0 5.6 0 5.6 C0 5.6 6.8 1.2 6.8 -3.1 C6.8 -7.8 0 -7.6 0 -3.2 Z"
        fill={fill}
      />
      <ellipse cx="-2.4" cy="-4.1" rx="1.3" ry="0.8" transform="rotate(-24 -2.4 -4.1)" fill="#ffffff" opacity="0.72" />
    </g>
  )
}

function SilverSparkle({ cx, cy, size = 5, fill = '#b2a1e2' }) {
  return (
    <path
      d={`M${cx} ${cy - size} C${cx + size * 0.22} ${cy - size * 0.22} ${cx + size * 0.22} ${cy - size * 0.22} ${cx + size} ${cy} C${cx + size * 0.22} ${cy + size * 0.22} ${cx + size * 0.22} ${cy + size * 0.22} ${cx} ${cy + size} C${cx - size * 0.22} ${cy + size * 0.22} ${cx - size * 0.22} ${cy + size * 0.22} ${cx - size} ${cy} C${cx - size * 0.22} ${cy - size * 0.22} ${cx - size * 0.22} ${cy - size * 0.22} ${cx} ${cy - size} Z`}
      fill={fill}
    />
  )
}

const DICE_FACE_LAYOUTS = {
  1: {
    hearts: [{ cx: 48, cy: 49, scale: 2.05, fill: '#e05593' }],
    sparkles: [
      { cx: 26, cy: 27, size: 5.5, fill: '#b5a4e6' },
      { cx: 70, cy: 69, size: 5, fill: '#f39ac2' },
      { cx: 69, cy: 27, size: 3.8, fill: '#c4b6ec' },
    ],
  },
  2: {
    hearts: [
      { cx: 32, cy: 33, scale: 1.35, fill: '#e3629c' },
      { cx: 64, cy: 64, scale: 1.45, fill: '#ec7eb0' },
    ],
    sparkles: [
      { cx: 66, cy: 30, size: 5, fill: '#b5a4e6' },
      { cx: 30, cy: 66, size: 4.5, fill: '#c6b8ee' },
    ],
  },
  3: {
    hearts: [
      { cx: 28, cy: 29, scale: 1.12, fill: '#ee85b5' },
      { cx: 48, cy: 48, scale: 1.42, fill: '#df5592' },
      { cx: 68, cy: 67, scale: 1.18, fill: '#e568a0' },
    ],
    sparkles: [
      { cx: 68, cy: 27, size: 5.2, fill: '#b09fe2' },
      { cx: 27, cy: 67, size: 4.4, fill: '#c5b7ed' },
    ],
  },
  4: {
    hearts: [
      { cx: 31, cy: 31, scale: 1.2, fill: '#e3609a' },
      { cx: 65, cy: 31, scale: 1.05, fill: '#ef88b7' },
      { cx: 31, cy: 65, scale: 1.05, fill: '#ef88b7' },
      { cx: 65, cy: 65, scale: 1.2, fill: '#e3609a' },
    ],
    sparkles: [{ cx: 48, cy: 48, size: 6.2, fill: '#a997de' }],
  },
  5: {
    hearts: [
      { cx: 29, cy: 29, scale: 1.08, fill: '#ea78ac' },
      { cx: 67, cy: 29, scale: 1.08, fill: '#ea78ac' },
      { cx: 48, cy: 48, scale: 1.36, fill: '#dd5290' },
      { cx: 29, cy: 67, scale: 1.08, fill: '#ea78ac' },
      { cx: 67, cy: 67, scale: 1.08, fill: '#ea78ac' },
    ],
    sparkles: [
      { cx: 48, cy: 24, size: 3.8, fill: '#b8a8e8' },
      { cx: 48, cy: 73, size: 3.8, fill: '#b8a8e8' },
    ],
  },
  6: {
    hearts: [
      { cx: 32, cy: 27, scale: 1.02, fill: '#e25e98' },
      { cx: 64, cy: 27, scale: 1.02, fill: '#ee84b4' },
      { cx: 32, cy: 48, scale: 1.12, fill: '#ee84b4' },
      { cx: 64, cy: 48, scale: 1.12, fill: '#e25e98' },
      { cx: 32, cy: 69, scale: 1.02, fill: '#e25e98' },
      { cx: 64, cy: 69, scale: 1.02, fill: '#ee84b4' },
    ],
    sparkles: [{ cx: 48, cy: 48, size: 5.2, fill: '#b09ee2' }],
  },
}

function PinkHeartDiceSVG({ face = 5 }) {
  const uid = useId()
  const layout = DICE_FACE_LAYOUTS[face] || DICE_FACE_LAYOUTS[5]

  return (
    <svg viewBox="0 0 96 96" className="h-18 w-18 drop-shadow-[0_12px_20px_rgba(182,130,208,0.34)] sm:h-20 sm:w-20">
      <defs>
        <linearGradient id={`y2k-die-body-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#f6f0ff" />
          <stop offset="100%" stopColor="#fde4f2" />
        </linearGradient>
        <linearGradient id={`y2k-die-rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8e2fa" />
          <stop offset="50%" stopColor="#b9aadf" />
          <stop offset="100%" stopColor="#e5b8d5" />
        </linearGradient>
        <linearGradient id={`y2k-die-depth-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e4daf8" />
          <stop offset="100%" stopColor="#cdbde9" />
        </linearGradient>
      </defs>

      {/* Alt 3B derinlik katmanı */}
      <rect x="10" y="14" width="76" height="75" rx="24" fill={`url(#y2k-die-depth-${uid})`} />

      {/* Ana inci beyazı / pastel lila gövde + gümüş kenar çizgisi */}
      <rect
        x="10"
        y="9"
        width="76"
        height="76"
        rx="24"
        fill={`url(#y2k-die-body-${uid})`}
        stroke={`url(#y2k-die-rim-${uid})`}
        strokeWidth="2.6"
      />

      {/* İç parlak çerçeve */}
      <rect
        x="14.5"
        y="13.5"
        width="67"
        height="67"
        rx="19.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        opacity="0.92"
      />

      {/* Y2K Glossy üst parlaklık */}
      <path
        d="M22 18 C34 13.5 58 13.5 72 19 C64 23 36 24 22 25 Z"
        fill="#ffffff"
        opacity="0.78"
      />

      {/* Gümüş yıldız parıltıları (✦) */}
      {layout.sparkles.map((sp, idx) => (
        <SilverSparkle key={idx} cx={sp.cx} cy={sp.cy} size={sp.size} fill={sp.fill} />
      ))}

      {/* Farklı boyutlarda tatlı pembe kalpler (♥) */}
      {layout.hearts.map((h, idx) => (
        <HeartPip key={idx} cx={h.cx} cy={h.cy} scale={h.scale} fill={h.fill} />
      ))}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Zarı Fırlatan Kurdeleli & Büyük Parlak Gözlü Kawaii Yavru Kedi     */
/* ------------------------------------------------------------------ */

function KawaiiLuckyCatSVG({ phase }) {
  const isLanded = phase === 'landed'

  return (
    <svg
      viewBox="0 0 156 142"
      className="h-28 w-31 shrink-0 select-none drop-shadow-[0_10px_18px_rgba(164,132,204,0.22)] sm:h-31 sm:w-34"
      aria-hidden="true"
    >
      {/* Kuyruk (hafif kıvrımlı pastel gölgeli) */}
      <path
        d="M32 114 C12 110 10 86 24 83 C33 81 35 92 28 96"
        fill="none"
        stroke="#fffafd"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M32 114 C12 110 10 86 24 83 C33 81 35 92 28 96"
        fill="none"
        stroke="#6d5e87"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Gövde */}
      <ellipse cx="78" cy="113" rx="34" ry="24" fill="#fffafd" stroke="#6d5e87" strokeWidth="2.5" />
      <ellipse cx="78" cy="115" rx="20" ry="15" fill="#fdebf3" opacity="0.65" />

      {/* Kulaklar & Yüz */}
      <g stroke="#6d5e87" strokeWidth="2.5" strokeLinejoin="round">
        {/* Sol Kulak */}
        <path d="M41 56 L33 19 L64 38 Z" fill="#fffafd" />
        {/* Sağ Kulak */}
        <path d="M115 56 L123 19 L92 38 Z" fill="#fffafd" />
        {/* Kulak İçi Pembe */}
        <path d="M44 50 L39 27 L59 39 Z" fill="#fbd1e4" stroke="none" />
        <path d="M112 50 L117 27 L97 39 Z" fill="#fbd1e4" stroke="none" />
        {/* Kafa */}
        <ellipse cx="78" cy="68" rx="43" ry="36" fill="#fffafd" />
      </g>

      {/* Sol kulak dibinde tatlı pembe saten kurdele (Coquette Bow) */}
      <g transform="translate(43 32) rotate(-16)" stroke="#c85a8c" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M-2 3 L-11 15 L-4 14 L0 5" fill="#f7a6cb" />
        <path d="M2 3 L11 15 L4 14 L0 5" fill="#f7a6cb" />
        <path d="M-1 1 C-13 -9 -21 -4 -18 5 C-16 11 -7 8 -1 3 Z" fill="#fbc1dc" />
        <path d="M1 1 C13 -9 21 -4 18 5 C16 11 7 8 1 3 Z" fill="#fbc1dc" />
        <circle cx="0" cy="2" r="3.8" fill="#ee81b2" />
      </g>

      {/* Alında pofuduk tüy detayı */}
      <path
        d="M72 33 Q78 27 81 34 Q86 29 87 35"
        fill="none"
        stroke="#6d5e87"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Pembe Allık Yanaklar */}
      <ellipse cx="52" cy="75" rx="8" ry="4.8" fill="#fbbad7" opacity="0.82" />
      <ellipse cx="104" cy="75" rx="8" ry="4.8" fill="#fbbad7" opacity="0.82" />

      {/* Büyük Parlak Kawaii Gözler (Zar konduğunda sağ gözü sevinçle kırpar!) */}
      {/* Sol Göz: Her zaman büyük ve yıldız parıltılı */}
      <g>
        <ellipse cx="60" cy="65" rx="7.2" ry="8" fill="#372b4d" />
        <ellipse cx="60" cy="67.5" rx="4.6" ry="3.4" fill="#6f589c" opacity="0.65" />
        <circle cx="57.4" cy="62" r="2.7" fill="#ffffff" />
        <circle cx="62.6" cy="68.4" r="1.3" fill="#ffffff" />
      </g>

      {/* Sağ Göz: Zar havadayken parlak büyük göz, zar konduğunda sevinçli göz kırpma */}
      {isLanded ? (
        <g>
          <path
            d="M89 65 Q96 58 103 65"
            fill="none"
            stroke="#372b4d"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M101 61 L104 59"
            fill="none"
            stroke="#372b4d"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          <ellipse cx="96" cy="65" rx="7.2" ry="8" fill="#372b4d" />
          <ellipse cx="96" cy="67.5" rx="4.6" ry="3.4" fill="#6f589c" opacity="0.65" />
          <circle cx="93.4" cy="62" r="2.7" fill="#ffffff" />
          <circle cx="98.6" cy="68.4" r="1.3" fill="#ffffff" />
        </g>
      )}

      {/* Minik Pembe Burun & Tatlı Ağız */}
      <polygon points="75,71 81,71 78,75" fill="#f184b4" />
      {isLanded ? (
        <g>
          <path
            d="M70 76 Q74 81 78 75 Q82 81 86 76"
            fill="none"
            stroke="#5e5273"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path d="M74 78 Q78 86 82 78 Z" fill="#f59bc2" stroke="#5e5273" strokeWidth="1.6" />
        </g>
      ) : (
        <path
          d="M71 77 Q75 81 78 75 Q81 81 85 77"
          fill="none"
          stroke="#5e5273"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {/* Bıyıklar */}
      <g stroke="#b9a9d4" strokeWidth="1.9" strokeLinecap="round">
        <path d="M26 67 L41 69 M25 75 L41 74" />
        <path d="M130 67 L115 69 M131 75 L115 74" />
      </g>

      {/* Boyunda Saten Pembe Fiyonk + Gümüş İncili Kolye */}
      <g stroke="#c85a8c" strokeWidth="1.9" strokeLinejoin="round">
        <path d="M76 99 L66 113 L73 112 L78 102" fill="#f6a2c8" />
        <path d="M80 99 L90 113 L83 112 L78 102" fill="#f6a2c8" />
        <path d="M76 98 C64 88 55 92 58 101 C60 107 69 105 76 100 Z" fill="#fbc0db" />
        <path d="M80 98 C92 88 101 92 98 101 C96 107 87 105 80 100 Z" fill="#fbc0db" />
        <circle cx="78" cy="99" r="4.4" fill="#ed7bb0" />
      </g>

      {/* Sol Pati (gövdede duran tatlı pati) */}
      <g>
        <ellipse cx="54" cy="109" rx="9.5" ry="7.5" fill="#fffafd" stroke="#6d5e87" strokeWidth="2.3" />
        <circle cx="54" cy="110" r="2.6" fill="#f7a8cb" />
        <circle cx="50" cy="106.5" r="1.3" fill="#f7a8cb" />
        <circle cx="54" cy="105.5" r="1.3" fill="#f7a8cb" />
        <circle cx="58" cy="106.5" r="1.3" fill="#f7a8cb" />
      </g>

      {/* Sağ Pati: Zar atılırken havaya fırlatır, zar konduğunda sevinçle sallar! */}
      <g className={isLanded ? 'animate-lucky-paw-wave' : 'animate-lucky-paw-toss'}>
        <ellipse
          cx="111"
          cy="94"
          rx="11"
          ry="8.5"
          transform="rotate(-28 111 94)"
          fill="#fffafd"
          stroke="#6d5e87"
          strokeWidth="2.4"
        />
        {/* Pembe Pati Yastıkçıkları (Toe Beans) */}
        <circle cx="111" cy="95" r="3" fill="#f596c0" />
        <circle cx="107" cy="90.5" r="1.5" fill="#f596c0" />
        <circle cx="111.5" cy="89" r="1.5" fill="#f596c0" />
        <circle cx="115.5" cy="91" r="1.5" fill="#f596c0" />
      </g>

      {/* Zar konduğunda kedinin yanında beliren sevinç kalbi */}
      {isLanded && (
        <path
          d="M126 52 C126 48.8 121.5 48.5 121.5 51.7 C121.5 54.5 126 57.5 126 57.5 C126 57.5 130.5 54.5 130.5 51.7 C130.5 48.5 126 48.8 126 52 Z"
          fill="#eb73a8"
          className="animate-bounce"
        />
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Zar Havada Dönerken Saçılan Pembe Kalp & Gümüş Parıltı Parçacıkları */
/* ------------------------------------------------------------------ */

const BURST_PARTICLES = [
  { kind: 'heart', tx: '-64px', ty: '-68px', delay: '0.08s', size: 15, color: '#e6649e' },
  { kind: 'sparkle', tx: '-26px', ty: '-88px', delay: '0.12s', size: 14, color: '#a896df' },
  { kind: 'heart', tx: '22px', ty: '-92px', delay: '0.16s', size: 17, color: '#f18ab8' },
  { kind: 'sparkle', tx: '66px', ty: '-74px', delay: '0.2s', size: 15, color: '#b7a6ea' },
  { kind: 'heart', tx: '84px', ty: '-36px', delay: '0.26s', size: 13, color: '#df5592' },
  { kind: 'sparkle', tx: '-74px', ty: '-26px', delay: '0.18s', size: 12, color: '#c0b2ec' },
  { kind: 'heart', tx: '48px', ty: '-52px', delay: '0.3s', size: 12, color: '#f49ec4' },
  { kind: 'sparkle', tx: '-8px', ty: '-58px', delay: '0.24s', size: 13, color: '#9a86d6' },
  { kind: 'heart', tx: '74px', ty: '-8px', delay: '0.42s', size: 14, color: '#eb76aa' },
  { kind: 'sparkle', tx: '12px', ty: '-22px', delay: '0.48s', size: 12, color: '#b3a1e6' },
]

/* ------------------------------------------------------------------ */
/*  Ana "Şansıma" Sahne & Sonuç Modalı                                 */
/* ------------------------------------------------------------------ */

const MODE_BADGES = {
  mixed: '✦ Şansıma · Sürpriz Fotoğraf veya 2027 Dileği',
  photo: '✦ Şansıma Fotoğraf · Estetik Pano Karesi',
  wish: '✦ Şansıma Dilek · 2027 Manifestosu',
}

export default function LuckyCatDiceModal({
  open,
  mode = 'mixed', // 'mixed' (%50 fotoğraf / %50 dilek) | 'photo' | 'wish'
  onClose,
  onAddPhoto,
  onAddWishToBoard,
}) {
  const [rollKey, setRollKey] = useState(0)
  const [phase, setPhase] = useState('rolling') // 'rolling' | 'landed'
  const [diceFace, setDiceFace] = useState(5)
  const [result, setResult] = useState(null)
  const [fetching, setFetching] = useState(false)
  const [alsoSaveToChecklist, setAlsoSaveToChecklist] = useState(true)
  const [addingToBoard, setAddingToBoard] = useState(false)

  const seenPhotosRef = useRef([])
  const seenWishesRef = useRef([])
  const abortRef = useRef(null)

  const startRoll = useCallback(
    (activeMode = mode) => {
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac

      setRollKey((k) => k + 1)
      setPhase('rolling')
      setResult(null)

      // 'mixed' modunda tam %50 ihtimalle sürpriz fotoğraf, %50 ihtimalle 2027 dileği
      const targetKind =
        activeMode === 'photo'
          ? 'photo'
          : activeMode === 'wish'
            ? 'wish'
            : Math.random() < 0.5
              ? 'photo'
              : 'wish'

      if (targetKind === 'wish') {
        setFetching(false)
        const picked = pickLuckyWish(seenWishesRef.current)
        seenWishesRef.current = [picked.text, ...seenWishesRef.current].slice(0, 22)
        setResult(picked)
      } else {
        setFetching(true)
        fetchLuckyPhoto(seenPhotosRef.current, ac.signal)
          .then((pickedPhoto) => {
            if (ac.signal.aborted) return
            if (pickedPhoto?.photo?.id) {
              seenPhotosRef.current = [pickedPhoto.photo.id, ...seenPhotosRef.current].slice(0, 20)
            }
            setResult(pickedPhoto)
          })
          .catch(() => {
            if (ac.signal.aborted) return
            // Beklenmeyen durumda dahi kesintisiz dilek yedeği
            const fallbackWish = pickLuckyWish(seenWishesRef.current)
            setResult(fallbackWish)
          })
          .finally(() => {
            if (!ac.signal.aborted) setFetching(false)
          })
      }
    },
    [mode],
  )

  // Modal açıldığında zarı otomatik fırlat
  useEffect(() => {
    if (!open) {
      abortRef.current?.abort()
      return
    }
    setAlsoSaveToChecklist(true)
    startRoll(mode)
    return () => abortRef.current?.abort()
  }, [open, mode, startRoll])

  // Zar havada dönerken (0.92 sn) kalpli zar yüzeylerini hızla çevir, yere konunca sabitle
  useEffect(() => {
    if (!open || phase !== 'rolling') return

    const faceTimer = setInterval(() => {
      setDiceFace((prev) => ((prev % 6) + 1))
    }, 105)

    const landTimer = setTimeout(() => {
      clearInterval(faceTimer)
      setDiceFace(1 + Math.floor(Math.random() * 6))
      setPhase('landed')
    }, 920)

    return () => {
      clearInterval(faceTimer)
      clearTimeout(landTimer)
    }
  }, [open, phase, rollKey])

  // ESC ile kapatma
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const showResultCard = phase === 'landed' && result && !fetching
  const showPostLandLoader = phase === 'landed' && (!result || fetching)

  const handleConfirmAdd = async () => {
    if (!result || addingToBoard) return
    setAddingToBoard(true)
    try {
      if (result.type === 'photo' && result.photo) {
        trackUnsplashDownload(result.photo.downloadLocation)
        await onAddPhoto?.({
          src: result.photo.url,
          naturalWidth: result.photo.width,
          naturalHeight: result.photo.height,
          source: 'unsplash',
          credit: { author: result.photo.author, url: result.photo.authorUrl },
          themeLabel: result.themeLabel,
        })
      } else if (result.type === 'wish') {
        await onAddWishToBoard?.({
          text: result.text,
          category: result.category,
          saveToChecklist: alsoSaveToChecklist,
        })
      }
      onClose?.()
    } finally {
      setAddingToBoard(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-3 backdrop-blur-md sm:p-5"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="aura-card-bg animate-fade-up relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-white/95 shadow-[0_24px_64px_-14px_rgba(128,98,186,0.42)] ring-1 ring-cream-200/80">
        {/* Üst Başlık & Kapatma */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-5 pb-1 pt-4">
          <span className="chrome-pill inline-flex items-center gap-1.5 truncate rounded-full px-3 py-1 text-[11px] font-semibold text-plum-800">
            <PinkHeartDiceIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{MODE_BADGES[mode] || MODE_BADGES.mixed}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn h-8 w-8 shrink-0 bg-white/80"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Kaydırılabilir İçerik Gövdesi (Mobilde asla taşmaz) */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-2 sm:px-5"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          {/* Buzlu Cam (Glassmorphism) Kedi & Pembe Kalpli Zar Mini Sahnesi */}
          <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/65 px-3 pb-2.5 pt-5 shadow-inner backdrop-blur-xl">
            {/* Yumuşak pastel arka plan parıltı bulutları */}
            <div
              className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full opacity-70 blur-2xl"
              style={{ background: 'radial-gradient(circle, #fbc8e2 0%, transparent 70%)' }}
            />
            <div
              className="pointer-events-none absolute -right-6 bottom-0 h-28 w-28 rounded-full opacity-75 blur-2xl"
              style={{ background: 'radial-gradient(circle, #d6c8ff 0%, transparent 70%)' }}
            />

            {/* Zar Havada Dönerken Saçılan Pembe Kalp & Gümüş Parıltı Efektleri */}
            <div
              key={`particles-${rollKey}`}
              className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
            >
              {BURST_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  className="animate-lucky-particle absolute left-0 top-0 select-none font-bold"
                  style={{
                    '--tx': p.tx,
                    '--ty': p.ty,
                    animationDelay: p.delay,
                    fontSize: `${p.size}px`,
                    color: p.color,
                  }}
                >
                  {p.kind === 'heart' ? '♥' : '✦'}
                </span>
              ))}
            </div>

            {/* Sahne Aktörleri: Solda Kurdeleli Kedi + Sağda Havaya Fırlayan Pembe Kalpli Zar */}
            <div className="relative z-10 mx-auto flex h-33 max-w-[300px] items-end justify-center gap-1 sm:h-36">
              <div key={`cat-${rollKey}`} className="animate-lucky-cat-pop -ml-3">
                <KawaiiLuckyCatSVG phase={phase} />
              </div>

              <div className="relative flex h-28 w-28 flex-col items-center justify-end pb-2">
                {/* Zarın zemin gölgesi */}
                <div
                  key={`shadow-${rollKey}`}
                  className="animate-lucky-dice-shadow absolute bottom-2 h-3 w-14 rounded-full bg-plum-800/20 blur-[3px]"
                />
                {/* Fırlatılan Pembe Kalpli Y2K Zar */}
                <div
                  key={`dice-${rollKey}`}
                  className={phase === 'rolling' ? 'animate-lucky-dice-toss' : 'animate-lucky-dice-idle'}
                >
                  <PinkHeartDiceSVG face={diceFace} />
                </div>
              </div>
            </div>

            <p className="relative z-10 mt-0.5 text-center text-xs font-semibold text-plum-800">
              {phase === 'rolling'
                ? 'Şans kedisi pembe kalpli zarını fırlatıyor… ♥'
                : result?.type === 'photo'
                  ? 'Miyav! Şansına harika bir kare çıktı ✦'
                  : 'Miyav! Şansına 2027 için tatlı bir dilek çıktı ♥'}
            </p>
          </div>

          {/* Zar Yere Konduktan Sonra Ağ Yüklemesi Sürüyorsa Zarif Yükleme */}
          {showPostLandLoader && (
            <div className="mt-3.5 flex flex-col items-center justify-center gap-2 rounded-3xl border border-white/90 bg-white/75 py-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-terra-500" />
              <p className="text-xs font-medium text-ink-600">Sürpriz görselin hazırlanıyor… ✨</p>
            </div>
          )}

          {/* Sonuç Önizleme Kartı */}
          {showResultCard && (
            <div className="animate-fade-up mt-3.5 space-y-3">
              {result.type === 'photo' ? (
                <div className="rounded-3xl border border-white/95 bg-white/90 p-3 shadow-softer">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-terra-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-terra-600">
                      {result.themeLabel || 'Estetik Sürpriz ✦'}
                    </span>
                    <span className="text-[10px] font-medium text-ink-400">Sürpriz Fotoğraf</span>
                  </div>

                  {/* Polaroid Tarzı Şık Görsel Önizleme */}
                  <div className="mx-auto max-w-[230px] -rotate-1 rounded-2xl border border-cream-200 bg-[#fffdf9] p-2 pb-4 shadow-[0_10px_26px_-10px_rgba(80,58,120,0.3)]">
                    <div
                      className="aspect-[4/4.3] w-full overflow-hidden rounded-xl"
                      style={{ background: result.photo?.color || '#f3eef8' }}
                    >
                      <img
                        src={result.photo?.thumb || result.photo?.url}
                        alt={result.photo?.alt || 'Sürpriz fotoğraf'}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 truncate text-center font-hand text-base text-ink-700">
                      2027 vizyon karesi ♡
                    </p>
                  </div>

                  {result.photo?.author && (
                    <p className="mt-2 text-center text-[10px] text-ink-400">
                      Fotoğraf:{' '}
                      <a
                        href={result.photo.authorUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-ink-700"
                      >
                        {result.photo.author}
                      </a>{' '}
                      (Unsplash)
                    </p>
                  )}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-3xl border border-terra-400/40 bg-gradient-to-br from-[#fff8fc] via-[#f8f4ff] to-[#f1f8ff] p-4 shadow-softer">
                  <div className="rounded-2xl border border-dashed border-terra-400/45 bg-white/75 px-4 py-4 text-center">
                    <span className="inline-block rounded-full bg-gold-100 px-3 py-0.5 text-[11px] font-semibold text-plum-800">
                      ♥ {result.category || '2027 Şans Dileği ✦'}
                    </span>
                    <p className="mt-3 font-hand text-2xl leading-snug text-ink-900 sm:text-[26px]">
                      “{result.text}”
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-ink-400">
                      ✦ 2027 Vizyon Panosu Not Kartı ✦
                    </p>
                  </div>

                  {/* Dilek listesine de ekleme seçeneği */}
                  <button
                    type="button"
                    onClick={() => setAlsoSaveToChecklist((v) => !v)}
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-white/75 px-3 py-1.5 text-xs font-medium text-ink-700 transition hover:bg-white"
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-md border transition ${
                        alsoSaveToChecklist
                          ? 'border-terra-500 bg-terra-500 text-white'
                          : 'border-cream-400 bg-white'
                      }`}
                    >
                      {alsoSaveToChecklist && <Check className="h-3 w-3" />}
                    </span>
                    <span>2027 Dilek Listeme de kaydet</span>
                  </button>
                </div>
              )}

              {/* Aksiyon Butonları */}
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => startRoll(mode)}
                  disabled={addingToBoard}
                  className="btn-ghost px-3 py-3 text-xs sm:text-sm"
                >
                  Tekrar At 🎲
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  disabled={addingToBoard}
                  className="btn-accent px-3 py-3 text-xs sm:text-sm"
                >
                  {addingToBoard ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Panoya Ekle ✨'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
