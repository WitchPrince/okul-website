# Kampüs Etkinlikleri API — Sprint 11

**Öğrenci:** Işıkhan IŞIK  
**Öğrenci numarası:** 2416501044

Node.js + Express API'si MongoDB/Mongoose, bcryptjs ve JWT kullanır. Okuma herkese açıktır; etkinlik oluşturmak giriş, güncellemek ve silmek sahiplik gerektirir. Sprint 11'de React frontend Axios ile bu API'ye bağlanmıştır. Endpoint sözleşmeleri korunmuştur.

## Kurulum

Node.js 22 veya üstü ve erişilebilir MongoDB gerekir. Repo kökünden:

```bash
cd backend
npm install
cp .env.example .env
```

`.env` zaten varsa üzerine kopyalamayın. `MONGODB_URI` değerini kendi geliştirme veritabanınıza göre ayarlayın. Rastgele bir JWT secret üretin:

```bash
node --input-type=module -e 'import { randomBytes } from "node:crypto"; console.log(randomBytes(48).toString("hex"))'
```

Çıktıyı yalnızca yerel `.env` dosyasındaki `JWT_SECRET` değerine yazın; paylaşmayın veya Git'e eklemeyin.

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/kampus
JWT_SECRET=
JWT_EXPIRES_IN=1h
CORS_ORIGIN=http://localhost:5173
```

Örnekte secret bilerek boştur; kendi rastgele değerinizi yazmadan sunucu başlamaz. Kodda yedek secret yoktur. `JWT_EXPIRES_IN` verilmezse token ömrü `1h`, `PORT` verilmezse port 3000 olur. Ortam değişkenleri dışarıdan da verilebilir.

`CORS_ORIGIN` tarayıcıdan izin verilen tek frontend adresidir; ayar yoksa CORS izni verilmez. Sonunda `/` olmamalı; protokol, host ve port frontend ile eşleşmelidir. `localhost` ve `127.0.0.1` aynı origin değildir. Ortam ayarını değiştirdikten sonra backend'i yeniden başlatın. CORS kimlik doğrulama değildir; terminal/Postman erişimini engellemez.

Yalnızca sıfırlanabilir geliştirme/test veritabanında:

```bash
npm run seed
npm run dev
```

**Seed bütün etkinlikleri VE kullanıcıları siler.** Hash'lenmiş rastgele parolası olan bir seed kullanıcısı ve ona ait altı örnek etkinlik ekler. Parola paylaşılmaz; testler için `/auth/register` ile kendi kullanıcınızı oluşturun. Seed sunucu başlangıcında otomatik çalışmaz; her çalıştırmada kimlikler değişir.

Sprint 9 kayıtlarına otomatik `owner` atanmaz. Mevcut kayıtları koruyacaksanız seed yerine yedekli ve ayrıca planlanmış bir sahiplik dönüşümü gerekir. Sahipsiz eski kayıtlara yazma izni verilmez. Sprint 8'in metin tarihleri de otomatik Date'e dönüşmez.

`npm run dev` dosyaları izler; izleme olmadan `npm start` kullanılabilir. MongoDB bağlantısı ve kullanıcı email indeksi hazır olduktan sonra sunucu dinlemeye başlar. `/` tanımlı değildir; JSON 404 normaldir.

### Atlas bağlantısı

Atlas'ta cluster aktif olmalı; Database Access kullanıcısı ve Network Access altında mevcut IP izni bulunmalıdır. Ağ/IP değişirse izni güncelleyin. Paroladaki özel karakterleri bağlantı adresinde URL biçiminde kodlayın. Gerçek bağlantı adresi yalnızca `.env` içinde tutulur. TLS veya sunucu seçimi hatasında önce IP izni, cluster durumu ve VPN/ağ erişimini kontrol edin.

## Auth sözleşmesi

Her hata `{ "error": { "message": "..." } }` biçimindedir. Hiçbir yanıtta `passwordHash` bulunmaz.

### POST /auth/register

```json
{
  "name": "Ayşe",
  "email": "ayse@example.com",
  "password": "<kendi-test-parolanız>"
}
```

201 yanıtı: `{ "_id": "...", "name": "Ayşe", "email": "ayse@example.com" }`.

- Eksik/boş alan veya yanlış alan türü → 400.
- Parola en az 6 karakter olmalıdır. bcrypt'in kesme sınırı nedeniyle 72 UTF-8 baytını aşan parolalar reddedilir; parola trim edilmez.
- Email trim edilir ve küçük harfe çevrilir.
- Aynı email, eşzamanlı kayıt denemelerinde de → 409.
- Parola bcrypt maliyeti 10 ile hash olarak saklanır.

### POST /auth/login

Gövde: `{ "email": "ayse@example.com", "password": "<kendi-test-parolanız>" }`.

200 yanıtı:

```json
{
  "token": "<JWT>",
  "user": { "_id": "...", "name": "Ayşe", "email": "ayse@example.com" }
}
```

Olmayan email ve yanlış parola aynı 401 yanıtını verir: `Invalid email or password`. JWT, HS256 ile imzalanır; kullanıcı kimliği `sub` içinde, süre `exp` içindedir. Payload parola veya hash içermez.

### GET /auth/me

İstek başlığı:

```text
Authorization: Bearer <JWT>
```

200 ile `_id`, `name`, `email` döndürür. Token yoksa, bozuksa, Bearer öneki yoksa, farklı secret ile imzalanmışsa veya süresi dolmuşsa → 401. Kullanıcı silinmişse `/me` yine 401 verir. Token `decode` ile değil `verify` ile denetlenir.

## Etkinlik sözleşmesi

| Method | Endpoint | Erişim | Başarılı |
|---|---|---|---|
| GET | `/health` | Herkes | 200 |
| GET | `/events` | Herkes | 200 |
| GET | `/events?search=...&category=...` | Herkes | 200 |
| GET | `/events/upcoming` | Herkes | 200 |
| GET | `/events/:id` | Herkes | 200 |
| POST | `/events` | Bearer token | 201 |
| PATCH | `/events/:id` | Bearer token + sahibi | 200 |
| DELETE | `/events/:id` | Bearer token + sahibi | 204, boş gövde |

`/health` yanıtında `status: "ok"`, ISO `time` ve `student: "2416501044"` bulunur.

Liste tarihe göre artan sıralanır. `search` yalnızca başlıkta harf duyarsız ve regex karakterlerini normal metin kabul ederek arar; `category` birebir eşleşir. İkisi birlikte kullanılabilir; dizi/tekrarlı sorgu değerleri 400 alır. Eşleşme yoksa 200 ve boş dizi döner.

`/events/upcoming` bugünün UTC başlangıcını dahil eder; tarih ve `time` artan sıralanır. `time` için `HH:mm` kullanın. Bu rota `/:id` rotasından önce tanımlıdır.

### Model ve oluşturma

| Alan | Kural |
|---|---|
| `title` | Zorunlu; trim; 3–100 karakter |
| `category` | Zorunlu; Seminer, Atölye, Söyleşi, Yarışma |
| `date` | Zorunlu; API'de GG-AA-YYYY, MongoDB'de Date |
| `capacity` | Sayı; en az 0; varsayılan 0 |
| `time` | Metin; varsayılan boş metin |
| `location` | Trim; varsayılan boş metin |
| `description` | Trim; en fazla 500 karakter; varsayılan boş metin |
| `owner` | Zorunlu User ObjectId; sunucu token'dan belirler |

Token ile `POST /events` gövdesi:

```json
{
  "title": "Kampüs İçin Mini API Atölyesi",
  "category": "Atölye",
  "date": "20-12-2026",
  "time": "13:00",
  "location": "Yazılım Kulübü Odası",
  "description": "Birlikte küçük bir etkinlik API'si hazırlayacağız.",
  "capacity": 24
}
```

201 ile kayıt döner. Body'deki `owner`, `_id` ve zaman damgaları kullanılmaz. `owner` kullanıcı kimliği olarak döner, populate edilmez. `_id`, `createdAt`, `updatedAt` otomatik üretilir. `2026-12-20`, `31-02-2026` gibi tarihler 400 alır. Tarihler UTC gece yarısı saklanır; zaman damgaları ISO biçiminde kalır.

### Güncelleme ve silme

`PATCH /events/<_id>` örneği: `{ "capacity": 55, "date": "25-12-2026" }`.

Önce token, sonra etkinliğin varlığı, ardından sahiplik kontrol edilir. Giriş yapmış kullanıcı için olmayan/geçersiz kimlik → 404; başkasının etkinliği → 403. Sahibi için gönderilmeyen alanlar korunur; schema doğrulaması ve trim çalışır.

Boş PATCH gövdesi → 400 `Body is empty`. `_id`, `createdAt`, `updatedAt`, `__v`, `owner` değiştirilemez; bilinmeyen alanlar ve `$set`/`$unset` gibi istemci operatörleri de 400 alır.

DELETE başarılıysa 204 ve tamamen boş gövde döner. Geçerli token ile tekrar silme veya silinen kaydı GET ile isteme → 404. Token'sız POST/PATCH/DELETE → 401.

Bozuk JSON → 400; bilinmeyen rota → 404; beklenmeyen hata → 500 `Server error`. Gizli bağlantı bilgileri istemciye gönderilmez.

## Testler

```bash
npm test
```

21 test; geçici `mongodb-memory-server` kullanır, Atlas'a ve `.env` dosyasına dokunmaz. İlk çalıştırmada MongoDB test ikilisi indirilebileceği için internet gerekir. Auth, bcrypt, token çeşitleri, sahiplik, seed tekrarı ve Sprint 9 GET/tarih regresyonlarını kapsar.

Yalnızca veritabanı gerektirmeyen tarih/model testleri: `npm run test:unit`.

### Postman / Newman

`requests/kampus-api.json`, PDF'ye göre hazırlanmış **yerel Sprint 10 koleksiyonudur**, resmî koleksiyon değildir. Backend açıkken, global kurulum veya sudo gerekmeden:

```bash
npx --yes newman run requests/kampus-api.json
```

Beklenen: **37 istek, 128 assertion, 0 hata**. Postman'de dosyayı içe aktarıp Run collection ile sırayla çalıştırabilirsiniz. Farklı port için Newman'e `--env-var baseUrl=http://localhost:3001` ekleyin.

