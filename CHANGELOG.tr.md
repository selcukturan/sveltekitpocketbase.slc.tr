[🇬🇧 English](CHANGELOG.md)

# Değişiklik Günlüğü

Bu projedeki önemli değişiklikler bu dosyada tutulur. Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) yapısını, sürüm numaraları [Semantic Versioning](https://semver.org/lang/tr/) kurallarını izler. Sürümler git etiketiyle (`v0.2.0`) yayımlanır.

`0.2.0` öncesi geliştirme sürümlerinin (`0.2.0-alpha.N`) ayrıntılı geçmişi git'tedir: `git show 7348b07:CHANGELOG.md`.

## [Yayınlanmamış]

## [0.2.5] - 2026-12-23

### Değişti

- **Canlı demo her saat başı sıfırlanır** (önceden her gece): demo hesabı ortak olduğu için ziyaretçilerin bıraktığı kayıt, dosya ve bildirimler en fazla bir saat kalır (`.env.production` → `DEMO_RESET_CRON=0 * * * *`). Kendi kurulumunuzda satırı silin.
- **Giriş sayfasındaki demo notu** canlı demonun verisinin her saat başı sıfırlandığını da söyler.

### Düzeltildi

- **DataTable:** yeni liste yüklenirken satırlar kayarsa (ör. o sırada başka biri kayıt ekler ya da silerse) ekrandaki satırlar ile tablonun elindeki veri ayrışabiliyordu: Enter düzenleyiciyi açmıyordu, tablo aktif hücrede ekrandakinden başka bir kaydı görüyordu. Gösterilen veri artık doğrudan sorgudan türetilir. Test: acl-admin.
- **Testler:** `Ctrl+V` ile yapıştırma testi hızlı kayıt yanıtında kalmaz: seçili alan denetlenene kadar kayıt isteği bekletilir (datatable).

### Güvenlik

- **PocketBase 0.43.3** (0.43.1'den): 0.43.2, bazı durumlarda başka bir kaydın dosyasının silinebilmesine ya da üzerine yazılabilmesine yol açan bir açığı kapatır; 0.43.3, o sürümde bozulan çok dosyalı kayıt oluşturmayı düzeltir ([duyuru](https://ganigeorgiev.com/pocketbase/discussions/8384)). **Yükseltme:** PocketBase imajını yeniden derleyin (geliştirmede `npm run pb`); en kısa sürede yapmanız önerilir.

## [0.2.4] - 2026-12-22

### Değişti

- **Svelte'in kullanımdan kaldırdığı yazımlar temizlendi** (`npm run check`: 86 uyarı → 0). `{@const x = …}` → `{const x = $derived(…)}`, `class:ad={koşul}` → `class={[…, koşul && 'ad']}`, giriş formunda `use:enhance` → `{@attach fromAction(enhance, …)}`. Davranış ve görünüm aynı.
- **Migration'lar kurulum dosyalarında toplandı.** 0.2.3'ün dört ek migration'ı (`1797…`) `_initial_` dosyalarına işlendi ve silindi; temiz kurulumun sonucu 0.2.3 ile aynı. **Yükseltme:** 0.2.3'ü çalıştırmış kurulumlarda yapılacak bir şey yok. **0.2.2 ya da daha eskisinden geliyorsanız önce 0.2.3'e geçip PocketBase'i bir kez başlatın, sonra bu sürüme geçin:** doğrudan geçilirse 0.2.3'ün yetki kuralı düzeltmeleri, bildirim ve dosya sınırları ve Drawer Form menüsü veritabanına hiç uygulanmaz (`_initial_` dosyaları var olan veritabanında yeniden çalışmaz).

### Düzeltildi

- **Testler:** Kaynaklar sayfasının kendi kaydını sınayan test, çok sayıda kaynak ekleyen depolarda da geçer: satır ekranda değilse tablo ona kadar kaydırılır (acl-resources).

## [0.2.3] - 2026-12-22

### Eklendi

- **Veri tablosu: seçenek etiketi.** Kolonun `options`'ı `{ value, label }` biçimindeyse tablo hücresi, kayıt görünümü (`RecordView`) ve Excel'e aktarma değer yerine etiketi gösterir (çoklu seçimde her eleman); düzenleyicinin açılır listesiyle aynı. Ortak kural `utils/value.ts`'te (`optionLabel`); `exportValue` verilmiş kolonda onun döndürdüğü yazılır. Düz metin seçenekli (`options: ['a', 'b']`) kolonlar değişmez. Kolonlar demosunda işletim sistemi ve dil kolonları etiketli. Test (datatable-export).
- **Form: kaydın yeniden gelmesi (`record`).** `formInput.Form`'a kayıt `record` prop'uyla verilip girdiler değeri snippet'in `record` argümanından okursa, kayıt başka bir nesneyle değişince (yeniden okundu) girdiler yeniden kurulur ve yeni değerler ilk değer sayılır: "Bu alan gereklidir." ve "değişiklik var" çıkmaz. Kullanıcının kaydedilmemiş değişikliği varsa yazdığı silinmez; yeni kayıt değişiklik kalmayınca uygulanır (`onStaleRecord`). Alanı kodla değiştirmek değişiklik sayılmaya devam eder. `record` verilmeyen formlar değişmez. Belge: d00 [Kaydın yeniden gelmesi](docs/tr/d00_core.md#kaydın-yeniden-gelmesi-record).
- **Veri tablosu: Excel'e aktar.** Alt çubukta, kolonlar ile ayarlar arasında yeni bir düğme tablodaki yüklü satırları ve görünür kolonları `.xlsx` olarak indirir. Dosya tarayıcıda üretilir (sunucuya istek yok, yeni bağımlılık yok); sayı, boolean, tarih ve tarih-saat (uygulama saat diliminde) gerçek Excel tipinde, başlık kalın, dondurulmuş ve filtreli. Sayfalı listede yalnızca açık sayfa aktarılır ve düğmenin ipucu bunu söyler. **Düğme mevcut tablolarda kendiliğinden görünür**; kapatmak için `exportable={false}`. Dosya ve sayfa adı sayfanın menüdeki adından (`basit-crud-2026-12-18.xlsx`) ya da `exportable={{ fileName, sheetName }}`'den; sayfanın kendi düğmesi için `table.helpers.exportXlsx()`; snippet ile çizilen kolon için `exportValue`. Tablonun "Kopyalandı" bildirimi genelleşti, dışa aktarma hatası da orada görünür. **Yükseltme:** tablo bağlamındaki `copyNotice` alanı `notice` oldu (`{ id, title, text, tone }`, `warning` yerine `tone: 'warning'`); `Value.svelte`'in dışa açtığı `inferType` artık `datatable/utils/value.ts`'te (`kindOf`, `isEmpty` ile birlikte). Belge: d01 [Excel'e aktarma](docs/tr/d01_datatable.md#excele-aktarma-xlsx). Test (datatable-export).
- **Drawer Form test sayfası** (Geliştirme → Bileşenler → Drawer Form): bütün form girdileri (Text, Email, Url, Password, Number, Textarea, Date, Datetime, Bool, Select tekli/çoklu, Relation tekli/çoklu, File tekli/çoklu) drawer'da, sekiz açılış senaryosuyla ve iki şemayla (hepsi isteğe bağlı, hepsi gerekli): boş/dolu açılış; açılıştan sonra veri nesnesinin değişmesi, boşalması; alanların tek tek değişmesi, boşalması. Form kaydı `record` ile alır: veri nesnesinin değişmesi yeni ilk değer sayılır (hata ve değişiklik beklenmez), alanın kodla değişmesi değişiklik sayılır (gerekli şemada boşalan alan hata gösterir). Drawer'ın üstündeki durum satırı görünen hata sayısını ve değişiklik durumunu her senaryonun beklentisiyle karşılaştırır; forma dokunulmuşken gelen veri "bekleyen kayıt" olarak gösterilir; elle değiştirme düğmeleri de var. Form doğrulanır ama hiçbir yere yazılmaz; ilişki seçenekleri demo koleksiyonlarından okunur. Menü kaynağı yeni migration'da (`1797587716_dev_drawer_form.js`; var olan kurulumlar PocketBase yeniden başlayınca alır). Test (drawer-form).

### Değişti

- **Bağımlılıklar:** SvelteKit 3.6, Svelte 5.63, Vite 8.4.5, Playwright 1.66.1 ve geliştirme araçları. `npm run check` eski Svelte yazımları (`{@const}`, `class:`, `use:`) için uyarı verir; hata değildir. **Yükseltme:** testlerden önce `npx playwright install chromium`.

### Kaldırıldı

- **`Head` bileşeni** (`#lib/components/templates`): yerine `TabTitle`. Sekme başlığını ("Sayfa - Uygulama") koyar; başlık verilmezse menüdeki adı kullanır (menü, konum çubuğu, sayfa başlığı, sekme ve Excel dosyasının adı aynı ad). `Page.Header.Title` artık onu kullanır; başlığını kendisi çizen yedi sayfa `<Head><title>…</title></Head>` yerine `<TabTitle title={…} />` kullanır. Basit CRUD'un sekmesi "create-read-update-delete - SLC Web Applications" yerine "Basit CRUD - <uygulama adı>". **Yükseltme:** `<Head title="…" />` → `<TabTitle title="…" />`, `<Head><title>{x} - {appName()}</title></Head>` → `<TabTitle title={x} />`. Belge: d02 Sekme başlığı.

### Düzeltildi

- **Yetki: seviyesi 1–299 olan rollere verilen izinler uygulanmıyordu.** İzin ekranı "izinli" gösteriyor ama kullanıcı 403 alıyordu: `acl_roles` okuma kuralı bu kullanıcılara kendi rollerini de vermiyordu. Aynı nedenle seviyesi 1–99 olan demo rolleri demo sayılmıyordu (bildirim gönderme açık, günlük sınır yok). Kural artık her aktif kullanıcıya kendi rollerini de okutur. **Yükseltme:** yeni migration `1797897600_acl_roles_own_role.js`, PocketBase yeniden başlayınca uygulanır. Bu rollere daha önce verilmiş izinler o anda işlemeye başlar: İzinler ekranında rol satırlarını gözden geçirin. `acl_roles` list/view kuralını elle değiştirdiyseniz migration üzerine yazar; koşullarınızı yeniden ekleyin. Test (acl-admin).
- **Veri tablosu: düzenlerken liste tazelenirse değer yanlış kayda yazılabiliyordu.** Düzenleyici satırın sırasını tutuyordu; önceki kaydın yanıtı satırları yeniden sıralayınca yazılan değer o sıraya gelen başka kayda gidiyordu. Artık kaydın id'sini tutar: satır taşınınca düzenleyici, yazılan metin ve imleç onunla gider; kayıt listeden çıktıysa düzenleme iptal olur. Test (datatable).
- **Yetki: seviye tavanı izin ekranında da geçerli.** Yönetici kendi seviyesinden yüksek bir rolün ya da kullanıcının iznini değiştiremez (ör. Super Admin'i engelleyemez); ekran o öznede salt okunur açılır, sunucu ve PocketBase reddeder. Test (acl-admin).
- **Kaynaklar sayfası kendini kapatamaz:** `settings.acl.resources` kaydı silinemez, pasif yapılamaz; adresi ve temel işlemleri değişmez. Önceden sayfa her rolde kapanıyor, yalnızca PocketBase panelinden geri alınıyordu. Test (acl-resources).
- **Uygulama ayarları:** `sys_settings`'i PocketBase API'sinden her aktif rol (demo dahil) güncelleyebiliyordu; artık yalnızca admin ve üstü. Test (app-settings).
- **Bildirimler:** bir bildirimi 10'dan fazla kişi kaldıramıyor, 100'den fazla kişi okundu yapamıyordu; sınır yükseltildi. Test (notifications-acl).
- **Metin alanları** bütün dillerin harflerini ve işaretleri kabul eder ("Kâzım", "Satış & Pazarlama"); yalnızca kontrol ve görünmeyen karakterler reddedilir. Metin (Gerekli) alanının en az 3 karakter sınırı istemcide de denetlenir. Test (form-inputs).
- **Veri tablosu:** son sayfadaki son kayıt silinince boş sayfada kalınmaz, son geçerli sayfaya geçilir. Test (datatable).
- **Yükseltme (yukarıdaki kurallar):** yeni migration `1797926400_permission_ceiling_and_limits.js`, PocketBase yeniden başlayınca uygulanır. `acl_permissions` yazma ve `sys_settings` güncelleme kurallarının üzerine yazar; elle değiştirdiyseniz koşullarınızı yeniden ekleyin. İzin satırının rolü ya da kullanıcısı artık API'den değiştirilemez (silip yeniden oluşturun). Ayarları güncelleme izni 300'ün altındaki bir role verildiyse o rol artık kaydedemez.
- **İpucu ve bildirim: menü Esc ile kapanınca hata.** Esc ile kapanan menü odağı düğmesine geri verirken ipucu açılamıyor (`InvalidStateError`), ekrandaki bildirim de kayboluyordu. İpucu artık tarayıcının popover işlemi bittikten sonra açılır; bildirim kabı o anda açılamazsa yeniden dener. Test (tooltip).
- **Yetki: menü ve izinler kayıttan sonra eski kalıyordu.** Kaynak, izin ya da rol değiştirilince menü ve düğmeler sayfa yenilenene kadar eski izinlerle çiziliyordu; artık aynı yanıtta güncellenir. Kendi yetki ekranınız varsa `getMyAccess().refresh()`'ten önce `invalidateAcl()` (`#lib/server/acl.js`) çağırın. Test (acl-resources).
- **Yetki: kaynaktan çıkarılan işlemin izinleri** artık silinir; önceden veritabanında kalıyor, işlem geri eklenince kendiliğinden yeniden geçerli oluyordu. **Yükseltme:** daha önce çıkarılmış işlemlerin satırları temizlenmez; böyle bir işlemi geri eklerseniz İzinler ekranını denetleyin. Test (acl-resources).
- **Yetki: uzun adlı rol ya da kullanıcıya izin verilemiyordu** (rol, kaynak ve işlem adları birlikte 200 karakteri aşınca 400); izin satırının etiketi artık kırpılır. Test (acl-resources).
- **Tarih ve tarih-saat alanları:** çözülemeyen değer (31 Şubat) hata verir; önceden boş sayılıyor, isteğe bağlı alanda kayıttaki tarihi sessizce siliyordu. Test (form-inputs).
- **URL alanı** yalnızca `http://` ve `https://` adreslerini kabul eder; `javascript:` ve `data:` şemadan geçiyor, `onlyDomains` kısıtını da atlıyordu (PocketBase URL alanı bunları zaten reddeder). **Yükseltme:** `ftp:` gibi adresler tuttuğunuz bir `input.Url` alanı varsa kayıt artık reddedilir; `input.Text` kullanın. Test (form-inputs).
- **Veri tablosu: hücre düzenleme hataları** seçili dilde görünür. Kaynaklar ve İşlemler'de `err_required` metni, Basit CRUD'da her dilde Türkçe metin çıkıyordu. `edit` şemasındaki mesaj çeviri anahtarı olabilir (`errorKeys`). Basit CRUD'un metin hücreleri formla aynı kurallara uyar (izinli karakterler, en fazla 255). Test (datatable).
- **`PB_BACKEND_URL` ve `SESSION_COOKIE` çalışma anında okunur.** Derlemeye gömülüydü: `npm run slc:production:docker` PocketBase'e yanlış porttan bağlanıyordu, değer değişince imajı yeniden derlemek gerekiyordu. **Yükseltme:** kendi compose dosyanız ya da sunucu ayarınız varsa `PB_BACKEND_URL`'i uygulamanın konteynerine ortam değişkeni olarak verin; yoksa uygulama açılmaz. `SESSION_COOKIE`'yi değiştirdiyseniz onu da verin; yoksa çerez adı `slc_sess` olur ve kullanıcılar yeniden giriş yapar. Bu depodaki compose dosyaları için bir şey gerekmez.
- **İzin ekranı:** hızlı düzenlerken özne değiştirilince sıradaki değişiklik bir an yeni öznenin tablosunda görünüyordu (doğru özneye yazılıyordu). Test (acl-admin).
- **Sayı alanı:** `decimals` sınırı `0.0000001` gibi çok küçük sayılarda işlemiyordu. Test (form-inputs).
- **Form: Sıfırla yavaş cihazda alanları boş bırakabiliyordu** (Svelte 5.63 ile). Artık her zaman kayıttaki değerlere döner. Test (form-inputs).
- **Hata sayfası** (`+error.svelte`): sekme başlığı ve ana sayfa bağlantısı eklendi. Test (navigation).
- **Kullanıcılar:** kendi rolünü değiştirme yasağı, tekrarlı rol id'si gönderilerek aşılabiliyordu (yalnızca rol düşürülebiliyordu, yetki yükseltilemiyordu).
- **Küçük düzeltmeler:** bildirimde art arda işlemde bekleme göstergesi erken kalkmaz; yeniden bağlanan sekmenin eski akışı hemen kapanır; bölünmüş panelde kesilen dokunma sürüklemeyi bitirir; basit sayfalamada kayıt yokken "Sonraki" kapalıdır; tablo altındaki `min`/`max` çok uzun listede hata vermez.
- **Roller ve Kaynaklar:** bağlantıyla açılan kayıtta (`#cmd=update&id=…`) liste yüklenirken bir an "Sayfa bulunamadı!" görünüyordu; artık yükleniyor göstergesi çıkar. Test (acl-resources).
- **`DrawerFormContent.Content`** artık `<main>` değil `<div data-slc-drawer-content>`: sayfada tek `<main>` kalır. **Yükseltme:** drawer içeriğini `main` seçicisiyle bulan testiniz ya da CSS'iniz varsa `[data-slc-drawer-content]` kullanın. Test (acl-resources, loading-states).
- **İpucu:** koşulla kaldırılan ipucu (`{@attach kosul && tooltip(…)}`), öğe sayfada kalınca ekranda takılı kalmaz. Test (tooltip).
- **Yardımcı fonksiyonlar:** `dayRangeUtc` saatli değerde `undefined` döner (bitişi eksik aralık değil); `formatBytes` negatif, birden küçük ve çok büyük değerde bozuk metin vermez; `chunkArray` geçersiz boyutta hata verir (0'da sonsuz döngüye giriyordu); Excel'e aktarmada 32.767 karakteri aşan başlık kırpılır. Test (utils, timezone).
- **Demolar:** Basit CRUD'da satır kuralı denetimi (`assertEditable`) kayıt başına değil 50 kayıtta bir istek atar; Bildirimler sayfasının tür seçenekleri dil değişince güncellenir.
- **Demo dosya alanları sınırlandı.** Basit CRUD ve Drawer Form'da yalnızca PNG, JPEG, WebP ve PDF, dosya başına en fazla 1 MB; sınır yoktu, demo hesabı HTML bile yükleyebiliyordu. Kural formda, sunucuda ve PocketBase'de (`src/lib/app/demo-data.ts` → `DEMO_FILE`). **Yükseltme:** yeni migration `1797955200_demo_file_limits.js`, PocketBase yeniden başlayınca uygulanır; `demo_crud`'un kayıtlı dosyalarına dokunmaz. Test (form-inputs).
- **Basit CRUD: yapay bekleme kaldırıldı.** `getList` ve `getOne` her istekte 300 ms bekliyordu; bu listeyi kullanan bütün tablo demoları hızlandı.
- **Odak: silmeden sonra sıradaki kaydın "Sil" düğmesine geçebiliyordu.** Silme hızlı bitince, onay penceresi kapanış animasyonundan sonra kaldırılırken odağı tablodan geri çekiyordu. `focustrap` artık odağı yalnızca hâlâ pencerenin içindeyse ya da boştaysa geri verir. Test (datatable).
- **Testler:** menü araması testleri, "CRUD" ya da "İzin" içeren sayfa ekleyen depolarda da geçer (acl-ui, menu-search).

## [0.2.2] - 2026-12-16

### Eklendi

- **Geliştirici araçları:** `npm run dev`'de sayfanın sol altında Vite DevTools düğmesi, içinde Svelte tools (bileşenler, reaktiflik, rotalar). İlk açılışta terminaldeki tek kullanımlık kod istenir. Düğmenin simgeleri için CSP'de `api.iconify.design` adresine yalnızca geliştirmede izin verilir; canlı derlemeye eklenmez. Kapatmak için: `vite.config.ts` → `devtools` ve `svelteDevtools()`.

### Düzeltildi

- **Form girdileri:** boş açılan zorunlu alanlar (Number, Select, Relation; sıfırlamadan sonra File da) kullanıcı bir şey yapmadan "Bu alan gereklidir." göstermez. Hata, alan değişince ya da form gönderilince çıkar. Boş zorunlu Select açılışta `aria-invalid` ve kırmızı kenarlık almaz. **Kendi form sarmalayıcınız varsa:** `formField.track()` + `field.set()` yerine `formField.write(value, initial)`, `formField.validate()` yerine `formField.validate(initial)` kullanın ([d00](docs/tr/d00_core.md#useformfield)). Test (form-inputs).
- **Testler:** bu depoyu temel alan uygulamaların eklediği modüller, sayfalar, izinler ve uygulama adı (`app_name`) yetki testlerini bozmaz. Yapı denetimleri bütün kaynaklarda sürer; "Herkes → izinli" ve demo erişimi yalnızca başlangıç migration'ındaki kaynaklarda aranır (`tests/e2e/helpers/initial-acl.ts`). Test yardımcısı `pageExists` parametreli rotaları (`[id]`) tanır. Parametreli sayfanın her değeri ayrı bir kaynak olabilir (`/app/x/[table]` için `/app/x/a`, `/app/x/b`).
- **Testler:** tarih hücresi testleri, ilk satırın rastgele üretilen tarihi boş olunca temiz kurulumda (ör. CI) kalmaz; tarihi dolu ilk satır kullanılır (datatable).

## [0.2.1] - 2026-12-11

### Eklendi

- **Güvenlik başlıkları:** içerik güvenlik politikası (CSP; `vite.config.ts`, SvelteKit her istekte nonce üretir, `app.html` tema betiği de alır; kaynaklar yalnızca kendi adresten, başka site çerçeveye alamaz), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, canlıda HSTS (`hooks.server.ts`). Dış kaynak eklerken CSP'ye ekleme: d05. Test (landing).

## [0.2.0] - 2026-12-11

İlk herkese açık sürüm.

### Yükseltme notları (`0.2.0-alpha.N` kurulumlarından)

İlk kurulumda bu adımlar gerekmez.

- **Oturum çerezi:** adı `sess`'ten `slc_sess`'e değişti (`SESSION_COOKIE` ile ayarlanır). Kullanıcılar bir kez yeniden giriş yapar.
- **Migration'lar:** tek snapshot'ta birleşti; geliştirme migration'ları silindi. Var olan veritabanında bir şey yapmanız gerekmez: uygulanmış migration'lar yeniden çalışmaz, eksik dosyalar hata vermez. Kendi migration'larınız varsa onları koruyun.
- **`.env.production`:** yeni `DEMO_RESET_CRON` satırı canlı demo içindir; kendi kurulumunuzda silin (yoksa `demo_crud` ve demo rolündeki kullanıcıların bildirimleri her gece sıfırlanır).

### Eklendi

- **Sayfa yapısı:** her sayfa üç dosyadan oluşur: `page.shared.ts` (şemalar), `page.remote.ts` (sunucu, SvelteKit remote functions: `query`, `form`, `command`) ve `+page.svelte` (arayüz).
- **Route grupları:** her route bir grupta: `(site)` tanıtım, `(auth)` giriş ve çıkış, `(app)` uygulama, `(public)` arayüzsüz açık uçlar (`/app-logo`). Adresler değişmedi.
- **Doğrulama:** alan kuralları tek yerde (valibot şeması); istemci, sunucu ve PocketBase olmak üzere üç katman. Hatalar ilgili alanın altında, seçili dilde gösterilir.
- **Form girdileri:** PocketBase alan tiplerine karşılık gelen bileşenler (Text, Textarea, Email, Url, Number, Date, Datetime, Bool, Select, Relation, File). Formun gönder düğmesi kaydetme sürerken dönen halka gösterir ve pasifleşir (`form.pending`; temel `Button`'da `loading`).
- **Veri tablosu (DataTable):** sanal kaydırma, sıralama (çoklu), filtreler, sayfalama, kolon boyutlandırma, gizleme ve sabitleme, satır seçimi, klavye ile gezinme, kopyala/yapıştır, hücre düzenleme, sağ tık menüsü, alt toplamlar; kullanıcı ayarları tarayıcıda saklanır.
- **Yetki sistemi:** kaynaklar (menü), işlemler ve rol/kullanıcı bazlı izinler; menü, düğmeler ve sayfalar izne göre süzülür, sunucu her istekte denetler. PocketBase kuralları rol adlarını saymaz, rol seviyesini (`level`, ör. admin ve üstü `>= 300`) karşılaştırır. Yönetim ekranları uygulamanın içinde.
- **Kullanıcılar ve roller:** kullanıcı (oluşturma, rol atama, giriş anahtarı, şifre belirleme) ve rol yönetimi ekranları. Seviye tavanı PocketBase kurallarında: kimse kendi seviyesinden yüksek kullanıcıyı ya da rolü yönetemez, yüksek rol veremez; kendini kilitlemeye karşı ek kurallar. Rol seviyesi tipin aralığında olmalı (admin 300–399…); kullanıcı ve rol düzenleme yalnızca drawer'da, roller kayıt seçicisiyle (Relation); kullanıcının ad ve soyadı zorunlu, görünen adı (label) bunlardan üretilir.
- **Bildirim gönderen:** `from_label` PocketBase hook'unda gönderenden (`from`) yazılır (istemcinin değeri yok sayılır, panelden kayıtta da; gönderenin adı yoksa e-postası); gönderenin oturumdaki kullanıcı olmasını kural denetler.
- **Demo kullanıcısı:** uygulama ayarlarını güncelleyemez ve tüm bildirimleri kaldıramaz; günde 5 silme, 5 bildirim gönderme ve 5 form girişi yapabilir (sayaç tarayıcıda). Bildirimin başlığını ve metnini yazamaz: yalnızca türü seçer, içeriği sunucu rastgele (lorem ipsum) üretir; başlıklı gönderim demo kullanıcısına sunucuda da kapalı.
- **Canlı demonun gece sıfırlanması:** `DEMO_RESET_CRON` tanımlıysa (canlı demoda `.env.production`, her gece 01:00 UTC) PocketBase hook'u demo rolündeki kullanıcıların bildirimlerini siler, `demo_crud`'ı 10.000 rastgele kayıtla yeniden kurar. Kendi kurulumunuzda satırı silin.
- **Giriş ve çıkış:** remote fonksiyon değil, form action (giriş enhance ile, giriş sayfası `ssr = false`; başarıda tam sayfa yüklemesi; giriş formu adres çubuğundaki yoldan bağımsız olarak `/login`'e gönderilir; PocketBase istek sınırı aşılınca "Çok fazla deneme" mesajı); başka bir kullanıcıyla girildiğinde menü ve düğmeler önceki kullanıcının yetkileriyle çizilmez. Oturum çerezinin adı `SESSION_COOKIE` ile ayarlanır (varsayılan `slc_sess`; önceden sabit `sess`, ad değişince kullanıcılar bir kez yeniden giriş yapar). Oturum yalnızca PocketBase token'ı reddederse silinir; PocketBase kesintisinde (kapalı, yeniden başlıyor, 429) oturum kapanmaz.
- **Giriş ve çıkıştan sonra geri/ileri tuşu:** sayfalar (`(public)` dışında) tarayıcı önbelleğine alınmaz (`no-store`), önbellekten dönen sayfa yeniden yüklenir; çıkıştan sonra uygulama sayfaları girişe döner, tanıtım sayfası oturumsuz hâliyle gelir. Sayfa isteği sunucuda yönlendirilir: oturumsuz uygulama sayfası girişe, oturumlu giriş sayfası uygulamaya (boş kabuk bir an bile görünmez).
- **Tablo silmeleri:** promise toast; silme sürerken "Siliniyor…", bitince aynı toast başarı ya da hata mesajına döner (yükleniyor toast'u kapatılsa da sonuç yeni toast olarak gelir).
- **Yeni sürüm bildirimi:** yayından sonra açık sekmede "Yeni sürüm yayınlandı" bildirimi (Yenile düğmesiyle); sonraki sayfa geçişi tam yükleme olur, sekme eski kodla kalmaz.
- **Menü:** veritabanından gelir; menü ağacı, konum çubuğu ve sayfa araması (Ctrl+K).
- **Canlı bildirimler:** PocketBase gerçek zamanlı akışı ve SvelteKit `query.live` ile anında bildirim ve okunma durumu.
- **Uygulama ayarları:** uygulama adı, logo, varsayılan dil ve tema, bakım modu.
- **Arayüz:** Türkçe ve İngilizce, açık/koyu/sistem teması ve yüksek kontrast, toast ve tooltip, onay penceresi, drawer (native `<dialog>`; animasyon yalnızca CSS ile, kapanışta beklenmez: onay penceresi ve diyaloglar açılıp kapanırken, drawer açılırken kayar).
- **Güvenlik yaklaşımı:** tarayıcı PocketBase'e doğrudan bağlanmaz; tüm istekler SvelteKit sunucusundan geçer, her istek için ayrı PocketBase istemcisi kullanılır. Ziyaretçinin IP'si (PocketBase istek sınırı için) istemcinin yazdığı başlıklardan değil, `ADDRESS_HEADER` ayarıyla (Cloudflare arkasında `CF-Connecting-IP`) çözülür ve PocketBase'e tek değer olarak iletilir.
- **Testler:** Playwright ile uçtan uca testler (`npm run test:e2e`).
- **Dağıtım:** Docker imajları (`Dockerfile.app`, `Dockerfile.pb`) ve Docker Compose dosyaları.
- **Paylaşım önizlemesi:** tanıtım sayfasında Open Graph ve X kartı etiketleri (sunucuda çizilir, adresler mutlak), seçili dile göre 1200×630 paylaşım görseli (`static/images/og`). `robots.txt` tanıtım sayfasını açar (önceden her şey kapalıydı; X kart göstermiyordu), uygulama ve giriş kapalı. `app.html`'deki eski `description` kaldırıldı (sayfada iki tane çıkıyordu); tanıtım sayfasının başlığı uygulama adı + "SvelteKit + PocketBase başlangıç altyapısı".
- **Migration'lar tek snapshot'ta:** şema `1757071360_initial_snapshot.js`'te, başlangıç verisi `_initial_` dosyalarında; geliştirme sırasındaki migration'lar silindi. Temiz kurulum öncekiyle aynı şemayı ve veriyi kurar. Önceki bir alfa sürümüyle kurulmuş veritabanında bir şey değişmez (uygulanmış migration'lar yeniden çalışmaz).
- **Bağımlılıklar:** PocketBase 0.43.1 (Docker imajları; açılışta veritabanını kendisi yükseltir), SvelteKit 3.5, Svelte 5.60, Vite 8.4, Valibot 1.6, Playwright 1.66, @vitejs/devtools 0.9 ve diğer küçük sürümler; `npm audit` açığı yok.
- **Docker:** PocketBase imajları derlendiği mimariye göre indirir (`TARGETARCH`: amd64 ya da arm64; Apple Silicon ve ARM sunucular). `npm run slc:production:docker` (üretim imajlarını yerelde deneme) PocketBase'i `.env.local` portunda başlatır; önceden imajdaki sabit 8097 ile 8098 çeliştiği için sağlık kontrolü geçmiyor, uygulama açılmıyordu.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`): her push ve pull request'te check, lint, build; PocketBase Docker'da açılıp uçtan uca testler ve PocketBase tiplerinin şemayla aynı olduğunun kontrolü. README'de durum rozeti; PocketBase indirmesi zaman aşımına uğrarsa 3 deneme. Testler sistem dilinden bağımsız: Chromium Türkçe yerel ayarla başlar (sayı ve tarih alanları).
- **Güvenlik politikası:** `SECURITY.md` (TR: `SECURITY.tr.md`): desteklenen sürümler, açıkların GitHub üzerinden özel bildirimi, kapsam ve canlı demoda yük testi yapılmaması.
- **Belgeler:** Türkçe ve İngilizce teknik belgeler (`docs/tr`, `docs/en`), kurulum ve dağıtım rehberleri; uygulama sayfalarında seçili dile göre **Belge** ve sayfanın koduna giden **Kod** bağlantıları.

[Yayınlanmamış]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.5...HEAD
[0.2.5]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/releases/tag/v0.2.0
