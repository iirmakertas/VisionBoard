// Uygulama genelindeki sabitler

export const UNLOCK_DATE_ISO = '2027-12-31T00:00:00Z'
export const UNLOCK_DATE = new Date(UNLOCK_DATE_ISO)
export const UNLOCK_LABEL = '31 Aralık 2027'

// Prod ortamında 10 sn Demo Kilidini gizlemek isterseniz .env / Vercel içinde VITE_ENABLE_DEMO_LOCK=false yapabilirsiniz
export const ENABLE_DEMO_LOCK = import.meta.env.VITE_ENABLE_DEMO_LOCK !== 'false'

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
  { id: 'aura-y2k', label: 'Pastel Aura', preview: 'linear-gradient(135deg,#fde2ef 0%,#e5ddff 50%,#d8ecff 100%)' },
  { id: 'dot-grid', label: 'Noktalı Defter', preview: '#fcfbff' },
  { id: 'grid', label: 'Kareli Defter', preview: '#faf8ff' },
  { id: 'pastel-rose', label: 'Toz Pembe', preview: '#fde4ef' },
  { id: 'pastel-lilac', label: 'Pastel Lila', preview: '#ebe2ff' },
  { id: 'pastel-sky', label: 'Bebek Mavisi', preview: '#dceeff' },
  { id: 'pastel-butter', label: 'Tereyağı Sarısı', preview: '#fef5d4' },
  { id: 'pastel-sage', label: 'Mint Yeşili', preview: '#e2f2ea' },
  { id: 'paper', label: 'İnci Beyaz', preview: '#faf7f5' },
  { id: 'linen', label: 'Yumuşak Keten', preview: '#f3eef8' },
]

export const FONTS = [
  { id: 'Instrument Serif', label: 'Zarif İtalik' },
  { id: 'Playfair Display', label: 'Klasik Serif' },
  { id: 'Quicksand', label: 'Yumuşak Modern' },
  { id: 'Plus Jakarta Sans', label: 'Sade Modern' },
  { id: 'Caveat', label: 'El Yazısı' },
  { id: 'Reenie Beanie', label: 'İnce Not' },
  { id: 'Dancing Script', label: 'Kaligrafi' },
  { id: 'Courier Prime', label: 'Daktilo' },
]

export const TEXT_COLORS = [
  '#2a2438',
  '#cb598b',
  '#7a62b8',
  '#4f8dce',
  '#ffffff',
  '#e374a4',
  '#5c9c84',
  '#8c7b9e',
]

export const STICKER_CATEGORIES = [
  { id: 'all', label: 'Tümü' },
  { id: 'animals', label: '🐾 Tatlı Hayvanlar' },
  { id: 'y2k', label: '🎀 Kurdele & Estetik' },
  { id: 'sparkles', label: '✦ Gümüş & Işıltı' },
  { id: 'badges', label: '✧ Rozet & Sözler' },
  { id: 'tapes', label: 'Bant & İğne' },
  { id: 'lifestyle', label: 'Kahve & Yaşam' },
  { id: 'nature', label: 'Doğa & Çiçek' },
]

