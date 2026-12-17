import { isUnsplashConfigured, searchUnsplash } from './unsplash'

/**
 * 2027 Vizyon Panosu estetik Unsplash arama temaları
 */
export const LUCKY_PHOTO_THEMES = [
  { query: 'aesthetic travel', label: 'Estetik Seyahat ✈️' },
  { query: 'cute kitten', label: 'Tatlı Yavru Kedi 🐾' },
  { query: 'iced matcha', label: 'Buzlu Matcha 🍵' },
  { query: 'dreamy sunset', label: 'Rüya Gün Batımı 🌅' },
  { query: 'cozy reading', label: 'Sıcak Okuma Köşesi 📖' },
  { query: 'beach aesthetic', label: 'Sahil Esintisi 🐚' },
  { query: 'pilates wellness', label: 'Pilates & İyi Yaşam 🩰' },
  { query: 'paris streets', label: 'Paris Sokakları 🥐' },
  { query: 'concert lights', label: 'Konser Işıkları ✨' },
  { query: 'flower bouquet', label: 'Çiçek Buketi 🌷' },
  { query: 'dreamy bedroom', label: 'Huzurlu Odam ☁️' },
]

const BACKUP_PHOTO_QUERIES = [
  { query: 'pastel aesthetic', label: 'Pastel Estetik ✦' },
  { query: 'dreamy clouds aesthetic', label: 'Pamuk Bulutlar ☁️' },
  { query: 'cozy cafe aesthetic', label: 'Tatlı Kafe Molası ☕' },
]

/**
 * API anahtarı eksikse, limit dolduysa veya bağlantı kesilirse
 * akışın asla kesilmemesi için seçilmiş yüksek çözünürlüklü Unsplash görselleri
 */