Her çalıştırmada rastgele email/parolalı A ve B test kullanıcıları kaydedilir; token'lar collection değişkenlerine otomatik alınır. B'nin PATCH/DELETE isteği 403, A'nınki 200/204 alır. Test etkinliği sonunda silinir, **iki test kullanıcısı veritabanında kalır**. Koleksiyonu yalnızca test veritabanında çalıştırın; seed kullanıcıları da sileceği için temizlikte dikkat edin.

`requests/sprint-10-run-results.json`, temiz geçici kopyada `npm ci --ignore-scripts` → seed → dev akışı üzerinden alınan gerçek Newman çalışmasının özetidir. Token, başlık, parola ve runtime değişkenleri özellikle dahil edilmemiştir; tam Newman export'u değildir. `requests/run-results.json`, önceki Sprint 9 sonucu olarak korunmuştur.

Önceki `https://webdersi.vercel.app/test.json` adresi son kontrolde Sprint 9 koleksiyonunu sunuyordu. Sprint 10 resmî koleksiyonu yayımlandığında onu ayrıca çalıştırın. Eski koleksiyonun token'sız yazma testlerinin Sprint 10'da geçmesi beklenmez.

Postman koleksiyonu veya tam Newman sonuçlarını paylaşırken kayıt parolalarını ve token'ları temizleyin. Özellikle mevcut collection değişkenlerini dolu olarak export edip Git'e eklemeyin.

