// Uygulama genelindeki sabitler

export const UNLOCK_DATE_ISO = '2027-12-31T00:00:00Z'
export const UNLOCK_DATE = new Date(UNLOCK_DATE_ISO)
export const UNLOCK_LABEL = '31 Aralık 2027'

// Tuvalin mantıksal boyutu (3:4). Ekrana göre ölçeklenir, export bu çözünürlükte yapılır.
export const BOARD_WIDTH = 900
export const BOARD_HEIGHT = 1200

export const BACKGROUNDS = [
  { id: 'cork', label: 'Mantar Pano', preview: '#b98a5c' },
  { id: 'paper', label: 'Krem Kağıt', preview: '#f4ead8' },
  { id: 'grid', label: 'Kareli Defter', preview: '#fbfaf6' },
  { id: 'pastel-rose', label: 'Pudra', preview: '#f6dcd6' },
  { id: 'pastel-sage', label: 'Adaçayı', preview: '#dce6d5' },
  { id: 'pastel-sky', label: 'Gök Mavisi', preview: '#d9e5ef' },
  { id: 'pastel-lilac', label: 'Lila', preview: '#e5dcef' },
  { id: 'pastel-butter', label: 'Tereyağı', preview: '#f7ecc7' },
]

export const FONTS = [
  { id: 'Caveat', label: 'El Yazısı' },
  { id: 'Playfair Display', label: 'Zarif Serif' },
  { id: 'Inter', label: 'Modern' },
  { id: 'Dancing Script', label: 'Kaligrafi' },
  { id: 'Courier Prime', label: 'Daktilo' },
  { id: 'Bebas Neue', label: 'Başlık' },
]

export const TEXT_COLORS = ['#2f2620', '#ffffff', '#c9764f', '#b23a48', '#7f9a79', '#3d5a80', '#8e6bb3', '#d4a017']

export const STICKERS = [
  { id: 'washi-rose', label: 'Pembe bant', src: '/stickers/washi-rose.svg', w: 220, h: 60 },
  { id: 'washi-sage', label: 'Yeşil bant', src: '/stickers/washi-sage.svg', w: 220, h: 60 },
  { id: 'washi-dots', label: 'Puantiyeli bant', src: '/stickers/washi-dots.svg', w: 220, h: 60 },
  { id: 'pin-red', label: 'Kırmızı raptiye', src: '/stickers/pin-red.svg', w: 60, h: 70 },
  { id: 'pin-gold', label: 'Altın raptiye', src: '/stickers/pin-gold.svg', w: 60, h: 70 },
  { id: 'star', label: 'Yıldız', src: '/stickers/star.svg', w: 110, h: 110 },
  { id: 'heart', label: 'Kalp', src: '/stickers/heart.svg', w: 110, h: 100 },
  { id: '2027', label: '2027', src: '/stickers/2027.svg', w: 240, h: 110 },
  { id: 'sparkle', label: 'Işıltı', src: '/stickers/sparkle.svg', w: 100, h: 100 },
  { id: 'sun', label: 'Güneş', src: '/stickers/sun.svg', w: 120, h: 120 },
  { id: 'plane', label: 'Uçak', src: '/stickers/plane.svg', w: 120, h: 90 },
  { id: 'flower', label: 'Çiçek', src: '/stickers/flower.svg', w: 110, h: 110 },
]