const FALLBACK_CURATED_PHOTOS = [
  {
    id: 'fallback-kitten',
    themeLabel: 'Tatlı Yavru Kedi 🐾',
    url: 'https://images.unsplash.com/photo-1595433707802-6b2626ef1c91?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1595433707802-6b2626ef1c91?auto=format&fit=crop&w=500&q=80',
    width: 1000,
    height: 1250,
    color: '#f8e8f0',
    alt: 'Tatlı yavru kedi',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-matcha',
    themeLabel: 'Buzlu Matcha 🍵',
    url: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=500&q=80',
    width: 1000,
    height: 1250,
    color: '#e5f2e6',
    alt: 'Buzlu matcha latte',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-paris',
    themeLabel: 'Paris Sokakları 🥐',
    url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=500&q=80',
    width: 1200,
    height: 900,
    color: '#e8eef8',
    alt: 'Paris manzarası',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-flowers',
    themeLabel: 'Çiçek Buketi 🌷',
    url: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=500&q=80',
    width: 1000,
    height: 1250,
    color: '#fce4ef',
    alt: 'Pembe çiçek buketi',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-sunset',
    themeLabel: 'Rüya Gün Batımı 🌅',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=500&q=80',
    width: 1200,
    height: 900,
    color: '#fde8d7',
    alt: 'Sahil ve gün batımı',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-reading',
    themeLabel: 'Sıcak Okuma Köşesi 📖',
    url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=500&q=80',
    width: 1080,
    height: 1080,
    color: '#f7efe6',
    alt: 'Kitap ve sıcak okuma molası',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-travel',
    themeLabel: 'Estetik Seyahat ✈️',
    url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=500&q=80',
    width: 1000,
    height: 1250,
    color: '#e6f0fa',
    alt: 'İtalya sahil kasabası',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
  {
    id: 'fallback-bedroom',
    themeLabel: 'Huzurlu Odam ☁️',
    url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=85',
    thumb: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=500&q=80',
    width: 1200,
    height: 900,
    color: '#f5f0fa',
    alt: 'Aydınlık huzurlu yatak odası',
    author: 'Unsplash Koleksiyonu',
    authorUrl: 'https://unsplash.com/?utm_source=zaman_kapsulu&utm_medium=referral',
  },
]

/**
 * En az 40+ sıcak, samimi ve estetik Türkçe 2027 dileği / manifestosu
 */
export const LUCKY_WISHES_2027 = [
  // Seyahat & Keşif
  { category: 'Seyahat & Keşif ✈️', text: '2027’de uzun zamandır görmeyi hayal ettiğim o şehrin sokaklarında kaybolmak' },
  { category: 'Seyahat & Keşif ✈️', text: 'Deniz kenarında gün batımını izleyeceğim unutulmaz bir yaz tatili yaşamak' },
  { category: 'Seyahat & Keşif ✈️', text: 'Pasaportuma veya anı defterime yepyeni rotalar ve güzel hikayeler eklemek' },
  { category: 'Seyahat & Keşif ✈️', text: 'Sevdiklerimle spontane bir hafta sonu kaçamağına çıkıp bol bol fotoğraf çekmek' },
  { category: 'Seyahat & Keşif ✈️', text: 'Sabah kruvasan ve kahve kokusuyla uyanacağım masalsı bir Avrupa seyahati' },
  { category: 'Seyahat & Keşif ✈️', text: 'Daha önce hiç gitmediğim bir yerde yıldızların altında dilek tutmak' },

  // Kariyer, Üretim & Başarı
  { category: 'Kariyer & Başarı 🌟', text: 'Emek verdiğim hedeflerimin tek tek kapılarını açtığı parıltılı bir yıl geçirmek' },
  { category: 'Kariyer & Başarı 🌟', text: 'Yeteneklerime güvendiğim ve kendimle gurur duyacağım büyük bir adım atmak' },
  { category: 'Kariyer & Başarı 🌟', text: 'Hayalimdeki iş, staj veya projede ilham veren insanlarla bir araya gelmek' },
  { category: 'Kariyer & Başarı 🌟', text: 'Ertelediğim o yaratıcı fikri hayata geçirip somutlaştığını görmek' },
  { category: 'Kariyer & Başarı 🌟', text: 'Yeni bir dilde veya beceride özgüvenle kendimi ifade edebilecek seviyeye gelmek' },
  { category: 'Kariyer & Başarı 🌟', text: 'Çalışmalarımın karşılığını fazlasıyla aldığım, üretken ve odaklı bir dönem' },

  // Huzur & İçsel Denge
  { category: 'Huzur & Denge ☁️', text: 'Zihnimi yoran her şeyi geride bırakıp kalbimi hafifleten insanlara yer açmak' },
  { category: 'Huzur & Denge ☁️', text: 'Acele etmeden, anın tadını çıkararak ve kendi ritmimde ilerlediğim bir yıl' },
  { category: 'Huzur & Denge ☁️', text: 'Sabahları güneş ışığıyla huzurla uyanıp güne sevdiğim küçük ritüellerle başlamak' },
  { category: 'Huzur & Denge ☁️', text: 'Kontrol edemediğim şeyleri akışına bırakıp iç huzurumu her şeyin önünde tutmak' },
  { category: 'Huzur & Denge ☁️', text: 'Odamı ve yaşam alanımı bana her baktığımda ilham veren sıcacık bir yuvaya dönüştürmek' },
  { category: 'Huzur & Denge ☁️', text: 'Ekranlardan uzaklaşıp doğada, kitaplarda ve gerçek sohbetlerde dinlenebilmek' },

  // Şans, Bolluk & Bereket
  { category: 'Şans & Bolluk ✨', text: '2027 boyunca doğru zamanda, doğru yerde ve doğru fırsatlarla karşılaşmak' },
  { category: 'Şans & Bolluk ✨', text: 'Kendi kazancımla kendime uzun zamandır istediğim o özel hediyeyi almak' },
  { category: 'Şans & Bolluk ✨', text: 'Maddi ve manevi bolluğun hayatıma zahmetsizce aktığı bereketli bir yıl' },
  { category: 'Şans & Bolluk ✨', text: 'Hiç beklemediğim bir anda yüzümü güldürecek harika bir haber almak' },
  { category: 'Şans & Bolluk ✨', text: 'Birikim hedeflerime keyifle ulaşıp finansal özgürlüğümü güçlendirmek' },
  { category: 'Şans & Bolluk ✨', text: 'Şansın hep benden yana olduğu, kapalı sanılan kapıların kolayca açıldığı bir sene' },

  // Tatlı Tesadüfler, Sevgi & Sosyal Hayat
  { category: 'Tatlı Tesadüfler 🎀', text: 'Kalbimle aynı frekansta atan, beni olduğum gibi seven güzel kalplerle kesişmek' },
  { category: 'Tatlı Tesadüfler 🎀', text: 'En sevdiğim sanatçının konserinde ışıklar altında şarkılara bağıra çağıra eşlik etmek' },
  { category: 'Tatlı Tesadüfler 🎀', text: 'Gözlerimden yaş gelene kadar güldüğüm unutulmaz yaz akşamları biriktirmek' },
  { category: 'Tatlı Tesadüfler 🎀', text: 'Hayatıma neşe, zarafet ve samimiyet katacak yepyeni dostluklar kurmak' },
  { category: 'Tatlı Tesadüfler 🎀', text: 'Sebepsiz yere gelen çiçekler, tatlı mesajlar ve ince düşünülmüş sürprizlerle karşılaşmak' },
  { category: 'Tatlı Tesadüfler 🎀', text: 'Bir sokak kedisiyle veya tatlı bir patili dostla kalbimi ısıtacak anlar paylaşmak' },

  // Kendine İyi Bakma & Öz Şefkat
  { category: 'Kendime İyi Bakma ♡', text: 'Bedenime sevgiyle bakmak; pilates, yürüyüş ve sağlıklı rutinlerle ışıldamak' },
  { category: 'Kendime İyi Bakma ♡', text: 'Kendimi başkalarıyla kıyaslamayı bırakıp kendi hikayemin başrolünü kutlamak' },
  { category: 'Kendime İyi Bakma ♡', text: 'Her ay ruhumu besleyen en az iki güzel kitap okuyup kendime kahve molaları ısmarlamak' },
  { category: 'Kendime İyi Bakma ♡', text: '“Hayır” demeyi öğrenip enerjimi yalnızca bana iyi gelen yerlere saklamak' },
  { category: 'Kendime İyi Bakma ♡', text: 'Aynaya her baktığımda kendime daha şefkatli, daha sevgi dolu gülümsemek' },
  { category: 'Kendime İyi Bakma ♡', text: 'Cildime, uykuma ve ruhuma özen gösterip içten dışa yenilendiğimi hissetmek' },
  { category: 'Kendime İyi Bakma ♡', text: 'Küçük başarılarımı bile görmezden gelmeyip kendimi sık sık ödüllendirmek' },

  // 2027 Özel Manifestolar
  { category: '2027 Manifestosu ✦', text: '31 Aralık 2027 gecesi bu kapsülü açtığımda “İyi ki inanmışım!” diyebilmek' },
  { category: '2027 Manifestosu ✦', text: 'Korkularımın küçüldüğü, cesaretimin ve hayallerimin büyüdüğü sihirli bir yıl' },
  { category: '2027 Manifestosu ✦', text: 'Sıradan günleri bile küçük detaylarla romantize edip her günü özel kılmak' },
  { category: '2027 Manifestosu ✦', text: 'Kalbimden geçen en sessiz dileğin bile en güzel haliyle gerçeğe dönüşmesi' },
  { category: '2027 Manifestosu ✦', text: '2027’nin hayatımda “her şeyin güzelleşmeye başladığı yıl” olarak hatırlanması' },
]

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Arka arkaya aynı dileğin gelmemesi için son seçilenleri hariç tutarak rastgele 2027 dileği seçer
 */
export function pickLuckyWish(excludeTexts = []) {
  const excludeSet = new Set(excludeTexts.map((t) => t.toLowerCase()))
  const pool = LUCKY_WISHES_2027.filter((w) => !excludeSet.has(w.text.toLowerCase()))
  const chosen = pickRandom(pool.length > 0 ? pool : LUCKY_WISHES_2027)
  return {
    type: 'wish',
    category: chosen.category,
    text: chosen.text,
  }
}

/**
 * Görseli önizleme kartında anında net göstermek için önceden yükler (en fazla 1.4 sn bekler)
 */
function preloadImageUrl(src, timeoutMs = 1400) {
  if (!src || typeof Image === 'undefined') return Promise.resolve()
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(resolve, timeoutMs)
    img.onload = () => {
      clearTimeout(timer)
      resolve()
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve()
    }
    img.src = src
  })
}

