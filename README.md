# Kampüs Etkinlikleri — Sprint 11

**Öğrenci:** Işıkhan IŞIK  
**Öğrenci numarası:** 2416501044  
**Canlı adres:** https://isikhanisik-frontend.vercel.app/

## Proje

Kampüs etkinliklerini listeleyen, arayan, detaylarını gösteren ve yönetim panelinden ekleme/güncelleme/silme işlemlerini yapan React + TypeScript tek sayfalı uygulaması.

Sprint 7'de ayrı Express backend, Sprint 8'de MongoDB/Mongoose, Sprint 9'da CRUD/arama/upcoming ve Sprint 10'da bcrypt/JWT/sahiplik eklendi. Sprint 11'de frontend tek ortak Axios istemcisiyle API'ye bağlandı; sahte veriler kaldırıldı. Kayıt, giriş, kalıcı oturum ve etkinlik işlemleri artık arayüzden çalışır. API tarihleri `GG-AA-YYYY`, tarih kutuları `YYYY-AA-GG` kullanır; dönüşüm frontend'de yapılır.

## Kurulum ve çalıştırma

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

`.env` zaten varsa üzerine kopyalamayın. `frontend/.env` içinde `VITE_API_BASE_URL=http://localhost:3000` olmalı; kodda yedek API adresi yoktur. Backend de açıkken frontend'i `http://localhost:5173` adresinde açın. Ortam ayarı değişince Vite'ı yeniden başlatın.

Üretim derlemesi ve yerel önizleme:

```bash
npm run build
npm run preview
```

### Backend

Repo kökünden ayrı bir terminalde:

```bash
cd backend
npm install
cp .env.example .env
```

`.env` içindeki `MONGODB_URI` değerini ayarlayın; `JWT_SECRET` için rastgele bir değer üretip aynı dosyaya ekleyin:

```bash
node --input-type=module -e 'import { randomBytes } from "node:crypto"; console.log(randomBytes(48).toString("hex"))'
```

Ardından yalnızca sıfırlanabilir geliştirme/test veritabanında:

```bash
npm run seed
npm run dev
```

Node.js 22 veya üstü kullanılmalıdır. `.env` zaten varsa üzerine kopyalamayın. `JWT_SECRET` boşsa sunucu başlamaz; `JWT_EXPIRES_IN=1h` token süresini ayarlar. `backend/.env` içinde `CORS_ORIGIN=http://localhost:5173` olmalıdır. **`npm run seed` tüm etkinlikleri ve kullanıcıları siler**, hash parolalı bir seed kullanıcısı ve ona ait altı etkinlik ekler. Mevcut Sprint 10 verisi hazırsa seed'i tekrarlamak gerekmez. API `http://localhost:3000` adresindedir; frontend ve backend iki ayrı terminalde açık kalmalıdır.

CORS adresi frontend adresiyle harfi harfine aynı olmalıdır: sonunda `/` olmaz; `localhost` ile `127.0.0.1` farklı origin'lerdir. Vite 5174 gibi başka porta geçtiyse `CORS_ORIGIN` değerini güncelleyip backend'i yeniden başlatın. CORS ayarı yoksa tarayıcıya açık erişim verilmez.

Tarayıcıda `http://localhost:3000/health` ve `http://localhost:3000/events` adresleri kontrol edilebilir. Backend'de ana sayfa tanımlı değildir; `http://localhost:3000/` adresinin JSON 404 yanıtı vermesi normaldir.

API sözleşmesi, ortam ayarları ve test adımları: [backend/README.md](backend/README.md). Yerel Sprint 10 Postman koleksiyonu: [backend/requests/kampus-api.json](backend/requests/kampus-api.json) (37 istek, 128 assertion). Gerçek Newman sonuç özeti: [backend/requests/sprint-10-run-results.json](backend/requests/sprint-10-run-results.json). `backend/` içinde `npm test` 21 testi, `npx --yes newman run requests/kampus-api.json` yerel koleksiyonu çalıştırır.

Sprint 8'den kalan tarih metinleri model değişince otomatik dönüştürülmez. Örnek verileri yenilemek için seed kullanılabilir; mevcut kayıtları korumak istiyorsanız önce yedekleyin ve veri dönüşümünü ayrıca planlayın.

Sprint 9 kayıtlarına da otomatik `owner` atanmaz. Sahipsiz kayıtları korumak için ayrıca sahiplik dönüşümü gerekir. GET rotaları açıktır; POST token, PATCH/DELETE token ve sahiplik ister. Auth endpoint'leri: `/auth/register`, `/auth/login`, `/auth/me`.

## Frontend route listesi (10 adres)

| Adres | Sayfa |
|---|---|
| `/` | HomePage |
| `/events` | EventsPage |
| `/events/:id` | EventDetailPage |
| `/login` | LoginPage |
| `/register` | RegisterPage |
| `/forgot-password` | ForgotPasswordPage |
| `/admin` | AdminPage |
| `/admin/new` | AddEventPage |
| `/admin/:id/edit` | EditEventPage |
| `*` | NotFoundPage |

