// Uygulama genelindeki sabitler

export const UNLOCK_DATE_ISO = '2027-12-31T00:00:00Z'
export const UNLOCK_DATE = new Date(UNLOCK_DATE_ISO)
export const UNLOCK_LABEL = '31 Aralık 2027'

// Tuvalin mantıksal boyutları (Dikey 3:4 ve Yatay 4:3)
export const BOARD_WIDTH = 900
export const BOARD_HEIGHT = 1200

export const ORIENTATIONS = {
  portrait: { id: 'portrait', width: 900, height: 1200, label: 'Dikey', ratio: '3:4' },
  landscape: { id: 'landscape', width: 1200, height: 900, label: 'Yatay', ratio: '4:3' },
}

export function getBoardSize(orientation = 'portrait') {
  return ORIENTATIONS[orientation] || ORIENTATIONS.portrait
}

export const BACKGROUNDS = [
  { id: 'paper', label: 'Krem Kağıt', preview: '#f4ead8' },
  { id: 'linen', label: 'Sıcak Keten', preview: '#efe5d6' },
  { id: 'cork', label: 'Mantar Pano', preview: '#b98a5c' },
  { id: 'grid', label: 'Kareli Defter', preview: '#fbfaf6' },
  { id: 'pastel-champagne', label: 'Şampanya', preview: '#f5ebd3' },
  { id: 'pastel-sage', label: 'Adaçayı', preview: '#dfe8dc' },
  { id: 'pastel-rose', label: 'Pudra Gül', preview: '#f5deda' },
  { id: 'pastel-plum', label: 'Mürdüm Sis', preview: '#eadde4' },
  { id: 'pastel-sky', label: 'Sisli Gök', preview: '#dce6ee' },
  { id: 'pastel-espresso', label: 'Espresso', preview: '#332623' },
]

export const FONTS = [
  { id: 'Cormorant Garamond', label: 'Editorial Serif' },
  { id: 'Playfair Display', label: 'Klasik Serif' },
  { id: 'Caveat', label: 'El Yazısı' },
  { id: 'Reenie Beanie', label: 'İnce Not' },
  { id: 'Dancing Script', label: 'Kaligrafi' },
  { id: 'Plus Jakarta Sans', label: 'Modern Sans' },
  { id: 'Courier Prime', label: 'Daktilo' },
  { id: 'Bebas Neue', label: 'Poster Başlık' },
]

export const TEXT_COLORS = [
  '#281e1c',
  '#593849',
  '#fcf9f4',
  '#c26d51',
  '#b68d43',
  '#59735b',
  '#b25d69',
  '#3d5a80',
]

export const STICKER_CATEGORIES = [
  { id: 'all', label: 'Tümü' },
  { id: 'tapes', label: 'Bant & İğne' },
  { id: 'y2k', label: 'Estetik & Y2K' },
  { id: 'sparkles', label: 'Yıldız & Işıltı' },
  { id: 'nature', label: 'Doğa & Çiçek' },
  { id: 'lifestyle', label: 'Kahve & Yaşam' },
  { id: 'badges', label: 'Hedef & Rozet' },
  { id: 'quotes', label: 'El Yazısı Sözler' },
]

