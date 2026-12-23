# Dağıtım: Sunucuya Kurulum

> Uygulamayı bir sunucuda yayına alma. Burada anlatılan, canlı demonun ([slc.web.tr](https://slc.web.tr)) yayına alınma biçimidir; tek yol değildir, bir öneridir. Yerel kurulum için: [`d04_getting_started.md`](./d04_getting_started.md).

## İçindekiler

- [Genel bakış](#genel-bakış)
- [Hazır hesaplar: ilk iş](#hazır-hesaplar-ilk-iş)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [Docker Compose ile kurulum](#docker-compose-ile-kurulum)
- [Biz böyle yapıyoruz: Coolify ve Cloudflare](#biz-böyle-yapıyoruz-coolify-ve-cloudflare)
- [PocketBase yönetim paneli](#pocketbase-yönetim-paneli)
- [Rate limiting: istek sınırı](#rate-limiting-istek-sınırı)
- [Güvenlik başlıkları](#güvenlik-başlıkları)
- [Güncelleme ve migration'lar](#güncelleme-ve-migrationlar)
- [Yedekleme](#yedekleme)
- [Yayın öncesi kontrol listesi](#yayın-öncesi-kontrol-listesi)

## Genel bakış

Uygulama iki Docker konteynerinden oluşur ([`docker-compose-production.yml`](../../docker-compose-production.yml)):

| Servis         | İmaj                                     | Port   | Görevi                                                                  |
| -------------- | ---------------------------------------- | ------ | ----------------------------------------------------------------------- |
| `s_app`        | [`Dockerfile.app`](../../Dockerfile.app) | `5554` | SvelteKit (Node.js) uygulaması; kullanıcılar yalnızca buna bağlanır.    |
| `s_pocketbase` | [`Dockerfile.pb`](../../Dockerfile.pb)   | `8097` | PocketBase; migration'lar, hook'lar ve veritabanı (`pb_data` volume'u). |

İstek akışı: **Kullanıcı → Cloudflare → Cloudflare Tunnel ya da ters vekil sunucu (reverse proxy) → `s_app` → `s_pocketbase`**. Tarayıcı PocketBase'e doğrudan bağlanmaz; uygulama PocketBase'e Docker'ın iç ağından (`http://s_pocketbase:8097`) ulaşır.

## Hazır hesaplar: ilk iş

> [!WARNING]
> Migration'lar, kurulumun hemen denenebilmesi için **parolaları herkese açık depoda yazılı** iki hesap oluşturur:
>
> - PocketBase süper kullanıcı: `demoadmin@slc.tr` (PocketBase'de tam yetki)
> - Demo kullanıcı: `demo@slc.tr` (uygulama girişi)
>
> Sunucu internete açıldığı anda bu hesaplar herkesçe bilinir. **Yayına aldıktan hemen sonra, başka hiçbir şey yapmadan önce:**
>
> 1. PocketBase yönetim panelinde (`/_/`) süper kullanıcıyla giriş yapın, sistem koleksiyonlarındaki **`_superusers`** listesinden kendi süper kullanıcınızı oluşturun ve `demoadmin@slc.tr` hesabını silin (ya da en azından parolasını değiştirin).
> 2. **sys_users** koleksiyonunda `demo@slc.tr` hesabını silin ya da parolasını değiştirin, kendi kullanıcılarınızı oluşturun.
> 3. Giriş sayfası demo hesabının bilgilerini hazır doldurur (canlı demo için). Kendi uygulamanızda bunu kaldırın: [`src/routes/(auth)/login/+page.svelte`](<../../src/routes/(auth)/login/+page.svelte>) içindeki `email` ve `password` başlangıç değerleri ile `login_demo_hint` notu.
> 4. `.env.production` içindeki `DEMO_RESET_CRON` satırını silin: canlı demonun verisini her saat başı sıfırlar (yalnızca demo koleksiyonu `demo_crud` ve demo rolündeki kullanıcıların bildirimleri).
> 5. Demo yetkileri geniştir: **Herkes** rolü çoğu kaynakta tüm işlemlere izinlidir ([`1757107394_initial_acl.js`](../../.slc-production/pocketbase/pb_migrations/1757107394_initial_acl.js)). Uygulamada **Ayarlar → Yetkiler → İzinler** ekranından kendi kurallarınızı verin.

## Ortam değişkenleri

Üretim ayarlarının **tek kaynağı** [`.env.production`](../../.env.production) dosyasıdır; compose dosyası onu `env_file` ile okur. Dosya git'te tutulur, bu yüzden **içine sır yazmayın** (bugün içinde sır yoktur: port, adres, saat dilimi).

| Değişken          | Değer (örnek)              | Not                                                                                                                                                                                                     |
| ----------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORIGIN`          | `https://slc.web.tr`       | **Kendi alan adınızla değiştirin.** Uygulamanın dışarıdan görünen adresi; yanlışsa formlar çalışmaz.                                                                                                    |
| `PORT`            | `5554`                     | Uygulama portu; `Dockerfile.app` ve compose dosyasıyla aynı olmalı.                                                                                                                                     |
| `PB_PORT`         | `8097`                     | PocketBase portu; `Dockerfile.pb` ve compose dosyasıyla aynı olmalı.                                                                                                                                    |
| `PB_BACKEND_URL`  | `http://s_pocketbase:8097` | Uygulamanın PocketBase'e iç ağdan bağlandığı adres.                                                                                                                                                     |
| `TZ`              | `Europe/Istanbul`          | Saat dilimi.                                                                                                                                                                                            |
| `BODY_SIZE_LIMIT` | `10485760`                 | İstek gövdesi sınırı (bayt).                                                                                                                                                                            |
| `ADDRESS_HEADER`  | `CF-Connecting-IP`         | Ziyaretçi IP'sinin okunacağı başlık. Bkz. [Rate limiting](#rate-limiting-istek-sınırı).                                                                                                                 |
| `SESSION_COOKIE`  | `slc_sess` (varsayılan)    | Oturum çerezinin adı. Aynı makinede birden çok uygulama çalışıyorsa her birine farklı ad verin (çerezler portu ayırt etmez). Değiştirilirse kullanıcılar bir kez yeniden giriş yapar.                   |
| `DEMO_RESET_CRON` | `0 * * * *`                | Yalnızca canlı demo için: demo verisini bu zamanlamayla (cron, saat UTC) sıfırlar ([d02 — Canlı demonun saatlik sıfırlanması](./d02_layout.md#başlangıç-verisi)). **Kendi kurulumunuzda satırı silin.** |

`PB_BACKEND_URL` ve `SESSION_COOKIE` çalışma anında okunur: konteynere ortam değişkeni olarak verilmeli (`env_file` bunu yapar), değiştirmek için imajı yeniden derlemek gerekmez. `PB_BACKEND_URL` verilmezse uygulama açılmaz.

Compose dosyasında bilerek hiç `${...}` yer tutucusu yoktur ve portlar sabit yazılıdır. Sebebi: Coolify gibi platformlar her `${DEĞİŞKEN}` için arayüzde boş bir değişken açar; boş değer dosyadakini ezer ve uygulama `Invalid ORIGIN: ''` ya da her POST'ta `413` gibi hatalar verir.

## Docker Compose ile kurulum

Docker kurulu herhangi bir Linux sunucuda:

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
# .env.production içinde ORIGIN'i kendi alan adınızla değiştirin
docker compose -f docker-compose-production.yml up -d --build
```

- Uygulama `5554` portunda açılır. HTTPS için önüne bir ters vekil sunucu koyun (Caddy, Nginx, Traefik) ve alan adınızı `5554` portuna yönlendirin.
- PocketBase verisi compose dosyasının yanındaki `./pocketbase/pb_data` klasöründe kalır; konteyner yeniden kurulduğunda silinmez.
- İlk açılışta migration'lar kendiliğinden uygulanır; ardından [hazır hesaplar](#hazır-hesaplar-ilk-iş) adımlarını yapın.

Üretim imajlarını sunucuya göndermeden önce yerelde denemek için: `npm run slc:production:docker` (`docker-compose-local.yml`, `.env.local`; uygulama <http://localhost:5554>).

## Biz böyle yapıyoruz: Coolify ve Cloudflare

Canlı demo, kendi sunucumuzda çalışan [Coolify](https://coolify.io) ile yayınlanır:

1. **Coolify'da yeni kaynak:** GitHub deposu, derleme türü **Docker Compose**, compose dosyası `docker-compose-production.yml`.
2. **Ortam değişkeni tanımlanmaz:** Coolify'ın değişken ekranı boş bırakılır; değerler `.env.production`'dan gelir (bkz. [Ortam değişkenleri](#ortam-değişkenleri)).
3. **Alan adı:** Coolify'da `s_app` servisine alan adı `http://alanadi:5554` biçiminde verilir (`https` değil). HTTPS'i Cloudflare sağlar; trafik sunucuya tünelden düz HTTP olarak gelir. `.env.production` içindeki `ORIGIN` ise tarayıcının gördüğü adrestir: `https://alanadi`.
4. **Kalıcı veri:** PocketBase'in `pb_data` klasörü Coolify'da kalıcı volume olarak durur; yeniden dağıtımda silinmez.
5. **Otomatik yayın:** `main` dalına her push yeni bir dağıtım başlatır. Bu yüzden değişiklikler önce yerelde test edilir (`npm run check`, `npm run test:e2e`), sonra push edilir.
6. **Cloudflare Tunnel:** alan adının DNS'i Cloudflare'dedir. Sunucuda bir Cloudflare tüneli (`cloudflared`) çalışır ve alan adı tünelde sunucudaki uygulamaya, `http://localhost:5554` adresine yönlendirilir. Tünel bağlantıyı sunucudan dışarıya doğru kurduğu için uygulamaya erişim için sunucuda gelen bağlantılara port açmak gerekmez.
7. **Önbellek kapalı:** Cloudflare'de **Bypass cache for everything** şablonuyla bir önbellek kuralı vardır. Sebep: tanıtım ve giriş sayfalarının HTML'i kullanıcının dil ve tema çerezine göre değişir; önbelleğe alınırsa bir kullanıcının sayfası başka bir kullanıcıya gidebilir.
8. **Always Use HTTPS açık:** Cloudflare HTTP isteklerini HTTPS'e yönlendirir.

## PocketBase yönetim paneli

PocketBase'in yönetim paneli (`/_/`) veritabanının tamamına erişim verir. Seçenekler:

- **Dışarı açmayın:** compose dosyasındaki `s_pocketbase` port eşlemesini (`8097:8097`) kaldırın; uygulama PocketBase'e iç ağdan zaten ulaşır. Panele gerektiğinde sunucuya SSH ile bağlanıp erişin.
- **Açacaksanız koruyun:** paneli bir alan adına bağlayıp önüne ek bir kimlik doğrulama katmanı koyun (ör. Cloudflare Access: yalnızca izin verilen e-postalara tek kullanımlık kod).

Her iki durumda da [hazır hesapların](#hazır-hesaplar-ilk-iş) parolalarını değiştirin.

## Rate limiting: istek sınırı

PocketBase'in istek sınırı (**Settings → Application → Rate limiting**) varsayılan kurallarla gelir (ör. `*:auth`: 3 saniyede 2 giriş denemesi) ama kapalıdır. Açınca giriş denemeleri sınırlanır; sınır aşılınca giriş formu "Çok fazla deneme yapıldı…" der ([`login/+page.server.ts`](<../../src/routes/(auth)/login/+page.server.ts>), PocketBase'in 429 yanıtı).

**Önce gerçek istemci IP'si:** PocketBase'e istekleri tarayıcı değil SvelteKit sunucusu gönderir. PocketBase sınırı IP başına tuttuğu için, ayar yapılmazsa bütün kullanıcılar tek IP (uygulama sunucusu) sayılır ve sınır herkes için ortak dolar. Bu yüzden uygulama ziyaretçinin IP'sini her istekte tek bir değer olarak `cf-connecting-ip` başlığıyla iletir ([`server/pb.ts`](../../src/lib/server/pb.ts)); PocketBase'de **Settings → Application → Trusted proxy** altında bu başlığı ekleyin.

Uygulama ziyaretçinin IP'sini kendisi tahmin etmez; adapter-node'a ortam değişkeniyle hangi başlığa bakacağı söylenir (`event.getClientAddress()`):

- **Cloudflare arkasında** (bizim kurulumumuz): `ADDRESS_HEADER=CF-Connecting-IP`. Bu başlığı Cloudflare kendisi yazar.
- **Başka bir vekil arkasında** (nginx, Traefik, Caddy): `ADDRESS_HEADER=X-Forwarded-For` ve `XFF_DEPTH=1` (önünüzdeki vekil sayısı). Liste sağdan sayılır; istemcinin listeye kendi yazdığı sol uç kullanılmaz.
- **Vekil yoksa:** `ADDRESS_HEADER` vermeyin; bağlantının (soketin) adresi kullanılır.

`ADDRESS_HEADER` tanımlıysa `event.getClientAddress()` IP'yi o başlıktan alır; tanımlı değilse bağlantının adresini döner. Vekil arkasında bu, vekilin adresidir (ör. Docker ağındaki `172.18.x.x`): değişken verilmezse bütün kullanıcılar yine tek IP sayılır. Değişken sunucu açılırken ortamdan okunur, derlemeye gömülmez.

Başlığa ancak uygulamaya **yalnızca** o vekil üzerinden ulaşılabiliyorsa güvenilebilir. Uygulamanın portu dışarıya açıksa istemci başlığı kendisi yazar ve her istekte başka bir IP görünüp sınır aşılabilir. Başlık beklenip istekte yoksa uygulama PocketBase'e IP göndermez (o istek uygulama sunucusunun IP'si sayılır) ve sunucu loguna bir kez `[pb] Ziyaretçi IP'si okunamadı…` uyarısı yazar: Cloudflare'siz bir kurulumda `ADDRESS_HEADER=CF-Connecting-IP` kalmışsa böyle anlaşılır.

**PocketBase ayarı:** **Trusted IP proxy headers** alanına `CF-Connecting-IP` yazın. **IP priority** seçeneği (soldaki ya da sağdaki IP) yalnızca `X-Forwarded-For` gibi virgüllü listelerde önemlidir; uygulama her zaman tek IP gönderdiği için varsayılanda bırakılabilir. Panelin aynı bölümündeki **Resolved user IP** kutusu ayarın doğruluğunu gösterir: panele Cloudflare üzerinden girildiğinde Cloudflare bu başlığı panel isteklerine de koyar, kutuda kendi IP'nizi görmelisiniz (Docker ağı adresi değil). Ardından **Logs** ekranında uygulamadan gelen isteklerin (ör. giriş) ziyaretçi IP'siyle göründüğünü kontrol edin.

## Güvenlik başlıkları

Uygulama her yanıtta tarayıcıya güvenlik başlıkları gönderir; bir ayar gerekmez.

- **İçerik güvenlik politikası (CSP):** [`vite.config.ts`](../../vite.config.ts) → `csp`. Betik, stil, görsel, yazı tipi ve bağlantılar yalnızca kendi adresinizden yüklenir; tarayıcı PocketBase'e hiç bağlanmadığı için onun adresi gerekmez. SvelteKit kendi satır içi betiklerine her istekte değişen bir nonce ekler; [`app.html`](../../src/app.html)'deki tema betiği bunu `nonce="%sveltekit.nonce%"` ile alır. Başka sitelerin sayfayı çerçeveye alması kapalıdır (`frame-ancestors 'none'`).
- **Diğerleri:** [`hooks.server.ts`](../../src/hooks.server.ts): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (kamera, mikrofon, konum kapalı) ve yalnızca canlıda `Strict-Transport-Security` (bir yıl).
- **Dış kaynak eklerken:** analitik betiği, CDN'den yazı tipi, harici görsel ya da gömülü video eklerseniz adresini `csp.directives` altında ilgili satıra ekleyin (ör. `'script-src': ['self', 'https://analitik.ornek.com']`). Engellenen kaynak tarayıcı konsolunda "Content Security Policy" hatası olarak görünür.
- **Kontrol:** `curl -sI https://alan-adiniz/ | grep -i -E "content-security|strict-transport|x-frame"`. Test: `landing.spec.ts`.

## Güncelleme ve migration'lar

- Yeni sürümü çekip imajları yeniden kurun (`git pull` + `docker compose ... up -d --build`, ya da Coolify'da push ile otomatik).
- PocketBase açılışta yeni migration'ları kendiliğinden uygular. Şema değişiklikleri bu yüzden her zaman migration dosyasıyla gelir; üretim panelinden elle şema değiştirmeyin (sonraki dağıtımla uyuşmaz).
- Sürüm notları ve yükseltme adımları: [`CHANGELOG.tr.md`](../../CHANGELOG.tr.md).
- **0.2.2 ya da daha eskisinden** geliyorsanız önce 0.2.3'e geçip PocketBase'i bir kez başlatın: 0.2.3'ün migration'ları 0.2.4'te `_initial_` kurulum dosyalarına toplandı, bu dosyalar var olan veritabanında yeniden çalışmaz.
- **Açık sekmeler yeni sürüme nasıl geçer:** uygulama tarayıcıda çalıştığı için yayından önce açılmış bir sekme eski kodla kalır. SvelteKit sunucudaki sürümü her remote yanıtında, sekmeye dönülünce ya da odaklanınca ve beş dakikada bir (`vite.config.ts` → `version.pollInterval`) denetler. Yeni sürüm görülünce ([`routes/+layout.svelte`](../../src/routes/+layout.svelte)) "Yeni sürüm yayınlandı" bildirimi çıkar (Yenile düğmesiyle) ve sonraki sayfa geçişi tam yükleme olur. Sayfa kendiliğinden yenilenmez: yarım kalmış bir form kaybolmasın. Eski sekme silinmiş bir sayfa parçasını isterse SvelteKit de sayfayı tam yükler. Dev sunucusunda sürüm denetimi kapalıdır; denemek için `npm run build` + `vite preview`.
- **Geriye uyumlu değişiklik:** yayından hemen sonra kısa bir süre eski sekmeler yeni sunucuyla konuşur. Remote fonksiyonun parametresini ya da bir kolonu kaldırmak veya yeniden adlandırmak iki sürümde yapılır: önce yenisi eklenir, eski sekmeler geçtikten sonra eskisi kaldırılır.

## Yedekleme

Tüm veri (kayıtlar, yüklenen dosyalar, ayarlar) `pb_data` klasöründedir. PocketBase'in yerleşik yedekleme özelliğini kullanın: **Settings → Backups** (zamanlanmış yedek, isteğe bağlı S3 uyumlu depolama). Önemli bir güncellemeden önce elle bir yedek alın. Yedeğin işe yaradığını arada bir başka bir kurulumda geri yükleyerek deneyin.

**Erişilebilirlik izleme:** sitenin çöktüğünü kullanıcıdan önce öğrenmek için ücretsiz bir izleme servisi (ör. UptimeRobot, Better Stack) ana sayfayı birkaç dakikada bir yoklasın. Uygulamanın kendi sağlık kontrolü `/robots.txt`'yi kullanır; giriş sayfası (`/login`) PocketBase'e de bağlandığı için ikisini birden izlemek iyi olur.

## Yayın öncesi kontrol listesi

- [ ] `.env.production` içinde `ORIGIN` kendi alan adınız.
- [ ] Hazır hesaplar silindi ya da parolaları değiştirildi; kendi süper kullanıcınız var.
- [ ] Giriş sayfasındaki demo bilgileri kaldırıldı.
- [ ] `.env.production` içindeki `DEMO_RESET_CRON` satırı silindi.
- [ ] Paylaşım görseli (`static/images/og/og-tr.png`, `og-en.png`, 1200×630) kendi uygulamanıza göre değiştirildi ([d02 — Uygulama ayarları](./d02_layout.md#uygulama-ayarları)).
- [ ] Yetkiler (**Ayarlar → Yetkiler → İzinler**) kendi kurallarınıza göre düzenlendi.
- [ ] PocketBase paneli dışarı kapalı ya da korumalı.
- [ ] İstek sınırı açıksa **Trusted proxy**'de `cf-connecting-ip` tanımlı (yoksa bütün kullanıcılar tek IP sayılır) ve `.env.production` içindeki `ADDRESS_HEADER` önünüzdeki vekile uygun (Cloudflare değilse `X-Forwarded-For` + `XFF_DEPTH`, vekil yoksa satırı silin).
- [ ] Yedekleme açık.
- [ ] Erişilebilirlik izleme kuruldu.
- [ ] Dış kaynak (analitik, CDN) eklediyseniz adresi CSP'ye eklendi ([Güvenlik başlıkları](#güvenlik-başlıkları)).