### Elle kontrol

1. A ve B kullanıcısını kaydedip ayrı token'larını alın.
2. A ile etkinlik oluşturun; body'ye B'nin owner kimliğini koysanız da sonuç A olmalı.
3. B ile PATCH ve DELETE → 403.
4. A ile PATCH → 200, DELETE → 204.
5. `/auth/me` için bozuk veya Bearer'sız token → 401.
6. Kendi oluşturduğunuz ayrı kaydı silmeden sunucuyu yeniden başlatın; GET ile kaydın ve owner'ın korunduğunu doğrulayın.

## Dosyalar ve teslim

Yeni auth dosyaları: `src/models/user-model.js`, `src/controllers/auth-controller.js`, `src/middleware/auth.js`, `src/routes/auth-routes.js`. Mevcut Event, route, controller ve seed yapısı korunmuştur.

PDF'nin ön koşulları: temiz kurulumda install → seed → dev, doğru öğrenci numarası, çalışan Sprint 9 GET'leri, repoda ve geçmişte secret bulunmaması. `.env`, gerçek Atlas adresi ve JWT_SECRET Git'e girmez; secret'lar yalnızca ortam değişkenlerinden okunur. Açığa çıkan Atlas parolasını/JWT secret'ı değiştirin; geçmişi temizlemek ayrıca değerlendirilmelidir.

Sprint 11 tarayıcı testleri için `frontend/` içinde `npm run test:e2e` kullanılır; geçici MongoDB'de seed ve iki test sunucusu otomatik açılır. Frontend'in tarayıcı trafiği tek Axios istemcisinden geçer; mevcut backend entegrasyon testleri frontend uygulama kodu değildir.

Push öncesinde testleri çalıştırın ve GitHub'a gönderilen kodun çalışan kodla aynı olduğundan emin olun. PDF'ye göre GitHub'a push yeterlidir; canlı backend yayını, parola sıfırlama, refresh token ve roller kapsam dışıdır.
