# Kurulum: Kendi Bilgisayarında Çalıştırma

> Projeyi klonlayıp birkaç komutla yerelde çalıştırma rehberi. Sunucuya kurulum için: [`d05_deployment.md`](./d05_deployment.md). Genel yapı: [`d00_core.md`](./d00_core.md).

## İçindekiler

- [Gereksinimler](#gereksinimler)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Hazır hesaplar](#hazır-hesaplar)
- [Ortam değişkenleri ve portlar](#ortam-değişkenleri-ve-portlar)
- [Sık kullanılan komutlar](#sık-kullanılan-komutlar)
- [Veritabanı şeması ve migration'lar](#veritabanı-şeması-ve-migrationlar)
- [Testler](#testler)
- [Sorun giderme](#sorun-giderme)

## Gereksinimler

| Araç    | Sürüm                             | Not                                                   |
| ------- | --------------------------------- | ----------------------------------------------------- |
| Node.js | 24 veya üstü                      | `node -v`. Docker imajı da Node 24 kullanır.          |
| npm     | Node ile gelen                    |                                                       |
| Docker  | Compose v2 ile (`docker compose`) | PocketBase geliştirmede Docker konteynerinde çalışır. |
| Git     | herhangi                          |                                                       |

Proje Linux'ta geliştirilip test edilir; macOS'ta ve Windows'ta (WSL 2 önerilir) aynı komutlar çalışmalıdır.

## Hızlı başlangıç

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
npm install
npm run pb    # PocketBase'i Docker'da başlatır: http://localhost:8099
npm run dev   # uygulamayı başlatır: http://localhost:5173
```

1. `npm run pb` PocketBase'i arka planda başlatır. İlk açılışta `.slc-production/pocketbase/pb_migrations` içindeki migration'lar kendiliğinden uygulanır: koleksiyonlar, roller, yetkiler, uygulama ayarları ve [hazır hesaplar](#hazır-hesaplar) oluşur. Veriler `.slc-production/pocketbase/pb_data` klasöründe tutulur (git'e girmez).
2. `npm run dev` uygulamayı başlatır. Tarayıcıda <http://localhost:5173> adresini açın.
3. **Giriş** sayfasında demo hesabı hazır doldurulmuştur; **Giriş** düğmesiyle uygulamaya girin.

Hepsi bu. PocketBase yönetim paneli: <http://localhost:8099/_/>.

PocketBase'i durdurmak için:

```bash
docker compose --file ./.slc-development/pocketbase/docker-compose.yml --env-file ./.env.development down
```

## Hazır hesaplar

Kurulumun hemen denenebilmesi için migration'lar iki hesap oluşturur:

| Hesap                      | E-posta            | Parola        | Nerede                                       |
| -------------------------- | ------------------ | ------------- | -------------------------------------------- |
| Demo kullanıcı             | `demo@slc.tr`      | `SLc1234567`  | Uygulama girişi (`demo` rolü)                |
| PocketBase süper kullanıcı | `demoadmin@slc.tr` | `SLc12345678` | PocketBase yönetim paneli (`/_/`), tam yetki |

> [!WARNING]
> Bu hesaplar ve parolaları herkese açık depoda yazılıdır. **Yalnızca kendi bilgisayarında** kullanın. Kurulumu başkalarının erişebileceği bir yere (sunucu, ortak ağ) taşıdığınızda **ilk iş** PocketBase yönetim panelinden her iki hesabın parolasını değiştirin ya da hesapları silip kendi hesaplarınızı oluşturun. Ayrıntı: [`d05_deployment.md` — Hazır hesaplar](./d05_deployment.md#hazır-hesaplar-ilk-iş).
>
> Uçtan uca testler yerelde süper kullanıcıya bu parolayla bağlanır (`tests/e2e/helpers/pb-admin.ts`). Yerelde parolayı değiştirirseniz testlerdeki değeri de güncelleyin.

## Ortam değişkenleri ve portlar

Geliştirme ayarları [`.env.development`](../../.env.development) dosyasındadır. Bu dosyalar git'te tutulur; **içlerine sır (parola, anahtar) yazmayın.**

| Değişken            | Varsayılan              | Anlamı                                                                           |
| ------------------- | ----------------------- | -------------------------------------------------------------------------------- |
| `PORT`              | `5173`                  | `npm run dev` bu portta açılır (port doluysa başka porta kaymaz, hata verir).    |
| `ORIGIN`            | `http://localhost:5173` | Uygulamanın adresi; `PORT` ile uyumlu olmalı.                                    |
| `PB_PORT`           | `8099`                  | `npm run pb` PocketBase'i bu portta açar.                                        |
| `PB_BACKEND_URL`    | `http://127.0.0.1:8099` | Uygulama sunucusunun PocketBase'e bağlandığı adres; `PB_PORT` ile uyumlu olmalı. |
| `PUBLIC_PB_DEV_URL` | `http://localhost:8099` | Kullanıcı menüsündeki PocketBase paneli bağlantısı.                              |
| `TZ`                | `Europe/Istanbul`       | Saat dilimi.                                                                     |
| `BODY_SIZE_LIMIT`   | `10485760`              | İstek gövdesi sınırı (bayt; dosya yüklemeleri için).                             |

Aynı bilgisayarda bu projenin **ikinci bir kopyasını** aynı anda çalıştıracaksanız ikinci kopyanın `.env.development` dosyasında `PORT`, `ORIGIN`, `PB_PORT`, `PB_BACKEND_URL`, `PUBLIC_PB_DEV_URL` değerlerini değiştirin ve `PB_DEV_SUFFIX=_ikinci` gibi bir değer ekleyin (Docker konteyner adlarını ayırır).

## Sık kullanılan komutlar

| Komut                               | Ne yapar                                                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                       | Geliştirme sunucusu.                                                                                                             |
| `npm run pb`                        | Geliştirme PocketBase'i (Docker).                                                                                                |
| `npm run check`                     | Tip denetimi (svelte-check).                                                                                                     |
| `npm run lint`                      | Biçim (Prettier) ve kod (ESLint) denetimi.                                                                                       |
| `npm run format`                    | Tüm dosyaları Prettier ile biçimlendirir.                                                                                        |
| `npm run test:e2e`                  | Uçtan uca testler (bkz. [Testler](#testler)).                                                                                    |
| `npm run pb:typegen`                | PocketBase şemasından TypeScript tiplerini üretir (`src/lib/types/pocketbase-types.ts`).                                         |
| `npm run build` / `npm run preview` | Üretim derlemesi ve yerelde önizleme.                                                                                            |
| `npm run slc:production:docker`     | Üretim imajlarını yerelde Docker Compose ile dener (`docker-compose-local.yml`, `.env.local`; uygulama `http://localhost:5554`). |

## Veritabanı şeması ve migration'lar

- Şemayı PocketBase yönetim panelinden değiştirdiğinizde PocketBase değişikliği `.slc-production/pocketbase/pb_migrations` içine yeni bir migration dosyası olarak yazar. Bu dosyaları git'e ekleyin: sunucuda aynı şema bu dosyalardan kurulur.
- `npm run dev` açıkken migration klasörü değişince TypeScript tipleri kendiliğinden yeniden üretilir (`.slc-development/my-vite-plugin`). Elle üretmek için `npm run pb:typegen`.
- Veritabanını sıfırdan kurmak için PocketBase'i durdurun, `pb_data` klasörünü silin ve yeniden başlatın. Docker klasörü root kullanıcısıyla oluşturduğu için silmek `sudo` gerektirebilir:

  ```bash
  docker compose --file ./.slc-development/pocketbase/docker-compose.yml --env-file ./.env.development down
  sudo rm -rf .slc-production/pocketbase/pb_data
  npm run pb
  ```

## Testler

Uçtan uca testler Playwright ile yazılmıştır ve gerçek PocketBase'e bağlanır.

```bash
npx playwright install chromium   # ilk seferde tarayıcıyı indirir
npm run pb                        # PocketBase çalışıyor olmalı
npm run test:e2e                  # geliştirme sunucusu kapalıysa kendisi başlatır
```

Testler geliştirme veritabanında çalışır ve oluşturdukları kayıtları kendileri siler. Tek bir dosyayı çalıştırmak için: `npx playwright test datatable`.

Testler Türkçe yerel ayar varsayar (sayı alanında virgüllü ondalık, tarih alanında gün.ay.yıl). Chromium bunu sistemin dilinden aldığı için `playwright.config.ts` tarayıcıyı `LANG=tr_TR.UTF-8` ile başlatır; sistem dili İngilizce olan makinede (ör. GitHub Actions) de testler aynı davranır.

**GitHub Actions (CI):** `.github/workflows/ci.yml` her push'ta ve pull request'te aynı adımları temiz bir makinede çalıştırır: `npm ci`, `npm run check`, `npm run lint`, `npm run build`; ardından `npm run pb` ile PocketBase'i açar (migration'lar başlangıç verisini kurar), `npm run test:e2e` çalıştırır ve `npm run pb:typegen` çıktısının depodaki `src/lib/types/pocketbase-types.ts` ile aynı olduğunu denetler (şema değişip tipler üretilmediyse hata verir). Başarısız koşuda Playwright çıktıları (ekran görüntüsü, trace) iş akışının artifact'ı olarak indirilebilir. CI dağıtımı durdurmaz: canlıya yayın, push'u alan sunucunun işidir ([Dağıtım](./d05_deployment.md)).

## Sorun giderme

| Belirti                                                     | Çözüm                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm install` "Unsupported engine" hatası                   | Node.js 24 veya üstünü kurun.                                                                                            |
| `npm run dev` "Port 5173 is in use"                         | Portu kullanan işlemi kapatın ya da `.env.development` içinde `PORT` ve `ORIGIN` değerlerini değiştirin.                 |
| Giriş sayfasında bağlantı hatası                            | PocketBase çalışıyor mu? `docker ps` ile `c_pocketbase_slc` konteynerine bakın; çalışmıyorsa `npm run pb`.               |
| `npm run pb` "permission denied" (Docker)                   | Kullanıcınız `docker` grubunda değil: `sudo usermod -aG docker $USER`, ardından oturumu kapatıp açın.                    |
| Giriş başarısız                                             | Veritabanı daha önce farklı hesaplarla kurulmuş olabilir; [veritabanını sıfırlayın](#veritabanı-şeması-ve-migrationlar). |
| `npm run pb:typegen` "attempt to write a readonly database" | PocketBase kapalı: veritabanını Docker root kullanıcısıyla oluşturduğu için kapalıyken okunamaz. Önce `npm run pb`.      |
| `npm run test:e2e` "Executable doesn't exist"               | Playwright'ın tarayıcısı inmemiş (ilk kurulum) ya da eski (güncellemeden sonra): `npx playwright install chromium`.      |