Detay ve düzenleme sayfaları URL'deki kimlikle API'den ayrı istek yapar. Bulunamayan etkinlik için hata mesajı gösterilir. `/admin`, `/admin/new`, `/admin/:id/edit` giriş ister; oturum kontrolü bitmeden yönlendirme yapılmaz. Menüde `NavLink`, sayfa içi bağlantılarda `Link` kullanılır. Mevcut Vercel rewrite kuralı korunmuştur.

## Klasör yapısı

```text
frontend/src/
  components/
    layout/       Header, Navigation, Footer, SiteLayout
    events/       EventCard, EventList, EventFilter, EventDetail
    forms/        EventForm
    ProtectedRoute.tsx
  api/            client.ts, event-service.ts, auth-service.ts
  context/        EventsContext, AuthContext
  hooks/          useEvent.ts
  pages/          HomePage, EventsPage, EventDetailPage, AddEventPage,
                  EditEventPage, AdminPage, LoginPage, RegisterPage,
                  ForgotPasswordPage, NotFoundPage
  types/          campus-event.ts, user.ts
  utils/          format-date.ts, validate-event.ts
  App.tsx
  App.css
  main.tsx
```

Backend dosyaları:

```text
backend/
  src/
    app.js
    server.js
    seed.js
    config/database.js
    models/event-model.js
    models/user-model.js
    routes/event-routes.js
    routes/auth-routes.js
    controllers/event-controller.js
    controllers/auth-controller.js
    middleware/auth.js
    data/seed-events.js
    utils/date.js
  requests/kampus-api.json
  requests/run-results.json
  requests/sprint-10-run-results.json
  test/date.test.js
  test/auth.test.js
  .env.example
  .gitignore
  package.json
  package-lock.json
  README.md
```

## State ve Context

`EventsProvider` listeyi API'den yükler; `loading`/`error` durumlarını paylaşır. Ekleme/güncelleme/silme önce API'yi bekler, sonra state'i değiştirir; yeni kayıt için backend yanıtındaki `_id` ve `owner` kullanılır. Yönetim listesi F5 gerektirmez. Arama ve kategori API parametreleridir; tarayıcıda filtrelenmez. Ana sayfa `/events/upcoming` kullanır.

`AuthProvider`, kullanıcıyı ve oturum kontrolünü paylaşır. Token localStorage'da `kampus-token` anahtarıyla tutulur; parola saklanmaz. Yenilemede `/auth/me` çağrılır; 401'de token temizlenir, ağ hatasında silinmez. Çıkış token'ı/kullanıcıyı temizleyip ana sayfaya döner. Kayıtlar MongoDB'de kalıcıdır.

## Formlar ve doğrulama

- Etkinlik formu controlled formdur: her alan `value` ve `onChange` ile tek `EventFormData` state nesnesine bağlıdır. `handleChange`, alanın `name` değerini kullanarak ilgili özelliği günceller.
- `validateEvent()` alan kurallarını kontrol eder: etkinlik adı en az 3 karakter, kategori seçilmiş, tarih/saat/yer boş değil, kontenjan 1–1000 arasında tam sayı, açıklama en az 10 karakter olmalıdır.
- Gönderimde doğrulama yapılır; API yanıtı beklenirken düğme kilitlenir. Çift gönderim engellenir; hatada alanlar korunur ve formun üstünde `role="alert"` mesajı gösterilir.
- Ekleme ve güncelleme aynı `EventForm` bileşenini kullanır; başlangıç verisi farklıdır. Güncelleme route'u URL'deki etkinlik kimliğini bulur.
- Giriş ve kayıt gerçek API'ye bağlıdır. Kayıt sonrası giriş sayfasına, giriş sonrası yönetime geçilir. Yanlış giriş ve mükerrer email için Türkçe mesaj gösterilir. Şifremi unuttum önceki demo olarak korunmuştur; e-posta göndermez.

## Yönetim ve mobil görünüm

`/admin` tablosunda Düzenle/Sil yalnızca `event.owner === user._id` ise görünür. Başkasının düzenleme adresi elle yazılsa da form açılmaz. Silme onaylıdır; API başarısızsa satır korunur. Dar ekranlarda tablo kart görünümüne dönüşür.

## Vercel ayarları

- Root Directory: `frontend`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- `frontend/vercel.json`, `/events/...` ve diğer alt adreslerin doğrudan açılabilmesi için `/index.html` rewrite kuralını içerir.

Sprint 11 yerel full-stack çalışma içindir; canlı backend yayını kapsam dışıdır. Vercel'de yeni sürümü API'yle kullanmak için ayrıca erişilebilir HTTPS backend ve build sırasında `VITE_API_BASE_URL` gerekir. Yerel `.env` Git'e gönderilmez; sahte veriye geri dönüş yoktur.

## Sprint 11 testleri

```bash
cd backend
npm test
```

