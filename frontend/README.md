# Kampüs Etkinlikleri — Sprint 11 Frontend

**Öğrenci:** Işıkhan IŞIK  
**Öğrenci numarası:** 2416501044

React + TypeScript arayüzü, Express API'sini tek ortak Axios istemcisi üzerinden kullanır. Önceki sayfa adresleri, form alanı kimlikleri ve tasarım korunmuştur. Sahte etkinlik verisi yoktur.

## Çalıştırma

```bash
npm install
cp .env.example .env
npm run dev
```

`.env` mevcutsa üzerine kopyalamayın. İçeriği:

```env
VITE_API_BASE_URL=http://localhost:3000
```

Backend başka terminalde açık olmalıdır. Backend `.env` dosyasına `CORS_ORIGIN=http://localhost:5173` ekleyip yeniden başlatın. Frontend'i `http://localhost:5173` üzerinden açın. Başka host veya port kullanacaksanız CORS ayarını da eşleştirin. Env değişince Vite'ı yeniden başlatın.

API adresi kodda sabit değildir; env eksikse açık hata gösterilir ve yedek adrese istek atılmaz. `VITE_` değişkenleri tarayıcıya açıktır; buraya JWT secret veya MongoDB adresi koymayın.

## Akış

- Liste API'den gelir; arama ve kategori `search`/`category` parametreleridir.
- Ana sayfa `/events/upcoming`, detay ve düzenleme `/events/:id` çağırır.
- Veri beklenirken “Yükleniyor…”, boşken “Henüz etkinlik yok.”, hatalarda anlaşılır mesaj görünür.
- Register sonrası giriş sayfasına, login sonrası yönetime geçilir.
- Token localStorage'da `kampus-token` anahtarındadır. Yenilemede `/auth/me` ile kullanıcı yüklenir.
- Oturum kontrolünde 401 token'ı siler. Bağlantı hatası token'ı silmez; korumalı sayfada yeniden deneme sunulur.
- Çıkış kullanıcı/token bilgisini temizler ve ana sayfaya döner.
- Yönetim, ekleme ve düzenleme giriş ister. Düzenle/Sil yalnızca sahibine görünür; başkasının düzenleme formu doğrudan adresle de açılamaz.
- API tarihleri GG-AA-YYYY, tarih kutuları YYYY-AA-GG kullanır. Kapasite API'ye sayı olarak gider; owner gönderilmez.
- Gönderme düğmeleri istek süresince kilitlidir. API hatasında form verisi, silme hatasında tablo satırı korunur.
- Başarılı işlemler backend yanıtıyla state'i günceller; F5 gerekmez.
- Şifremi unuttum eski demo sayfasıdır; e-posta göndermez.

## Tarayıcıdan elle kontrol

1. `/events` sayfasını açın. F12 → Network'te API'den GET `/events` görmelisiniz.
2. Arama yazın ve kategori değiştirin; `search`/`category` parametrelerini kontrol edin.
3. Olmayan kelime arayın: boş mesaj. Network hızını düşürün: “Yükleniyor…”. Backend'i durdurup yenileyin: bağlantı hatası.
4. Bir detay bağlantısını yeni sekmede açın; doğrudan URL'de de kayıt yüklenmeli. Olmayan `_id` için bulunamadı mesajı görünmeli.
5. Çıkış yapmışken `/admin/new` açın; `/login` sayfasına gitmeli.
6. Kullanıcı kaydedin. Aynı email ile tekrar kayıt mesaj vermeli; yanlış parola girişte hata göstermeli.
7. Giriş yapınca adınızı menüde görün. Yönetimde F5 yapın; oturum korunmalı.
8. Yeni etkinlik ekleyin; çift tıklama iki kayıt oluşturmamalı. Yönetimde yenilemeden görünmeli.
9. Kendi kaydınızı düzenleyin ve silin. İptal edilen silme kaydı korumalı; onaylanan silme satırı kaldırmalı.
10. Başka kullanıcıyla girin; önceki kullanıcının kaydında Düzenle/Sil ve detay güncelleme bağlantısı olmamalı. Düzenleme adresini elle açmak form göstermemeli.
11. Çıkışta adınız ve token silinmeli. Application → Local Storage bölümünden kontrol edebilirsiniz; token'ı paylaşmayın.

## Otomatik test

İlk önce `backend/` ve `frontend/` içinde `npm install` yapın. Ardından frontend içinde:

```bash
npx playwright install chromium
npm run test:e2e
npm run build
```

12 Chromium senaryosu gerçek Express API ve geçici MongoDB üzerinde çalışır. Loading/ağ hatası gibi durumlar kontrollü olarak da simüle edilir. Test çalıştırıcısı `.env` veritabanını kullanmaz; rastgele test secret'ı ve geçici URI verir, seed'i yalnızca orada çalıştırır. Test sonunda sunucular ve geçici MongoDB kapanır.

4317/4318 portları test sırasında boş olmalıdır. İlk çalıştırmada MongoDB/tarayıcı indirmeleri için internet gerekir. Linux'ta tarayıcı sistem kütüphanesi hatası varsa Playwright'ın bildirdiği bağımlılıklar ayrıca kurulmalıdır.

Güvenli sonuç özeti `test/sprint-11-results.json` dosyasına gerçek test çıktısından üretilir. Ayrıntılı sonuçlar `test-results/` altında Git dışında tutulur. Test adı/sonucu dışında token veya parola özete yazılmaz.
