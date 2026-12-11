[🇬🇧 English](README.md)

# SvelteKit + PocketBase Başlangıç Altyapısı

[![CI](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/actions/workflows/ci.yml/badge.svg)](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/actions/workflows/ci.yml)

**Bir sonraki web uygulamanız için sağlam bir başlangıç.** Kullanıcı girişi gerektiren yönetim panelleri, iç araçlar ve veri giriş uygulamaları için; yetki yönetimi, veri tablosu, formlar ve canlı bildirimlerle hazır gelen, SvelteKit ve PocketBase tabanlı uygulama iskeleti.

**Canlı demo:** [slc.web.tr](https://slc.web.tr) (giriş sayfasında demo hesabı hazır doldurulmuştur)

![Uygulama ekran görüntüsü](docs/images/screenshot.png)

## Özellikler

- **Uçtan uca tip güvenliği:** SvelteKit remote functions (`query`, `form`, `command`) ile PocketBase koleksiyonları arasında tipler tek yerden akar; PocketBase tipleri şemadan üretilir.
- **Sade sayfa yapısı:** her sayfa üç dosya: `page.shared.ts` (şemalar), `page.remote.ts` (sunucu), `+page.svelte` (arayüz).
- **Üç katmanlı doğrulama:** alan kuralları yalnızca valibot şemasında yazılır; istemci, sunucu ve PocketBase hataları ilgili alanın altında, seçili dilde gösterilir.
- **Form girdileri:** PocketBase alan tiplerinin karşılığı olan bileşenler (Text, Number, Date, Datetime, Bool, Select, Relation, File…).
- **Veri tablosu:** sanal kaydırma, çoklu sıralama, filtreler, sayfalama, kolon boyutlandırma/gizleme/sabitleme, seçim, klavye, kopyala/yapıştır, hücre düzenleme, alt toplamlar.
- **Yetki sistemi:** kaynaklar, işlemler, rol ve kullanıcı bazlı izinler; menü, düğmeler ve sayfalar izne göre süzülür, sunucu her istekte denetler. Yönetim ekranları uygulamanın içinde.
- **Veritabanından gelen menü:** menü ağacı, konum çubuğu, sayfa araması (Ctrl+K).
- **Canlı bildirimler:** PocketBase gerçek zamanlı akışı ve SvelteKit `query.live`.
- **Uygulama ayarları:** ad, logo, varsayılan dil ve tema, bakım modu.
- **Arayüz:** Türkçe ve İngilizce; açık, koyu ve sistem teması, yüksek kontrast; toast, tooltip, onay penceresi, drawer.
- **Testler:** Playwright ile uçtan uca testler.
- **Docker ile dağıtım:** uygulama ve PocketBase için hazır imajlar ve Compose dosyaları.

## Hızlı başlangıç

Gereksinimler: Node.js 24+, Docker (Compose v2), Git.

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
npm install
npm run pb    # PocketBase (Docker): http://localhost:8099
npm run dev   # uygulama: http://localhost:5173
```

Giriş sayfasında demo hesabı hazır doldurulmuştur. PocketBase yönetim paneli: <http://localhost:8099/_/> (`demoadmin@slc.tr` / `SLc12345678`).

> [!WARNING]
> Kurulum, hemen denenebilsin diye **parolaları bu depoda yazılı** iki hazır hesap oluşturur (demo kullanıcı ve PocketBase süper kullanıcı). Bunları yalnızca kendi bilgisayarınızda kullanın. Kurulumu sunucuya taşıdığınızda **ilk iş** parolalarını değiştirin ya da hesapları silin: [Dağıtım — Hazır hesaplar](docs/tr/d05_deployment.md#hazır-hesaplar-ilk-iş).

Ayrıntılar (portlar, komutlar, testler, sorun giderme): [Kurulum rehberi](docs/tr/d04_getting_started.md).

## Mimari: PocketBase sunucu tarafında

Bu projede tarayıcı PocketBase'e **doğrudan bağlanmaz**; tüm istekler SvelteKit sunucusundan (Node.js) geçer:

- PocketBase yalnızca sunucunun erişebildiği bir adreste çalışır (`PB_BACKEND_URL`).
- Sunucuda **her istek için ayrı bir PocketBase istemcisi** oluşturulur ([`hooks.server.ts`](src/hooks.server.ts) → [`createPocketBaseInstance`](src/lib/server/pb.ts)); oturum istekteki çerezden yüklenir, kullanıcıların oturumları birbirine karışmaz.
- Kullanıcının gerçek IP adresi PocketBase'e iletilir (istek sınırı ve kayıtlar için).

Bu yaklaşım PocketBase'in tarayıcıda doğrudan kullanılmasından farklıdır ve kendine özgü ödünler getirir. PocketBase geliştiricisinin bu konudaki tartışması: [JS SSR - issues and recommendations #5313](https://github.com/pocketbase/pocketbase/discussions/5313).

## Teknolojiler

| Katman                         | Teknoloji                              |
| ------------------------------ | -------------------------------------- |
| Arayüz ve sunucu               | SvelteKit (remote functions), Svelte 5 |
| Veritabanı ve kimlik doğrulama | PocketBase                             |
| Doğrulama                      | Valibot                                |
| Stil                           | Tailwind CSS                           |
| Test                           | Playwright                             |
| Dağıtım                        | Docker, Docker Compose                 |

## Belgeler

Tüm belgeler Türkçe ve İngilizce: [Türkçe fihrist](docs/tr/README.md) · [English index](docs/en/README.md).

| Belge                                            | İçerik                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| [Kurulum](docs/tr/d04_getting_started.md)        | Kendi bilgisayarında çalıştırma: gereksinimler, komutlar, hazır hesaplar, testler, sorun giderme                  |
| [Dağıtım](docs/tr/d05_deployment.md)             | Sunucuya kurulum: Docker Compose, Coolify ve Cloudflare ile yayın, güvenlik adımları, yedekleme                   |
| [Çekirdek Konsept](docs/tr/d00_core.md)          | Üç dosyalı sayfa yapısı, input builder'ları, form sarmalayıcıları, doğrulama ve hata mesajları, yeni sayfa ekleme |
| [Veri Tablosu](docs/tr/d01_datatable.md)         | Tablo tanımı, filtreler, kolonlar, olaylar, klavye, seçim, hücre düzenleme, sıralama, footer, tarifler            |
| [Yerleşim, Menü ve Yetki](docs/tr/d02_layout.md) | Uygulama iskeleti, menü, yetki sistemi, renk sistemi, uygulama ayarları                                           |
| [Toast ve Tooltip](docs/tr/d03_toast_tooltip.md) | Bildirim balonları ve ipuçları: API, erişilebilirlik, konum, tarifler                                             |
| [Yapılacaklar](docs/tr/todo.md)                  | Ertelenen işler ve açık kararlar                                                                                  |

Sürüm notları: [CHANGELOG.tr.md](CHANGELOG.tr.md). Güvenlik açığı bildirme: [SECURITY.tr.md](SECURITY.tr.md).

## Lisans

[MIT](LICENSE)