Backend'de 21 test. Tarayıcı testleri için iki klasörün bağımlılıkları kurulmuş olmalıdır:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
npm run build
```

Tarayıcı testlerini repo kökünden değil `frontend/` içinde çalıştırın. Komut, 4317/4318 portlarında test sunucularını ve geçici MongoDB'yi açar; seed yalnızca bu geçici veritabanında çalışır. Yerel `.env` secret'ları kullanılmaz; Atlas verileri değişmez. 12 Chromium senaryosu oturum, sahiplik, hatalar, CRUD, CORS, arama ve mobil görünümü kapsar. İlk çalıştırmada tarayıcı/MongoDB indirmeleri gerekebilir.

Gerçek test özeti: [frontend/test/sprint-11-results.json](frontend/test/sprint-11-results.json). Ayrıntılı test çıktıları Git dışında tutulur. Arayüzden elle kontrol adımları: [frontend/README.md](frontend/README.md).

## Frontend kontrol listesi (Sprint 6)

1. Tüm linkler çalışıyor.
2. 10 route tanımlı.
3. Klasör ve dosya yapısı yönergeye uygun.
4. Context kullanılıyor ve gerekli tüm sayfalara bağlandı.
5. Ekleme, güncelleme ve silme öncesi/sonrası ekran davranışı doğru.
6. Arama ve kategori filtreleme çalışıyor.
7. Form doğrulaması ve alan altı hata mesajları çalışıyor.
8. Vercel'de `isimsoyisim-frontend.vercel.app` biçiminde canlı adres ayarlanmalı (mevcut canlı URL proje ayarlarında ayrıca kontrol edilmeli).
9. Son çalışma GitHub'a gönderilmeli.
10. README, canlı URL ve route listesini içeriyor.
11. Mobil görünüm kontrol edilmeli.
12. CSS bozulması olmamalı.
13. Etkinlik ekleme, giriş, kayıt ve şifremi unuttum formları doğrulanmalı.

## Sprint 11 teslim kontrolü

- Backend ayrı `backend/` klasöründe; route, controller ve veri dosyaları ayrıldı.
- PORT, MONGODB_URI, JWT_SECRET ve JWT_EXPIRES_IN ortam değişkenlerinden okunuyor; `.env.example` mevcut.
- `.env` ve `node_modules/` Git dışında tutulmalı.
- `/health` yanıtında öğrenci numarası `2416501044`.
- Seed verisinde özgün başlık, yer ve açıklamaları olan altı etkinlik var; MongoDB `_id` kimliklerini üretir.
- GET liste ve detay istekleri 200, bulunamayan etkinlik 404 döndürüyor.
- Register 201, tekrar email 409, eksik alan/kısa parola 400 döndürüyor; parolalar bcrypt hash olarak saklanıyor.
- Login `{ token, user }` döndürüyor; yanlış parola ve olmayan email aynı mesajla 401 alıyor.
- `/auth/me` geçerli token ile 200; eksik, bozuk, Bearer'sız, süresi dolmuş veya farklı imzalı token ile 401 döndürüyor.
- POST/PATCH/DELETE token istiyor; owner body'den değil token'dan geliyor.
- Başkasının etkinliğini PATCH/DELETE yapmak 403; sahibinin işlemleri 200/204.
- PATCH yalnızca gönderilen düzenlenebilir alanları değiştirir; boş gövde, korunan alan ve hatalı veri 400 döndürür.
- DELETE başarılıysa gövdesiz 204, tekrar silmede 404 döndürür.
- `search` başlıkta harf duyarsız arar; kategoriyle birlikte kullanılabilir.
- `/events/upcoming` bugün ve sonrasını UTC'ye göre filtreler; tarih ve saate göre sıralar.
- REST sözleşmesi backend README'sinde; yerel Sprint 10 koleksiyonu ve güvenli test sonuç özeti mevcut.
- Seed iki kez çalıştırıldığında bir seed kullanıcısı ve altı etkinlik kalmalı; POST kaydı sunucu yeniden başlatıldığında korunmalı.
- Temiz kopyada ortam ayarlarından sonra install → seed → dev çalışmalı.
- Git geçmişinde gerçek Atlas bağlantı adresi, parola veya JWT secret bulunmamalı; kodda yedek secret olmamalı.
- Liste/detay API'den, ana sayfa `/events/upcoming` üzerinden gelir; sahte veri klasörü kaldırılmıştır.
- Yükleniyor, boş sonuç, hata ve bulunamadı durumları görünür.
- Kayıt/giriş gerçek; oturum yenilemede korunur, çıkışta token silinir.
- Form alanı kimlikleri ve önceki sayfa adresleri korunmuştur.
- Frontend istekleri tek Axios istemcisindedir; API adresi yalnızca `VITE_API_BASE_URL` üzerinden gelir.
- Backend yalnızca `CORS_ORIGIN` için tarayıcı erişimine izin verir.
- Her iki `.env` Git dışında; `.env.example` dosyaları mevcuttur.
- Push öncesinde testler çalıştırılmalı ve gönderilen kod çalışan kodla aynı olmalı. PDF'ye göre GitHub'a push yeterlidir.

> Not: Kimlik ve yetkinin asıl kontrolü backend'dedir. Arayüzde düğme gizlemek tek başına güvenlik sağlamaz. Parola sıfırlama ve e-posta gönderimi uygulanmamıştır.