/**
 * Unsplash üzerinden rastgele estetik tema seçip sürpriz fotoğraf getirir.
 * Hata / limit / bağlantı sorununda yedek sorguyu dener, yine olmazsa küratörlü yedek görsele düşer.
 */
export async function fetchLuckyPhoto(excludeIds = [], signal) {
  const excludeSet = new Set(excludeIds)

  if (isUnsplashConfigured) {
    const primaryTheme = pickRandom(LUCKY_PHOTO_THEMES)
    const randomPage = Math.random() < 0.65 ? 1 : 2

    try {
      const data = await searchUnsplash(primaryTheme.query, randomPage, signal)
      const candidates = (data?.results || []).filter((p) => !excludeSet.has(p.id))
      const pool = candidates.length > 0 ? candidates : data?.results || []
      if (pool.length > 0) {
        const chosen = pickRandom(pool)
        await preloadImageUrl(chosen.thumb || chosen.url)
        return {
          type: 'photo',
          themeLabel: primaryTheme.label,
          photo: chosen,
        }
      }
    } catch (err) {
      if (signal?.aborted) throw err
      // Birincil sorgu hata verirse yedek sorguya geç
    }

    // Yedek Unsplash sorgusu (akış kesilmesin)
    const backupTheme = pickRandom(BACKUP_PHOTO_QUERIES)
    try {
      const backupData = await searchUnsplash(backupTheme.query, 1, signal)
      const candidates = (backupData?.results || []).filter((p) => !excludeSet.has(p.id))
      const pool = candidates.length > 0 ? candidates : backupData?.results || []
      if (pool.length > 0) {
        const chosen = pickRandom(pool)
        await preloadImageUrl(chosen.thumb || chosen.url)
        return {
          type: 'photo',
          themeLabel: backupTheme.label,
          photo: chosen,
        }
      }
    } catch (err) {
      if (signal?.aborted) throw err
      // Yedek sorgu da başarısız olursa küratörlü görsele düş
    }
  }

  // Son güvence: küratörlü yüksek çözünürlüklü estetik görsel havuzu
  const availableFallbacks = FALLBACK_CURATED_PHOTOS.filter((p) => !excludeSet.has(p.id))
  const fallback = pickRandom(
    availableFallbacks.length > 0 ? availableFallbacks : FALLBACK_CURATED_PHOTOS,
  )
  await preloadImageUrl(fallback.thumb || fallback.url)
  return {
    type: 'photo',
    themeLabel: fallback.themeLabel,
    photo: fallback,
  }
}