export const STICKERS = [
  // Tatlı Hayvanlar (10)
  { id: 'cat-ribbon', category: 'animals', label: 'Kurdeleli Kedi', src: '/stickers/cat-ribbon.svg', w: 130, h: 135 },
  { id: 'cat-sleeping', category: 'animals', label: 'Uyuyan Yavru Kedi', src: '/stickers/cat-sleeping.svg', w: 145, h: 115 },
  { id: 'cat-paw', category: 'animals', label: 'Kedi Patisi', src: '/stickers/cat-paw.svg', w: 112, h: 112 },
  { id: 'puppy-corgi', category: 'animals', label: 'Tatlı Corgi Yavrusu', src: '/stickers/puppy-corgi.svg', w: 128, h: 128 },
  { id: 'puppy-poodle', category: 'animals', label: 'Fiyonklu Poodle', src: '/stickers/puppy-poodle.svg', w: 132, h: 128 },
  { id: 'bunny', category: 'animals', label: 'Kurdeleli Tavşan', src: '/stickers/bunny.svg', w: 122, h: 142 },
  { id: 'teddy-bear', category: 'animals', label: 'Peluş Ayıcık', src: '/stickers/teddy-bear.svg', w: 124, h: 128 },
  { id: 'swan', category: 'animals', label: 'Taçlı Kuğu', src: '/stickers/swan.svg', w: 135, h: 125 },
  { id: 'butterfly-blue', category: 'animals', label: 'Mavi Kelebek', src: '/stickers/butterfly-blue.svg', w: 122, h: 112 },
  { id: 'butterfly', category: 'animals', label: 'Pembe Kelebek', src: '/stickers/butterfly.svg', w: 118, h: 108 },

  // Kurdele & Estetik (15)
  { id: 'bow-pink', category: 'y2k', label: 'Pembe Saten Fiyonk', src: '/stickers/bow-pink.svg', w: 140, h: 110 },
  { id: 'bow-blue', category: 'y2k', label: 'Mavi Saten Fiyonk', src: '/stickers/bow-blue.svg', w: 140, h: 110 },
  { id: 'bow-cream', category: 'y2k', label: 'Krem Saten Fiyonk', src: '/stickers/bow-cream.svg', w: 140, h: 110 },
  { id: 'bow', category: 'y2k', label: 'Klasik Kurdele', src: '/stickers/bow.svg', w: 130, h: 102 },
  { id: 'angel-wings', category: 'y2k', label: 'Melek Kanatları', src: '/stickers/angel-wings.svg', w: 175, h: 110 },
  { id: 'disco-ball', category: 'y2k', label: 'Gümüş Disko Topu', src: '/stickers/disco-ball.svg', w: 122, h: 132 },
  { id: 'y2k-cd', category: 'y2k', label: 'Parlak CD', src: '/stickers/y2k-cd.svg', w: 120, h: 120 },
  { id: 'headphones', category: 'y2k', label: 'Pembe Kulaklık', src: '/stickers/headphones.svg', w: 126, h: 120 },
  { id: 'digital-cam', category: 'y2k', label: 'Pembe Dijital Kamera', src: '/stickers/digital-cam.svg', w: 132, h: 102 },
  { id: 'lip-gloss', category: 'y2k', label: 'Dudak Parlatıcısı', src: '/stickers/lip-gloss.svg', w: 84, h: 142 },
  { id: 'cherry', category: 'y2k', label: 'Kiraz', src: '/stickers/cherry.svg', w: 115, h: 115 },
  { id: 'aura-heart', category: 'y2k', label: 'Aura Kalp', src: '/stickers/aura-heart.svg', w: 115, h: 105 },
  { id: 'heart', category: 'y2k', label: 'Tatlı Kalp', src: '/stickers/heart.svg', w: 106, h: 96 },
  { id: 'vinyl', category: 'y2k', label: 'Plak', src: '/stickers/vinyl.svg', w: 115, h: 115 },
  { id: 'moon', category: 'y2k', label: 'Hilal Ay', src: '/stickers/moon.svg', w: 105, h: 105 },

  // Krom & Işıltılar (8)
  { id: 'chrome-star', category: 'sparkles', label: 'Gümüş Krom Yıldız', src: '/stickers/chrome-star.svg', w: 116, h: 116 },
  { id: 'chrome-heart', category: 'sparkles', label: '3D Krom Kalp', src: '/stickers/chrome-heart.svg', w: 116, h: 106 },
  { id: 'sparkle', category: 'sparkles', label: 'Yıldız Parıltısı', src: '/stickers/sparkle.svg', w: 96, h: 96 },
  { id: 'glitter', category: 'sparkles', label: 'Işıltı Kümesi', src: '/stickers/glitter.svg', w: 115, h: 115 },
  { id: 'star', category: 'sparkles', label: 'Parlak Yıldız', src: '/stickers/star.svg', w: 105, h: 105 },
  { id: 'shooting-star', category: 'sparkles', label: 'Kayan Yıldız', src: '/stickers/shooting-star.svg', w: 145, h: 88 },
  { id: 'diamond', category: 'sparkles', label: 'Kristal Elmas', src: '/stickers/diamond.svg', w: 105, h: 105 },
  { id: 'evil-eye', category: 'sparkles', label: 'Şans Gözü', src: '/stickers/evil-eye.svg', w: 116, h: 88 },

  // Rozetler & El Yazısı Sözler (13)
  { id: 'badge-2027-chrome', category: 'badges', label: '✦ 2027 ✦ Aura Rozet', src: '/stickers/badge-2027-chrome.svg', w: 230, h: 102 },
  { id: 'badge-angel', category: 'badges', label: 'Melek Enerjisi Rozeti', src: '/stickers/badge-angel.svg', w: 230, h: 84 },
  { id: 'badge-lucky', category: 'badges', label: 'Şanslı Yılım Rozeti', src: '/stickers/badge-lucky.svg', w: 134, h: 134 },
  { id: 'badge-dream', category: 'badges', label: 'Büyük Hayal Et Rozeti', src: '/stickers/badge-dream.svg', w: 164, h: 80 },
  { id: 'badge-glowup', category: 'badges', label: 'Yenilenme Rozeti', src: '/stickers/badge-glowup.svg', w: 164, h: 80 },
  { id: '2027', category: 'badges', label: '2027 Klasik Rozet', src: '/stickers/2027.svg', w: 225, h: 102 },
  { id: 'crown', category: 'badges', label: 'Prenses Tacı', src: '/stickers/crown.svg', w: 124, h: 96 },
  { id: 'quote-manifest', category: 'badges', label: 'Dilek Etiketi ✦', src: '/stickers/quote-manifest.svg', w: 230, h: 76 },
  { id: 'quote-myyear', category: 'badges', label: '2027 Benim Yılım', src: '/stickers/quote-myyear.svg', w: 240, h: 76 },
  { id: 'quote-selfcare', category: 'badges', label: 'Kendime İyi Bak ♡', src: '/stickers/quote-selfcare.svg', w: 230, h: 76 },
  { id: 'quote-hayal', category: 'badges', label: 'Hayal Et & Yaşa', src: '/stickers/quote-hayal.svg', w: 230, h: 76 },
  { id: 'quote-romanticize', category: 'badges', label: 'Hayatı Güzelleştir', src: '/stickers/quote-romanticize.svg', w: 256, h: 76 },
  { id: 'quote-newbeginnings', category: 'badges', label: 'Yeni Başlangıçlar', src: '/stickers/quote-newbeginnings.svg', w: 248, h: 76 },

  // Bantlar & İğneler (9)
  { id: 'washi-lilac', category: 'tapes', label: 'Lila Yıldızlı Bant', src: '/stickers/washi-lilac.svg', w: 210, h: 56 },
  { id: 'washi-rose', category: 'tapes', label: 'Pembe Kağıt Bant', src: '/stickers/washi-rose.svg', w: 210, h: 56 },
  { id: 'washi-sage', category: 'tapes', label: 'Mint Kağıt Bant', src: '/stickers/washi-sage.svg', w: 210, h: 56 },
  { id: 'washi-gold', category: 'tapes', label: 'Işıltılı Bant', src: '/stickers/washi-gold.svg', w: 210, h: 56 },
  { id: 'washi-dots', category: 'tapes', label: 'Puantiyeli Bant', src: '/stickers/washi-dots.svg', w: 210, h: 56 },
  { id: 'washi-plaid', category: 'tapes', label: 'Ekose Bant', src: '/stickers/washi-plaid.svg', w: 210, h: 56 },
  { id: 'pin-gold', category: 'tapes', label: 'İnci İğne', src: '/stickers/pin-gold.svg', w: 58, h: 68 },
  { id: 'pin-red', category: 'tapes', label: 'Pembe İğne', src: '/stickers/pin-red.svg', w: 58, h: 68 },
  { id: 'paperclip', category: 'tapes', label: 'Metalik Ataç', src: '/stickers/paperclip.svg', w: 64, h: 120 },

  // Kahve & Yaşam Tarzı (6)
  { id: 'coffee', category: 'lifestyle', label: 'Buzlu Kahve', src: '/stickers/coffee.svg', w: 96, h: 134 },
  { id: 'croissant', category: 'lifestyle', label: 'Kruvasan', src: '/stickers/croissant.svg', w: 124, h: 86 },
  { id: 'books', category: 'lifestyle', label: 'Kitap Yığını', src: '/stickers/books.svg', w: 124, h: 104 },
  { id: 'camera', category: 'lifestyle', label: 'Retro Kamera', src: '/stickers/camera.svg', w: 124, h: 100 },
  { id: 'plane', category: 'lifestyle', label: 'Uçak', src: '/stickers/plane.svg', w: 120, h: 90 },
  { id: 'passport', category: 'lifestyle', label: 'Seyahat Damgası', src: '/stickers/passport.svg', w: 126, h: 126 },

  // Doğa & Çiçekler (6)
  { id: 'flower', category: 'nature', label: 'Papatya', src: '/stickers/flower.svg', w: 108, h: 108 },
  { id: 'tulip', category: 'nature', label: 'Pembe Lale', src: '/stickers/tulip.svg', w: 96, h: 124 },
  { id: 'leaf', category: 'nature', label: 'Yaprak', src: '/stickers/leaf.svg', w: 104, h: 114 },
  { id: 'sun', category: 'nature', label: 'Gülümseyen Güneş', src: '/stickers/sun.svg', w: 116, h: 116 },
  { id: 'rainbow', category: 'nature', label: 'Pastel Gökkuşağı', src: '/stickers/rainbow.svg', w: 136, h: 96 },
  { id: 'cloud', category: 'nature', label: 'Pofuduk Bulut', src: '/stickers/cloud.svg', w: 134, h: 86 },
]