export const STICKERS = [
  // Bantlar & İğneler (8)
  { id: 'washi-rose', category: 'tapes', label: 'Pudra Washi Bant', src: '/stickers/washi-rose.svg', w: 210, h: 56 },
  { id: 'washi-sage', category: 'tapes', label: 'Adaçayı Washi Bant', src: '/stickers/washi-sage.svg', w: 210, h: 56 },
  { id: 'washi-gold', category: 'tapes', label: 'Şampanya Altın Bant', src: '/stickers/washi-gold.svg', w: 210, h: 56 },
  { id: 'washi-dots', category: 'tapes', label: 'Puantiyeli Bant', src: '/stickers/washi-dots.svg', w: 210, h: 56 },
  { id: 'washi-plaid', category: 'tapes', label: 'Ekose Bant', src: '/stickers/washi-plaid.svg', w: 210, h: 56 },
  { id: 'pin-gold', category: 'tapes', label: 'Altın Raptiye', src: '/stickers/pin-gold.svg', w: 58, h: 68 },
  { id: 'pin-red', category: 'tapes', label: 'Kırmızı Raptiye', src: '/stickers/pin-red.svg', w: 58, h: 68 },
  { id: 'paperclip', category: 'tapes', label: 'Altın Ataç', src: '/stickers/paperclip.svg', w: 64, h: 120 },

  // Estetik & Y2K (6)
  { id: 'bow', category: 'y2k', label: 'Kurdele Fiyonk', src: '/stickers/bow.svg', w: 130, h: 102 },
  { id: 'cherry', category: 'y2k', label: 'Kiraz', src: '/stickers/cherry.svg', w: 115, h: 115 },
  { id: 'butterfly', category: 'y2k', label: 'Kelebek', src: '/stickers/butterfly.svg', w: 118, h: 108 },
  { id: 'aura-heart', category: 'y2k', label: 'Aura Kalp', src: '/stickers/aura-heart.svg', w: 115, h: 105 },
  { id: 'vinyl', category: 'y2k', label: 'Vinil Plak', src: '/stickers/vinyl.svg', w: 115, h: 115 },
  { id: 'moon', category: 'y2k', label: 'Hilal Ay', src: '/stickers/moon.svg', w: 105, h: 105 },

  // Yıldızlar & Işıltılar (6)
  { id: 'sparkle', category: 'sparkles', label: 'Altın Işıltı', src: '/stickers/sparkle.svg', w: 96, h: 96 },
  { id: 'glitter', category: 'sparkles', label: 'Parıltı Kümesi', src: '/stickers/glitter.svg', w: 115, h: 115 },
  { id: 'star', category: 'sparkles', label: 'Yıldız', src: '/stickers/star.svg', w: 105, h: 105 },
  { id: 'shooting-star', category: 'sparkles', label: 'Kayan Yıldız', src: '/stickers/shooting-star.svg', w: 145, h: 88 },
  { id: 'diamond', category: 'sparkles', label: 'Kristal Elmas', src: '/stickers/diamond.svg', w: 105, h: 105 },
  { id: 'evil-eye', category: 'sparkles', label: 'Şans Gözü', src: '/stickers/evil-eye.svg', w: 116, h: 88 },

  // Doğa & Çiçekler (6)
  { id: 'flower', category: 'nature', label: 'Papatya', src: '/stickers/flower.svg', w: 108, h: 108 },
  { id: 'tulip', category: 'nature', label: 'Lale', src: '/stickers/tulip.svg', w: 96, h: 124 },
  { id: 'leaf', category: 'nature', label: 'Yaprak', src: '/stickers/leaf.svg', w: 104, h: 114 },
  { id: 'sun', category: 'nature', label: 'Güneş', src: '/stickers/sun.svg', w: 116, h: 116 },
  { id: 'rainbow', category: 'nature', label: 'Pastel Gökkuşağı', src: '/stickers/rainbow.svg', w: 136, h: 96 },
  { id: 'cloud', category: 'nature', label: 'Bulut', src: '/stickers/cloud.svg', w: 134, h: 86 },

  // Kahve & Yaşam Tarzı (6)
  { id: 'coffee', category: 'lifestyle', label: 'Iced Matcha', src: '/stickers/coffee.svg', w: 96, h: 134 },
  { id: 'croissant', category: 'lifestyle', label: 'Kruvasan', src: '/stickers/croissant.svg', w: 124, h: 86 },
  { id: 'books', category: 'lifestyle', label: 'Kitap Yığını', src: '/stickers/books.svg', w: 124, h: 104 },
  { id: 'camera', category: 'lifestyle', label: 'Vintage Kamera', src: '/stickers/camera.svg', w: 124, h: 100 },
  { id: 'plane', category: 'lifestyle', label: 'Uçak', src: '/stickers/plane.svg', w: 120, h: 90 },
  { id: 'passport', category: 'lifestyle', label: 'Seyahat Damgası', src: '/stickers/passport.svg', w: 126, h: 126 },

  // Hedef & Motivasyon Rozetleri (6)
  { id: '2027', category: 'badges', label: '2027 Mühür', src: '/stickers/2027.svg', w: 230, h: 105 },
  { id: 'badge-lucky', category: 'badges', label: 'Lucky Girl Rozeti', src: '/stickers/badge-lucky.svg', w: 134, h: 134 },
  { id: 'badge-glowup', category: 'badges', label: 'Glow Up Rozeti', src: '/stickers/badge-glowup.svg', w: 164, h: 80 },
  { id: 'badge-dream', category: 'badges', label: 'Dream Big Rozeti', src: '/stickers/badge-dream.svg', w: 164, h: 80 },
  { id: 'crown', category: 'badges', label: 'Başarı Tacı', src: '/stickers/crown.svg', w: 124, h: 96 },
  { id: 'heart', category: 'badges', label: 'Kalp', src: '/stickers/heart.svg', w: 106, h: 96 },

  // El Yazısı Sözler (6)
  { id: 'quote-manifest', category: 'quotes', label: 'manifesting', src: '/stickers/quote-manifest.svg', w: 230, h: 76 },
  { id: 'quote-myyear', category: 'quotes', label: '2027 is my year', src: '/stickers/quote-myyear.svg', w: 240, h: 76 },
  { id: 'quote-selfcare', category: 'quotes', label: 'kendime iyi bak', src: '/stickers/quote-selfcare.svg', w: 230, h: 76 },
  { id: 'quote-hayal', category: 'quotes', label: 'hayal et & yaşa', src: '/stickers/quote-hayal.svg', w: 230, h: 76 },
  { id: 'quote-romanticize', category: 'quotes', label: 'romanticize your life', src: '/stickers/quote-romanticize.svg', w: 256, h: 76 },
  { id: 'quote-newbeginnings', category: 'quotes', label: 'yeni başlangıçlar', src: '/stickers/quote-newbeginnings.svg', w: 248, h: 76 },
]
