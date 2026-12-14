# Zaman Kapsülü · 2027 Vision Board (MVP)

2027 hayallerini sanal bir vizyon panosunda tasarlayıp dilek listesi ekleyebileceğin ve **31 Aralık 2027** tarihine kadar kilitleyebileceğin mobil uyumlu web uygulaması.

Kilitlenen panolar açılış tarihine kadar (RLS + veritabanı tetikleyicisi + RPC düzeyinde) gizlenir; kullanıcıya yalnızca canlı geri sayım ekranı ve sosyal medyada paylaşabileceği **9:16 bulanıklaştırılmış "Kilitli Pano" Instagram Story kartı** sunulur.

## Kurulum Adımları

### 1. Paketleri Yükle
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarla
`.env.example` dosyasını `.env` olarak kopyalayıp kendi anahtarlarını gir:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
VITE_UNSPLASH_ACCESS_KEY=your-unsplash-access-key
```

### 3. Supabase Veritabanı ve Storage Kurulumu
1. Supabase Dashboard > **SQL Editor** ekranını aç.
2. `supabase/schema.sql` dosyasının tüm içeriğini yapıştırıp **Run** butonuna tıkla.
   - `boards` ve `wishes` tabloları, RLS politikaları, kilit koruma tetikleyicisi (`enforce_board_lock`), güvenli okuma fonksiyonu (`get_my_board`) ve `board-images` Storage bucket'ı otomatik oluşturulur.
3. Google ile giriş için Supabase Dashboard > **Authentication > Providers > Google** bölümünü aktif et.

### 4. Çalıştır
```bash
npm run dev
```
