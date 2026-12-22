# Uygulama Yerleşimi, Menü ve Yetki

> **Belge tarihi:** 2026-11-27 · **Sürüm:** `v0.2.0-alpha.235` · **Commit:** `0742eb0`
>
> Bu belge uygulama iskeletini, menü ağacını ve yetki sistemini bu tarihteki hâliyle anlatır. Sonraki değişiklikleri görmek için:
>
> ```bash
> git log --oneline 0742eb0..HEAD -- src/lib/app/acl src/lib/app/menu src/lib/server/acl.ts src/lib/server/routes.ts src/lib/remotes/acl.remote.ts 'src/routes/(app)/app/settings/system' .slc-production/pocketbase src/lib/components/layouts src/lib/components/templates 'src/routes/(app)/+layout.svelte'
> git diff 0742eb0..HEAD -- src/lib/app/menu src/lib/app/acl src/lib/server/acl.ts src/lib/components/layouts
> ```
>
> Ayrıntılı geçmiş: [`CHANGELOG.tr.md`](../../CHANGELOG.tr.md) · Genel sayfa yapısı: [`d00_core.md`](./d00_core.md) · Tablo: [`d01_datatable.md`](./d01_datatable.md)

Uygulama tek bir iskeletten oluşur: üst çubuk, solda modül rayı, aktif modülün menü ağacı (genişletilebilir/daraltılabilir split pane) ve içerik. Menü veritabanındadır (`acl_resources`): her kullanıcı yalnızca erişebildiği sayfaları görür. Kayıtlar `parent` ile ağaca bağlanır.

- Menü: [`src/lib/app/menu/`](../../src/lib/app/menu/) (`menu.ts` kullanıcının menüsü ve başlıklar, `tree.ts` saf yardımcılar)
- Yetki: [`src/lib/app/acl/access.ts`](../../src/lib/app/acl/access.ts) (saf çekirdek), [`src/lib/server/acl.ts`](../../src/lib/server/acl.ts) (sunucu), [`src/lib/remotes/acl.remote.ts`](../../src/lib/remotes/acl.remote.ts) (`getMyAccess`)
- İskelet: [`src/lib/components/layouts/app/`](../../src/lib/components/layouts/app/)
- Sayfa şablonları: [`src/lib/components/templates/page/`](../../src/lib/components/templates/page/) (`Page`, `Page.Header`, `Page.Main`, `Page.Footer`)
- Testler: [`menu-tree.spec.ts`](../../tests/e2e/menu-tree.spec.ts) (tarayıcısız), [`navigation.spec.ts`](../../tests/e2e/navigation.spec.ts), yetki testleri ([aşağıda](#testler)) (`npm run test:e2e`)

---

## İçindekiler

- [Yerleşim](#yerleşim)
- [Menü verisi](#menü-verisi)
- [Aktif yol](#aktif-yol)
- [Konum çubuğu (breadcrumb)](#konum-çubuğu-breadcrumb)
- [Menüde arama (Ctrl+K)](#menüde-arama-ctrlk)
- [Menü ağacı (`NavTree`)](#menü-ağacı-navtree)
- [Gizleme ve daraltma](#gizleme-ve-daraltma)
- [Yeni sayfa ya da modül eklemek](#yeni-sayfa-ya-da-modül-eklemek)
- [Erişilebilirlik](#erişilebilirlik)
- [Renk sistemi](#renk-sistemi)
- [Uygulama ayarları](#uygulama-ayarları)
- [Yetki sistemi](#yetki-sistemi)
- [Yol haritası](#yol-haritası)

---

## Yerleşim

```
┌───────────────────────────── üst çubuk (app-header) ─────────────────────────────┐
├────┬──────────────────────┬──────────────────────────────────────────────────────┤
│ray │ menü ağacı (NavTree) │ Veri Tablosu › CRUD › Basit CRUD ← konum çubuğu      │
│    │  MODÜL ADI           │ <main>  ← sayfa: Page                                │
│    │                      │   Page.Header   (araç çubuğu)                        │
│ ⌂  │  Giriş               │   Page.Main     (kaydırılan içerik; <div>)           │
│ ▣  │  ▾ Grup              │   Page.Footer                                        │
│ ⚙  │     Sayfa            │   Page.Drawer                                        │
│    │◀ split pane ▶        │                                                      │
└────┴──────────────────────┴──────────────────────────────────────────────────────┘
```

| Bölge      | Dosya                                | Not                                                                                              |
| ---------- | ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| İskelet    | `layouts/app/view/app-layout.svelte` | `(app)/+layout.svelte` bunu çizer. Modüllerin ayrı layout dosyası **yoktur**.                    |
| Üst çubuk  | `layouts/app/app-header.svelte`      | Odak modu, uygulama adı, arama, yenile, bildirimler, dil, tema, kullanıcı menüsü. `<nav>` değil. |
| Kullanıcı  | `layouts/app/user-menu.svelte`       | Avatar düğmesi; profil, mesajlar, ayarlar, yardım, (geliştirmede) veritabanı, sürüm, çıkış.      |
| Modül rayı | `layouts/app/app-sidebar.svelte`     | Menünün kökleri. `<nav aria-label="Modüller">`.                                                  |
| Menü ağacı | `layouts/app/nav-tree.svelte`        | Aktif modülün alt ağacı. Masaüstünde split pane'in sol bölmesi, tablette panel, mobilde drawer.  |
| Mobil menü | `layouts/app/mobile-nav.svelte`      | < 640 px: soldan açılan drawer (`<dialog>`): modüller + seçili modülün ağacı.                    |
| Arama      | `layouts/app/command-palette.svelte` | Üst çubuktaki "Ara" düğmesi ya da Ctrl+K / ⌘K. Bkz. [Menüde arama](#menüde-arama-ctrlk).         |
| Konum      | `layouts/app/breadcrumb.svelte`      | İçeriğin üstünde, her sayfada aynı yerde. Bkz. [Konum çubuğu](#konum-çubuğu-breadcrumb).         |
| İçerik     | `app-layout` içindeki `<main>`       | Sayfadaki **tek** `<main>`. Sayfa `Page` şablonlarıyla kurulur.                                  |

- **Alt menüsü olmayan modül** (ör. ana sayfa, kayıtlar): ağaç ve split pane çizilmez, içerik tüm alanı alır.

### Ekran boyutları

`global.screen` Svelte'in `MediaQuery`'si ile ölçülür (ilk karede doğru; pencere genişliği dinlenmez):

| Ekran                | Modül rayı                          | Menü ağacı                                                                                                         |
| -------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Masaüstü (≥ 1024 px) | Solda dikey                         | Split pane: sürüklenir ya da klavyeyle değişir (150–450 px), daraltılabilir; genişlik ve durum kaydedilir.         |
| Tablet (640–1023 px) | Solda dikey                         | İçeriğin üstünde açılan panel; varsayılan kapalı. Sayfaya gidince, Esc'ye basınca ya da dışarı tıklayınca kapanır. |
| Mobil (< 640 px)     | Gizli; üst çubukta **menü** düğmesi | Drawer: üstte modüller, altında seçili modülün ağacı.                                                              |

- **Mobil drawer:** alt menüsü olan modüle dokunmak sayfaya gitmez, yalnızca o modülün ağacını gösterir; sonra sayfa seçilir. Alt menüsü olmayan modül (ana sayfa) doğrudan açılır. Native `<dialog>` (`showModal`): odak içeride kalır, Esc ve dışarı dokunma kapatır, kapanınca odak menü düğmesine döner. Sayfaya gidince kapanır.
- **Sayfa yeniden kurulmaz:** içerik her boyutta split pane'in sağ bölmesinde durur; mobil ve tablette sol bölme sıfır genişliktedir. Telefonu yan çevirmek ya da pencereyi daraltmak sayfayı (ör. formda yazılanları) sıfırlamaz.
- **Üst çubuk** (h-12): solda odak modu (mobilde menü) düğmesi ve uygulama adı (≥ 768 px), ortada arama kutusu (mobilde yalnızca ikon), sağda Yenile (`refreshAll`: sayfanın verileri yeniden çekilir, tam yenileme değil), bildirim zili (okunmamış rozeti), dil (bulunulan dilin bayrağı, `icons/Flag.svelte` SVG; tıklayınca diğer dile geçer; adı bulunulan dil, ipucu geçilecek dil), tema ve kullanıcı menüsü. İkon düğmeleri ortak `.slc-icon-button` sınıfını kullanır (`s07_base.css`).
- **Yüklenirken üst çubuk:** üst çubuk ve kullanıcı menüsü sorguları beklemez (`await` yok, `<svelte:boundary>` yok): sorgu bileşen kurulurken bir kez oluşturulur, `.current` gelene kadar düğme boyutunda iskelet çizilir (yenile, bildirimler, dil: `getMyAccess`; avatar: `getUser`). Üst çubuğun geri kalanı (arama, tema, odak modu) hemen kullanılabilir.
- **Kullanıcı menüsü:** kullanıcı bilgisi gelene kadar avatar yerinde iskelet (beklemez; sorgu bir kez kurulur, `.current` okunur). `Toggler` (bottom-end) içinde WAI menu deseni: `role="menu"`, öğeler `menuitem`; açılınca ilk öğe odaklanır, ↑ ↓ Home End gezinir (sarar), Esc kapatır ve odak avatara döner. Profil, Mesajlar ve Yardım şimdilik örnek ("Yakında" bildirimi). Ayarlar yalnızca erişim varsa görünür. Testler: `user-menu.spec.ts`.
- **Karşılama panosu** (`/app`): selamlama (saat ve tarih tarayıcıda hesaplanır), özet (modül, erişilebilen sayfa, sürüm), öne çıkan bölüm kartları ve kısayollar. Kartlar kaynak anahtarıyla bağlanır (`data_table.crud.simple`, `data_table.demos.basic`…): adres veritabanından gelir, izin yoksa kart görünmez. "Sayfa ara" düğmesi `global.openSearch()` ile açar (Ctrl+K taklit edilmez: geliştirmede Vite DevTools da dinler). Ortak kart stili `.slc-card` (`s07_base.css`; koyu temada zeminden bir kat açık). Test: `acl-ui.spec.ts`.
- **Sayfa şablonu:** `Page` bir `<section>`, `Page.Header` bir `<header>`, `Page.Main` bir `<div>` (kaydırılan alan). `<main>` iskelette olduğu için sayfa kendi `<main>`'ini açmaz.
- **Sayfa başlığı:** `<Page.Header.Title />` başlığı menüden alır (sayfanın kaynağı, seçili dilde; bölümün "Giriş" sayfasında — anahtarı `.intro` ile biten — bölümün adı) ve sekme başlığını (`<title>`, "Sayfa - Uygulama") `<TabTitle>` ile ayarlar. `title`/`description` ile değiştirilebilir, children sağa yaslı eylemlerdir.
- **Sekme başlığı:** başlığını kendisi çizen sayfalar (`Page.Header.Table` gibi) `<TabTitle />` ekler (`#lib/components/templates`). Başlık verilmezse menüdeki ad kullanılır (menü, konum çubuğu, sayfa başlığı, sekme ve Excel dosyasının adı aynı ad); `title` ve `description` ile değiştirilebilir.
- **Bölüm girişi:** `<Page.Main.Index />` bulunulan "Giriş" sayfasının bölümündeki diğer sayfaları kart olarak listeler (kullanıcının menüsünden, yalnızca erişebildikleri); alt gruplar kendi başlığıyla, grup başlığı grubun "Giriş" sayfasına bağlanır. Grapes, CRUD, Veri Tablosu → Demolar, Ayarlar ve Sistem giriş sayfaları yalnızca bu ikisinden oluşur.
- **Boş durum:** `<Page.Main.Empty />` (varsayılan "Yakında"; `icon`, `title`, `description`, children). `Page.Main.Panel` ortak `.slc-card` stilini, `Page.Footer` kenarlıklı alt çubuk stilini kullanır.

---

## Menü verisi

Menü `acl_resources` koleksiyonundaki menü kaynaklarıdır (`module`, `group`, `page`). İskelet `getMyAccess()` ile kaynakları ve kullanıcının etkin izinlerini alır, `buildAppMenu(resources, access)` ile ağacı kurar:

| Alan (`acl_resources`) | Menüde anlamı                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `key`                  | Düğüm id'si (`data_table.crud.simple`). Açık/kapalı grup tercihi ve başlık çevirisi bu anahtarla.                    |
| `parent`               | Üst kaynak; boşsa **modül** (rayda görünür, `icon` zorunlu).                                                         |
| `label`                | Başlık. Çeviri dosyasında `menu.<key>` varsa o gösterilir (`menuTitle`); yoksa `label` (ekrandan eklenen kaynaklar). |
| `href`                 | Sayfa adresi. Grupta ve alt menüsü olan modülde boştur; raydaki modül bağlantısı ilk erişilebilen sayfadır.          |
| `match`                | `exact` (yalnızca bu adres) ya da `prefix` (alt adresler de: `/app/x/[id]`). Sayfa koruması bunu kullanır.           |
| `sort`                 | Kardeşler arasında sıra (küçük önce). Aralıklı verin (10, 20…).                                                      |
| `hidden`, `active`     | Gizli sayfa menüde görünmez ama korunur; pasif kaynak hiç yoktur (sayfası da açılmaz).                               |

- **Budama:** erişilemeyen sayfalar ve altında erişilebilen sayfa kalmayan başlıklar menüde görünmez. Kullanıcıya bir modülden yalnızca tek sayfa verilirse raydaki ikon doğrudan o sayfaya gider.
- **Yetim ve döngü:** üst kaydı olmayan ya da döngüdeki kayıtlar köklerden ulaşılamadığı için ağaca girmez; uygulama çökmez.

> [!NOTE]
> Rotalar dosya tabanlıdır (`src/routes`); menü yalnızca bağlantı verir, rota üretmez. Her kaynağın `href`'inin gerçek bir `+page.svelte`'ye karşılık geldiğini, her modülün ikonu olduğunu ve her menü kaynağının `tr.ts` / `en.ts`'te `menu.<key>` çevirisi olduğunu [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts) denetler (`(group)` klasörleri adreste görünmez).

---

## Aktif yol

`findActivePath(menu, page.url.pathname)` kökten aktif sayfaya kadar olan düğümleri döndürür: `[modül, …, sayfa]`.

- **Eşleşme:** `href` adresle aynıysa ya da adres onun alt adresiyse (`/app/data-table` → `/app/data-table/crud`; `/app/data` eşleşmez). Sondaki `/` önemsizdir; hash ve sorgu dikkate alınmaz.
- **En uzun `href` kazanır** (en özel sayfa). Eşitlikte daha derindeki düğüm: modülün kendi adresi ile "Giriş" yaprağı aynı olduğunda yaprak seçilir.
- **Menüde olmayan alt sayfa** (ör. `/app/data-table/crud/yok`): en yakın üst menü öğesi seçilir.

Yolun ilk düğümü raydaki **aktif modüldür**; son düğüm ağaçta `aria-current="page"` alır; aradaki gruplar varsayılan olarak açılır. Ray ve ağaç aynı kuralı kullanır.

---

## Konum çubuğu (breadcrumb)

İçerik alanının üstünde, her sayfada aynı yerde (`<main>`'in hemen üstü): **Veri Tablosu › CRUD › Basit CRUD**.

- **Yol sayfanın kaynağından** çıkarılır, menüden değil: `resourceTrail(resources, path)` sayfa kaynağını bulur (`findPageResource`) ve `parent` ile köke çıkar. Menüde gizli sayfa ve alt adresler (`match: 'prefix'`) da doğru yolu verir; menüdeki "en yakın öğe" yöntemi kardeş "Giriş" sayfasını üst öğe sanabilirdi.
- **Modül** bağlantısı raydaki gibi ilk erişilebilir sayfaya gider (`firstHref`; modül kullanıcının menüsünde yoksa bağlantısız). **Grup** düz metin (sayfası yok). **Son öğe** bulunulan sayfa (`aria-current="page"`, bağlantısız).
- **Başlıklar** menüyle aynı: `menu.<key>` çevirisi, yoksa kaynağın adı.
- **Dar ekran** (< 640 px): yalnızca son iki öğe, öncesi `…`.
- Kaynağı olmayan adreste (403) çubuk gösterilmez.

---

## Menüde arama (Ctrl+K)

Üst çubuktaki **Ara** düğmesi ya da **Ctrl+K / ⌘K** bir arama penceresi açar; yazdıkça sayfalar süzülür, Enter seçili sayfayı açar.

- **Liste kullanıcının menüsüdür** (`buildAccessMenu` → `menuEntries`): erişemediği sayfa listede hiç yoktur. Sayfası olan her düğüm bir sonuçtur (yaprak sayfalar ve alt menüsüz modüller); her sonuç başlığı ve yolu ile gösterilir ("Yetkiler — Ayarlar › Sistem").
- **Arama** ([`app/menu/search.ts`](../../src/lib/app/menu/search.ts), saf): Türkçe normalizasyon (`normalizeStringForTurkishSearch`: "GIRIS" → Giriş, "ogrenci" → Öğrenci). Seçili dildeki başlıkta, kaynağın adında (`label`), anahtarında ve yolunda arar; sorgunun her kelimesi geçmeli. Sıralama: başlık sorguyla başlıyor → başlıkta bir kelime sorguyla başlıyor → başlıkta geçiyor → yalnızca ad / anahtar / yolda; eşitlikte menü sırası. En fazla 50 sonuç.
- **Klavye:** ↑ ↓ ve Tab / Shift+Tab (sonda başa döner), Ctrl+Home / Ctrl+End, Enter açar, Esc kapatır. Tab odağı pencereden çıkarmaz (native modal `<dialog>` tek odaklanabilir öğede Tab'i tarayıcıya bırakıyordu). Odak arama kutusunda kalır; seçili sonuç `aria-activedescendant` ile bildirilir (WAI combobox + listbox). Fare: üzerine gelince seçilir, tıklayınca açılır.
- **Pencere** native `<dialog>` (`showModal`): odak tuzağı ve Esc tarayıcıdan; dışarı tıklama kapatır; kapanınca odak açan öğeye döner. Pencere ve arka plan temaya göre: koyu temada kenarlık (`--line-strong`) ve daha koyu arka plan, yoksa koyu pencere koyu sayfadan ayrışmaz.

> [!NOTE]
> **Geliştirme sunucusunda Ctrl+K'yı Vite DevTools yakalar** (kendi komut penceresi; pencere düzeyinde, sayfadan önce). Üretimde DevTools yoktur, Ctrl+K çalışır. Geliştirmede "Ara" düğmesi kullanılır; testler de pencereyi düğmeyle açar. DevTools'un kısayolu kendi ayarlarından değiştirilebilir.

---

## Menü ağacı (`NavTree`)

```svelte
<NavTree {module} {activeIds} {activeId} expanded={global.menuExpanded} onToggle={global.setExpanded} />
```

| Prop        | Anlamı                                                       |
| ----------- | ------------------------------------------------------------ |
| `module`    | Aktif modül düğümü; ağacın üstünde başlık olarak da görünür. |
| `activeIds` | Aktif yoldaki düğümlerin id'leri (grupları açmak için).      |
| `activeId`  | Aktif sayfanın düğümü (`aria-current="page"`).               |
| `expanded`  | Kullanıcının açıp kapattığı gruplar (`id → açık mı`).        |
| `onToggle`  | Grup açıldı/kapandı (`global.setExpanded`: kaydeder).        |
| `heading`   | Modül adını başlık olarak göster (varsayılan `true`).        |

- **Derinlik sınırsız**; özyinelemeli bir snippet ile çizilir. Grubun üst kaydı modül ya da başka bir grup olabilir (sayfa her zaman yapraktır).
  - **Modülün altındaki grup bölüm başlığıdır** (kalın, küçük yazı, ok sağda); öğeleri başlığın altında girintisiz.
  - **İç içe grup menü öğesi gibi çizilir** (bağlantılarla aynı yükseklik ve hiza, normal yazı); ok solda, ikon sütununda: grubun adı kardeş sayfaların adıyla aynı hizada.
  - **İç içe grubun alt öğeleri** girintili ve sol çizgili (`.slc-nav-nested`); çizgi grubun okunun ortasından iner, her seviye bir öncekinin altından başlar.
  - **Örnek:** Geliştirme → Ağaç Örneği, dört seviye (migration `1757107394_initial_acl.js`; sayfalar `developments/tree/**`, ortak bileşen `TreeDemo.svelte`). Test: `menu-tree-deep.spec.ts` (açık gruplar, konum çubuğu, hiza ve girinti, aç/kapat, bölüm dizini). Arayüz 3–4 seviyeye göre tasarlandı; daha derini dar ekranda yatay alanı daraltır.
- **Grup açık mı:** kullanıcı seçtiyse onun tercihi; seçmediyse ilk seviye gruplar ve aktif sayfanın bulunduğu gruplar açık.
- **Sayfa dışarıdan seçilince** (arama, konum çubuğu, kart, bağlantı) yolundaki kapalı gruplar açılır ve tercih kaydedilir; bağlantı ağacın görünür alanına kaydırılır (görünüyorsa kaydırılmaz; ilk yüklemede, mobil menüde ve tablet panelinde de). `scrollIntoView` değil, kaydırma kabının `scrollTop`'u: Chrome `scrollIntoView` ile kaydırılan öğeyi Tab'in başlangıç noktası yapıyor (ilk Tab "İçeriğe geç" yerine ağaca gidiyordu). Yalnızca bulunulan sayfa değişince: kullanıcı o sayfanın grubunu bilerek kapatırsa geri açılmaz.
- **Tercih modül değişince ve yenilemede korunur** (`global.menuExpanded`, `localStorage`).

---

## Gizleme ve daraltma

| Düğme                                 | Durum                    | Etkisi                                                                          |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| Üst çubukta "Paneli Gizle / Göster"   | `global.hideSidebar`     | **Odak modu:** ray ve ağaç birlikte gizlenir. Ağacın kendi tercihine dokunmaz.  |
| Split pane'de "Menüyü Gizle / Göster" | `global.hidePageSidebar` | Masaüstünde yalnızca ağacı daraltır. Modül değişince ve yenilemede **korunur**. |
| Tablette "Menüyü Göster / Gizle"      | (yerel)                  | Paneli açar/kapatır; kaydedilmez, her sayfada kapalı başlar.                    |

**Ağaç genişliği** (masaüstü) bölücüden ayarlanır: sürükleyerek, ya da bölücüye odaklanıp ok tuşlarıyla (10 px, Shift ile 50 px), Home/End ile en küçük/en büyük. Çift tıklama varsayılana (330 px) döner. Değer `global.treeWidth`'te tutulur.

**Kalıcı tercihler:** `localStorage`'da `slc:layout` anahtarı: `treeWidth`, `hideTree`, `expanded` (açık/kapalı gruplar). Gizli pencerede ya da depolama engelliyken tercihler yalnızca o oturumda kalır.

---

## Yeni sayfa ya da modül eklemek

1. **Sayfa:** `src/routes/(app)/app/<modül>/…/+page.svelte` dosyasını oluştur (`Page` şablonlarıyla).
2. **Kaynak:** Ayarlar → Yetkiler → **Kaynaklar** → "Kaynak oluştur" (ya da kalıcı olması için migration): anahtar, tür `Sayfa`, üst kaynak (grup ya da modül), adres, eşleşme, sıra, işlemler (en az Erişim). Grup gerekiyorsa önce adressiz bir `Grup` oluşturup sayfayı onun altına koy. **Kaynağı olmayan sayfa açılmaz** (403). Adres ancak sayfa dosyası varken kabul edilir (1. adım önce).
3. **İzin:** Ayarlar → Sistem → **Yetkiler**: Herkes, rol ya da kullanıcı seçip Erişim (ve diğer işlemler) → İzin. Yeni kaynakta varsayılan olarak kimse yetkili değildir (developer / system hariç).
4. **Başlık:** `menu.<key>` anahtarını `tr.ts` ve `en.ts`'e ekle (en.ts `satisfies` ile tr.ts'teki her anahtarı ister). Eklenmezse kaynağın adı (`label`) gösterilir; `acl-data` testi her kaynak için çeviriyi ister.
5. **Remote fonksiyonlar:** her birinin başında `await requirePermission('<key>', '<işlem>')`.
6. **PocketBase kuralları:** yeni koleksiyonun API kuralları (list, view, create, update, delete) migration'da yazılır. Remote fonksiyondaki izin arayüz ve sunucu katmanıdır; PocketBase kuralı son katmandır.
7. **İlişki alanı varsa:** hedef koleksiyonu `RELATION_COLLECTIONS` listesine ekle ([`remotes/relations.remote.ts`](../../src/lib/remotes/relations.remote.ts)); eklenmezse kayıt seçici o koleksiyonda arama yapamaz.
8. **Denetle:** `npm run check`, `npm run test:e2e` (kaynağın sayfası, sayfanın kaynağı, çeviri var mı).

Modül için ayrı `+layout.svelte` yazmaya gerek yoktur. Modüle özgü bir şey (ör. ortak veri yükleme) gerekiyorsa yalnızca o iş için `+layout.ts` / `+layout.server.ts` eklenebilir; yerleşimi iskelet çizer.

---

## Erişilebilirlik

- **Tek `<main>`**: ekran okuyucunun "ana içeriğe atla" komutu doğru yere gider.
- **Klavye (Tab ve F6)** — [`regions.ts`](../../src/lib/components/layouts/app/regions.ts), test `keyboard-nav.spec.ts`:
  - İlk Tab **"İçeriğe geç"** (sabit konumda, odakta sol üste iner; içeriği itmez — `.slc-skip-link`); Enter odağı içeriğe taşır, sonraki Tab içeriğin ilk öğesi. Adres (`#`) değişmez: hash drawer için kullanılıyor.
  - **Sayfa değişince** odak içeriğe (`<main tabindex="-1">`, halkasız): Tab menüden değil içerikten başlar. Odak içerikteyse, adres yalnızca hash/sorguda değiştiyse ya da modal açıksa dokunulmaz.
  - **F6 / Shift+F6:** bölgeler (`data-slc-region`: üst çubuk, ray, menü ağacı, içerik) arasında. Ray ve ağaçta bulunulan sayfanın bağlantısına (yoksa menünün ilk bağlantısı), diğerlerinde ilk odaklanabilir öğeye. Görünmeyen bölge atlanır; modal açıkken çalışmaz. Son bölgeden sonra tarayıcıya bırakılır (adres çubuğu); tarayıcı F6 ile odağı geri verince ilk bölgeden sürer (Shift ile çıkıldıysa son bölge), fareyle dönülürse dokunulmaz.
  - Ray ve ağacın kaydırma kabında üstte 4 px pay: ilk öğenin odak halkası kesilmez.
  - **Odak uygulamaya hapsedilmez** (WCAG 2.1.2): sayfanın sonunda Tab ve son bölgede F6 tarayıcıya geçer. Odak tuzağı yalnızca modal pencerelerde (diyalog, drawer, komut paleti).
  - Tekrar eden duraklar yok: raydaki logo Tab sırasında değil (raydaki "Ana Sayfa" aynı yere gider); tablo tek durak (hücreler arası oklarla, kolon başlıklarına ↑ ile; Tab tablodan çıkar, bkz. d01).
- **Adlandırılmış gezinme bölgeleri:** ray `Modüller`, ağaç modülün adı (`Veri Tablosu`, `Ayarlar`…), konum çubuğu `Konum` (sıralı liste; WAI breadcrumb kalıbı). Üst çubuk gezinme bölgesi değildir.
- **Disclosure kalıbı:** gruplar `aria-expanded` taşıyan düğmeler, yapraklar `aria-current="page"` taşıyan bağlantılar. Site gezinmesi için WAI'nin önerdiği kalıp; `role="tree"` kullanılmaz (ok tuşlarıyla gezinme beklentisi yaratır, ekran okuyucularda tutarsız).
- **Gizle düğmeleri** durumlarını bildirir: odak modu `aria-pressed`, ağaç düğmesi `aria-expanded`, mobil menü düğmesi `aria-haspopup="dialog"`.
- **Bölücü** WAI-ARIA "window splitter" kalıbında: `role="separator"`, adı "Menü genişliği", `aria-valuenow/min/max` piksel; odaklanabilir, ok tuşlarıyla taşınır.
- **Mobil drawer** native `<dialog>`: odak tuzağı ve Esc tarayıcıdan gelir.
- **Menüde arama** native `<dialog>` + WAI combobox/listbox; "Ara" düğmesi `aria-haspopup="dialog"`, `aria-keyshortcuts="Control+K Meta+K"`.

---

## Renk sistemi

Üç katman; bileşenler yalnızca en üsttekini kullanır:

| Katman   | Dosya                          | İçerik                                                                                                                                                       |
| -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Palet    | `src/lib/css/s03_palette.css`  | Ham renkler (`oklch`), adlar rengi söyler: `--palette-orange-500`, `--palette-slate-100`, `--palette-night-200` (koyu tema zeminleri). Temaya göre değişmez. |
| Anlamsal | `src/lib/css/s04_semantic.css` | Roller, her biri tek satırda iki tema: `--bg-canvas: light-dark(açık, koyu)`. Saydam tonlar `color-mix(in oklab, …)`.                                        |
| Tailwind | `src/lib/css/s08_theme.css`    | Anlamsal değişkenler sınıf olur: `bg-canvas`, `text-fg-muted`, `border-line`, `bg-accent`… Tailwind'in hazır renkleri yok.                                   |

**Tema:** `.dark` sınıfı (`theme-toggle`, `app.html`) yalnızca `color-scheme`'i çevirir; renkler `light-dark()` ile kendiliğinden gelir. `dark:` varyantı ve `.dark` kuralı yazılmaz. Bir bölüme `color-scheme: dark` vermek içini koyu temaya çevirir.

**Renk geçişi yok:** renk, zemin, kenarlık, gölge için CSS geçişi (`transition-colors`, `transition: background-color …`) kullanılmaz; tema değişince bu özellikler eski renkten yenisine kayar ve ekran bir an parlar. Hover rengi anında değişir. Geçiş yalnızca konum, boyut ve saydamlıkta (`transition-transform`, `transition-opacity`). Bir hover'da gecikme gerekiyorsa geçiş yalnızca `:hover` kuralına yazılır, renk `0s` (bkz. split-pane bölücüsü). Test: `theme.spec.ts` (tema değişince renk geçişi başlamaz).

**Hangi ad ne zaman:**

- Zemin: `bg-chrome` (üst çubuk, ray, menü ağacı), `bg-canvas` (içerik, drawer), `bg-card` (kart, tablo kartı), `bg-overlay` (popover, diyalog, toast), `bg-input`, `bg-muted` (tablo başlığı, çip, iskelet), `bg-subtle` (hafif tonlu bant: alt çubuk, girdi eki, liste alanı), `bg-sunken` (bölümlü düğme rayı), `bg-inverse` (tooltip), `bg-backdrop` (diyalog perdesi).
- Metin: `text-fg` (ana), `text-fg-muted` (ikincil, etiket), `text-fg-subtle` (yalnızca önemsiz bilgi, ikon), `text-fg-inverse`.
- Kenarlık: `border-line` (varsayılan, tüm öğelerde), `border-line-strong` (girdi, kart çerçevesi). Saydamdır, her zeminde bir ton ayrışır.
- Etkileşim: `hover:bg-hover`, `active:bg-active`, seçili öğe `bg-selected` (ya da `.slc-nav-current`), odak `outline-focus`.
- Niyetler (`accent`, `danger`, `success`, `warning`, `info`) aynı kalıpla: dolgu `bg-danger text-danger-fg`, yumuşak `bg-danger-soft text-danger-text`, kenarlık `border-danger-line`. Marka için ek olarak `accent-hover`, `accent-active`, `accent-soft-hover`, `accent-glow`.
- Ara tonlar için opaklık eki: `bg-danger/20`, `hover:border-fg/30`.
- `Button` renkleri de niyet adlı: `accent` (varsayılan), `neutral`, `success`, `warning`, `danger`, `info`; `formInput.Button type="submit"` varsayılan dolu; kaydetme sürerken (`form.pending`) kendiliğinden dönen halka gösterir ve pasifleşir (`loading` ile ezilebilir). Temel `Button`'da `loading`: başta dönen halka (`startIcon` yerine), `disabled`, `aria-busy`.

**Yüksek kontrast:** işletim sisteminde "kontrastı artır" açıksa (`prefers-contrast: more`) s04 sonundaki blok ikincil metni, kenarlıkları ve odak halkasını koyulaştırır; bileşenlerde ek iş gerekmez.

**Yeni rol gerekirse** (ör. yeni bir yüzey türü): önce s04'e iki temalı değişken, sonra s08'e `--color-<ad>` eşlemesi, `tests/e2e/color-contrast.spec.ts`'e metin/zemin çifti. Geliştirme → Giriş sayfası anlamsal renkleri (geçerli temada) ve paleti gösterir.

**Testler:** `color-tokens.spec.ts` kaynakları tarar (numaralı renk sınıfı, eski değişken, `dark:`/`.dark`, palet doğrudan kullanımı, `srgb` karışımı yok); `color-contrast.spec.ts` iki temada WCAG oranlarını ölçer (ana metin 7, metin 4.5, ikincil ve metin dışı 3); `theme.spec.ts` `color-scheme`'i denetler.

## Uygulama ayarları

Ayarlar türüne göre üç yerde tutulur:

| Tür                                     | Örnek                                     | Nerede                                      |
| --------------------------------------- | ----------------------------------------- | ------------------------------------------- |
| Kurulum yapılandırması                  | sürüm, saat dilimi, gizli anahtarlar      | `src/lib/app/config.ts`, ortam değişkenleri |
| Uygulama ayarları (yönetici değiştirir) | ad, logo, varsayılan dil/tema, bakım modu | `sys_settings`                              |
| Kullanıcı tercihleri                    | tema, dil                                 | tarayıcı (çerez: `slc_theme`, `slc_lang`)   |

**`sys_settings`:** tek kayıt, sabit id `appsettings0001` (migration `1757107393_initial_settings.js`); listeleme kuralı kapalı; oluşturma, güncelleme ve silme admin ve üstü (`level ≥ 300`: `settings.system.application` → `update` izni daha düşük bir role verilse de PocketBase kaydetmez); okuma herkese açık (ad ve logo oturumsuz sayfalarda da görünür). Bu yüzden koleksiyona **gizli bilgi konmaz**. Her ayar ayrı, tipli bir kolondur: PocketBase doğrular, `npm run pb:typegen` tipleri üretir. Yeni ayar: migration'da alan, `page.shared.ts`'te şema, sayfada girdi, `PublicSettings`'te alan.

**Okuma:** `src/lib/server/settings.ts` → `getAppSettings()` bellekte tutar (60 sn; güncellemede `invalidateAppSettings()`). Kök layout her sayfaya verir (`page.data.settings`); istemcide `src/lib/app/settings.ts`: `appName()` (boşsa çeviri dosyasındaki ad), `appLogo()` (yoksa varsayılan görsel), `appSettings()`.

**Uygulandıkları yer:**

- Ad ve logo: üst çubuk, ray, sekme başlığı (`Page.Header.Title`), giriş ve tanıtım sayfası. Logo `/app-logo?v=<updated>` rotasından (PocketBase adresi dışarı açılmaz; SVG için `sandbox` CSP).
- Paylaşım önizlemesi: tanıtım sayfası (`(site)/+page.svelte`) Open Graph ve X kartı etiketlerini sunucuda çizer (botlar JS çalıştırmaz): başlık uygulama adı + `landing_share_title`, açıklama `landing_subtitle`, görsel seçili dile göre `static/images/og/og-<dil>.png` (1200×630), adresler mutlak (`page.url.origin`, canlıda `ORIGIN`). Görsel uygulama ayarlarından gelmez: kendi uygulamanızda bu iki dosyayı değiştirin. [`robots.txt`](../../static/robots.txt) tanıtım sayfasını açar (X'in kart botu robots.txt'ye uyar), `/app`, `/login`, `/logout`'u kapatır. Test: `landing.spec.ts`.
- Dil ve tema: kullanıcının tercihi çerezde (`slc_lang`: `tr`/`en`, `slc_theme`: `light`/`dark`/`system`; [`app/preferences.ts`](../../src/lib/app/preferences.ts)), yoksa uygulama ayarlarındaki varsayılan. `hooks.server.ts` geçerli değeri HTML'e yazar (`app.html`: `%slc.lang%`, `%slc.theme%`, `%slc.themeClass%`, `window.__slc`) ve `page.data.lang` olarak verir; tanıtım sayfası (SSR) tercih edilen dilde ve temada sunucuda çizilir; giriş ve uygulama (`ssr = false`) tarayıcıda çizilir ama `<html>`'deki dil ve tema yine sunucudan gelir. Tam sayfa yenilemede dil sıçraması olmaz. `system` temasını sunucu bilemez, `app.html`'deki betik boyamadan önce çözer. Tercih yalnızca kullanıcı seçince yazılır (dil ve tema düğmeleri; 1 yıl, `SameSite=Lax`, `httpOnly` değil). Varsayılan dil İngilizce (`en`; migration `1757107393_initial_settings.js`, kodda yedek değer de `en`). Sayfaların HTML'i çereze göre değiştiği için herkese açık (CDN) önbelleğe alınmamalı; sayfalar zaten `no-store` ile döner (`hooks.server.ts`, `(public)` hariç). E2E testleri Türkçe arayüzle yazıldığı için test tarayıcıları `slc_lang=tr` çereziyle başlar (`tests/e2e/helpers/session.ts`: `NO_SESSION`, `setPreference`; `auth.setup.ts`).
- Bakım modu: `(app)/+layout.server.ts`; ayarları güncelleme izni (`settings.system.application` → `update`) olmayan kullanıcı uygulama yerine bakım ekranını görür. Remote fonksiyonlar da `requirePermission` ile `503 error_maintenance` döner: sayfa açık kalsa ya da uç doğrudan çağrılsa da işlem yapılamaz. Yalnızca oturum isteyen uçlar (`requireUser`: yetki bilgisi, kayıt seçici) ve PocketBase API'si bakımda da çalışır.

**Testler:** `app-settings.spec.ts` (ad, varsayılan dil ve tema, bakım modu, logo, form davranışı, PocketBase kuralı; değerleri geri yazar).

## Yetki sistemi

> Durum: **3a** (veritabanı), **3b** (saf çekirdek) ve **3c** (uygulanması: menü, sayfa koruması, `requirePermission`) **3d** (yetki ekranı) ve **3e** (kaynak ve işlem düzenleme ekranı) tamam.

Menüden gidilen her yer ve uygulama özellikleri için izinler; rollerden gelir, kullanıcıya özel izinler rolleri ezer. Üç koleksiyon, var olan `acl_roles` ve `sys_users.role` (çoklu rol) üzerine:

| Koleksiyon        | Ne tutar                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `acl_actions`     | İşlem kataloğu: `access`, `list`, `view`, `create`, `update`, `delete`, `export`… (`key`, `label`, `sort`)                                                                                                         |
| `acl_resources`   | Yetki verilebilen her şey: menü (`module` / `group` / `page`) ve uygulama özellikleri (`feature`, ör. `app.language`). Menü ağacı (`parent`), `href`, `match`, `hidden`, `actions` (bu kaynakta anlamlı işlemler). |
| `acl_permissions` | Bir satır = kaynak + işlem + özne + `effect` (`allow` / `deny`). Özne: `role`, `user` ya da ikisi boşsa **Herkes**.                                                                                                |

- **Satır yoksa belirtilmemiş:** üçüncü bir değer saklanmaz; ekrandaki "rolden gelsin" satırın silinmesidir.
- **Tekil hücre:** `(resource, action, role, user)` tekil indeks. Kaynak, işlem, rol ya da kullanıcı silinince izinleri de silinir (cascade).
- **Yeni izin türü** (ör. "ayar yapabilir") koleksiyona alan eklemeden: `acl_actions`'a bir kayıt, ilgili kaynağın `actions` listesine eklenir.
- **Rol seviyesi (`acl_roles.level`):** kurallar rol adlarını saymaz, seviyeyi karşılaştırır. demo 0, user 100, superuser 200, admin 300, superadmin 400, system 500, developer 600; yeni bir rol araya bir seviyeyle girer (ör. 250) ve kurallara dokunmak gerekmez. "Aktif, admin ve üstü" kuralı: `@request.auth.id != "" && @request.auth.role.status ?= "active" && @request.auth.role.level ?>= 300`.
- **Kurallar (PocketBase):** okuma giriş yapmış ve rolü aktif kullanıcı (izinlerde yalnızca kendi satırları, rolünün satırları ve Herkes satırları; admin ve üstü hepsini; `acl_roles`'ta herkes kendi rollerini, seviyesi 0 olan demo rolü ile admin ve üstü hepsini); yazma admin ve üstü roller (`level ≥ 300`). `sys_users`: herkes kendini, admin ve üstü roller tüm kullanıcıları görür (yetki ekranında kişisel izin için).

### Kullanıcılar ve roller

**Ayarlar › Kullanıcılar ve Roller** altında iki ekran: **Kullanıcılar** (`sys_users`) ve **Roller** (`acl_roles`). Hücre düzenleme yoktur: kayıt drawer'da düzenlenir (satıra çift tıklama, Enter ya da kalem). Kullanıcının rolleri kayıt seçicisiyle (Relation) seçilir; `acl_roles` seçicinin izin listesindedir (`relations.remote.ts`), okuma PocketBase list kuralına tabidir. Seçici kendinden yüksek rolleri de gösterir; verilmeye çalışılınca tavan hatası Roller alanının altında çıkar. Alan adları PocketBase ile aynıdır; `verified` giriş anahtarıdır (koleksiyonun auth kuralı `verified = true`). Yazma admin ve üstü roller içindir; Herkes ekranları görür ama PocketBase kuralı gereği normal kullanıcı yalnızca kendini görür.

**Seviye tavanı** (yetki yükseltmeye karşı): kimse kendi seviyesinden yüksek bir kullanıcıyı ya da rolü yönetemez, yüksek seviyeli rol veremez. Admin; developer'ı düzenleyemez, şifresini değiştiremez, silemez, kimseye developer rolü veremez, 300'ün üstünde rol oluşturamaz. Tavan PocketBase kurallarındadır, sunucu aynısını önceden denetler (anlaşılır hata) ve arayüz yönetilemeyen satırda düzenle ve sil düğmelerini göstermez.

| Kural                                          | İfade                                                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Hedef kullanıcı (`update`, `delete`, `manage`) | `role:length = 0 \|\| @request.auth.role.level >= role.level`                                                                     |
| Verilen roller (`create`, `update`)            | `@request.body.role:isset = false \|\| @request.body.role:length = 0 \|\| @request.auth.role.level >= @request.body.role.level`   |
| Rol (`acl_roles`)                              | `@request.auth.role.level >= @request.body.level` (oluşturma), `>= level` (düzenleme, silme)                                      |
| İzin satırı (`acl_permissions`)                | `role = "" \|\| @request.auth.role.level >= role.level`; kullanıcı satırında `user.role.level` ile aynısı; özne sonradan değişmez |

- **Soru işaretsiz karşılaştırma:** iki taraf da çoklu olduğunda `>=` her çift için geçerli olmalı demektir: işlemi yapanın **tüm** rolleri hedefin **tüm** rollerine eşit ya da yüksek. `?>=` ise "herhangi bir çift" olurdu ve açık bırakırdı (admin, rolleri {user, developer} olan birini yönetebilirdi). Birden çok rolü olanda en düşük rolü belirler: admin rolüne ek olarak user rolü de olan biri yalnızca 100 seviyesine kadar yönetir. PocketBase'de "en yüksek rol" ifadesi yok; bu güvenli yöndür.
- **Rolü olmayan kullanıcı:** boş kümede karşılaştırma yanlış döner; `role:length = 0` ayrıca yazılır.
- **`manageRule`:** create ve update kurallarına ek olarak çalışır; şifreyi eski şifre olmadan, e-postayı ve `verified`'ı doğrudan değiştirmeye izin verir. Aynı tavanla: admin kendinden yüksek kullanıcının şifresini değiştiremez. Yan etkisi: `emailVisibility` kapalıyken başkasının e-postasını yalnızca manageRule'u geçen görür; yönetilemeyen kullanıcının e-postası listede boş gelir.
- **Seviye tipin aralığında olmalı** (sunucuda, form gönderiminde): her tip kendi tabanından bir sonraki tipin tabanının bir eksiğine kadar geçerlidir: demo 0–99, user 100–199, superuser 200–299, admin 300–399, superadmin 400–499, system 500–599, developer 600+ (`levelRange`, rol ekranının `page.shared.ts` dosyasında). Tip ve seviye birlikte değiştiği için hücrede düzenlenemezdi (tek alan değişir; admin → superadmin iki adımda da reddedilirdi); bu yüzden rol ekranında düzenleme drawer'dadır. Aralık PocketBase kuralında yoktur (yetki değil veri tutarlılığı; güvenliği seviye tavanı sağlar): panelden elle girilen aralık dışı rol, drawer'da ilk düzenlendiğinde düzeltilir.
- **Kendini kilitlemeye karşı** (yalnızca sunucuda): kendini silemez, kendi rollerini değiştiremez, kendi girişini kapatamaz, kendi şifresini bu ekrandan değiştiremez (oturumu düşerdi); kendi rolünü silemez, pasif yapamaz, seviyesini düşüremez. Kullanıcısı olan rol silinemez.
- **Şifre alanları** `_password` ve `_passwordConfirm` adıyla gönderilir: SvelteKit alt çizgili alanları form değerleriyle istemciye geri göndermez; sunucuda `password` alanına çevrilir.

### Etkin izin

Her kaynak + işlem için sırayla: **kişisel satır** (deny rolleri ezer, allow ekler) → **aktif rollerden biri** `allow` → **Herkes** satırı → yoksa **kapalı**. Rollerde yalnızca `allow` kullanılır; engelleme kişisel düzeydedir. Seviyesi 500 ve üstü aktif rol (`system`, `developer`) her şeye izinlidir (kendini kilitlemeye karşı); tip değil seviye bakılır (`SUPER_LEVEL`). `access` yoksa diğer işlemler işlemez. Modül ve grup başlıkları, altında erişilebilen bir sayfa varsa görünür.

### Çekirdek fonksiyonlar (`src/lib/app/acl/access.ts`)

Saftır (Svelte, PocketBase ve tarayıcı gerektirmez); PocketBase'den okunan kayıtları alır.

| Fonksiyon                                                          | Ne yapar                                                                                                                                                                      |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolvePermissions({ subject, actions, resources, permissions })` | Etkin izinler: `{ 'data_table.crud.simple': ['access', 'list', …] }`. JSON'a dönüşebilir: sunucu bir kez hesaplar, istemciye gönderir.                                        |
| `can(access, key, action = 'access')`                              | İzin var mı. Remote fonksiyonlardaki kontrol de arayüz de bunu kullanır.                                                                                                      |
| `findPageResource(resources, path)`                                | Adresin kaynağı: önce birebir (`href = adres`, sondaki `/` önemsiz), yoksa `match: 'prefix'` olanlardan en uzun. Gizli sayfalar dahil; pasif kaynak yok.                      |
| `canAccessPage(resources, access, path)`                           | Sayfa açılabilir mi. **Kaynağı olmayan sayfa kapalıdır** (sıkı koruma).                                                                                                       |
| `resourceTrail(resources, path)`                                   | Konum çubuğunun yolu: sayfa kaynağından köke `[modül, …, sayfa]`; kaynak yoksa `[]`.                                                                                          |
| `buildAccessMenu(resources, access)`                               | Kullanıcının menüsü: erişilemeyen sayfalar ve altında sayfa kalmayan başlıklar budanır; gizli kayıtlar ve özellikler menüde yok. Düğüm id'si kaynak anahtarı, başlık `label`. |

`tree.ts`'e eklenenler: `pruneTree(roots, isVisible)` (kendi sayfası görünmeyen ama alt sayfası görünen düğüm bağlantısız başlık olarak kalır) ve `firstHref(node)` (raydaki modül bağlantısı: ilk görünür sayfa; kullanıcıya yalnızca "Basit CRUD" verilirse Grapes ikonu doğrudan oraya gider).

**Sıkı koruma testi:** [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts) `src/routes/(app)` altındaki her `+page.svelte`'nin veritabanındaki bir kaynakla eşleştiğini denetler. Parametreli sayfada (`/app/x/[table]`) tek değerlerin kaynakları da (`/app/x/a`) yeterlidir. Yeni sayfa eklenip kaynağı unutulursa test kırılır.

Neden PocketBase kuralı değil de sunucu kodu: "kişisel `deny` rolü ezer" mantığı PocketBase'in kural diliyle güvenilir yazılamaz (çoklu ilişkilerde koşullar aynı kayda bağlanamaz). Tarayıcı PocketBase'e erişmez (oturum çerezi `httpOnly`, istemcide PocketBase yok); her istek remote fonksiyonlardan geçtiği için kontrol orada yapılır.

### Başlangıç verisi

[`1757107394_initial_acl.js`](../../.slc-production/pocketbase/pb_migrations/1757107394_initial_acl.js) (0.2.3'e kadarki tüm migration'lar kurulum dosyalarına toplandı; şema `1757071360_initial_snapshot.js`'te):

- **İşlemler:** 7 işlem (erişim, listeleme, görüntüleme, oluşturma, güncelleme, silme, dışa aktarma).
- **Kaynaklar:** menü ağacı (alt menüsü olan modüllerin ve grupların `href`'i ve işlemi yok: raydaki bağlantı kullanıcının görebildiği ilk sayfaya gider) ve uygulama özellikleri (`app.language`, `app.notifications`, `app.notifications.remove_all`, `app.refresh`, `demo.seed`). Sayfa ve özelliklerde varsayılan işlem erişim; CRUD sayfasında yedi işlemin hepsi, uygulama ayarlarında ve İzinler'de erişim/görüntüleme/güncelleme, Kaynaklar ve İşlemler'de erişim/görüntüleme/oluşturma/güncelleme/silme.
- **İzinler:** varsayılan olarak **Herkes → her kaynağın tanımlı tüm işlemleri → allow** (demo davranışı; yetkiyi daraltmak için bu satırlar silinir ya da rollere taşınır). İstisnalar (`RULES`): yetki ekranlarında (İzinler, Kaynaklar, İşlemler), Kullanıcılar ve Roller'de ve uygulama ayarlarında Herkes yalnızca erişim ve görüntüleme, yazma işlemleri Admin ve Super Admin rollerinde; `demo.seed` kimseye verilmez (developer ve system rolleri her şeye izinli).
- **Daraltmalar** (`RULES`; demo kullanıcısı bunları yapamasın): bildirimlerde "Tümünü kaldır" (`app.notifications.remove_all`) kimseye verilmez, yalnızca system ve developer kullanır (seviye 500+, her şeye izinli); uygulama ayarlarını güncelleme (`settings.system.application` → `update`) yalnızca Admin ve Super Admin rollerinde (erişim ve görüntüleme Herkes'te). Arayüz izne bakar: düğmeler gizlenir ya da devre dışı kalır. Bakım açıkken ayarları güncelleyemeyen demo kullanıcısı bakım ekranını görür.
- **Demo kullanıcısına günlük sınır** ([`app/demo-quota.ts`](../../src/lib/app/demo-quota.ts)): aktif rollerinden biri demo aralığında (seviye 0–99, `isDemoUser`) olan kullanıcı günde 5 silme (`createRowDelete`: tüm tablolar, işlem başına bir hak), 5 bildirim gönderme ve 5 form girişi (`createFormSave({ demoQuota: 'notify' | 'form' })`) yapabilir. Demo hesabı tüm ziyaretçilerde ortak olduğu için sayaç tarayıcıda (`localStorage` → `slc-demo-quota`, gün değişince sıfırlanır): güvenlik değil, demoda kibar bir sınırdır. Yalnızca başarılı işlem hak harcar; sınır dolunca işlem gönderilmez, toast ile bildirilir. Test: [`demo-quota.spec.ts`](../../tests/e2e/demo-quota.spec.ts).
- **Demo kullanıcısının bildirimi:** Geliştirme → Bileşenler → Bildirimler sayfasında demo kullanıcısı başlık ve metin yazamaz; yalnızca türü seçer, başlığı ve metni sunucu rastgele üretir (lorem ipsum, `randomLoremNotification`: [`app/demo-data.ts`](../../src/lib/app/demo-data.ts)). Sebep: demo hesabı ortak olduğu için yazılan metin aynı hesabı kullanan herkesin zilinde görünürdü. Sunucu da denetler: başlıklı gönderim (`sendToMe`) demo kullanıcısına 403 döner, demo kullanıcısı `sendDemo`'yu kullanır.
- **Canlı demonun gece sıfırlanması** ([`pb_hooks/demo_reset.js`](../../.slc-production/pocketbase/pb_hooks/demo_reset.js)): günlük sınır tarayıcıda olduğu için ziyaretçilerin bıraktıkları periyodik olarak temizlenir: demo rolündeki kullanıcıların gönderdiği bildirimler silinir, `demo_crud` boşaltılıp (dosyaları da silinir) 10.000 rastgele kayıtla yeniden doldurulur; hepsi tek işlemde. Yalnızca `DEMO_RESET_CRON` ortam değişkeni tanımlıysa çalışır (cron biçimi, saat UTC; canlı demoda `.env.production` → her gece 01:00 UTC). Geliştirmede tanımlı değildir; kendi kurulumunuzda satırı silin ([Dağıtım — Ortam değişkenleri](./d05_deployment.md#ortam-değişkenleri)).

`sys_users` okuma kuralı (admin ve üstü diğer kullanıcıları görür) ve diğer kurallar şemada: `1757071360_initial_snapshot.js`.

### Uygulanması (3c)

Tarayıcı PocketBase'e doğrudan erişmediği için **asıl kontrol remote fonksiyonlardadır**; menü, 403 görünümü ve düğmeler yalnızca arayüzdür. Ek bir `+layout.server.ts` yoktur.

| Nerede                  | Ne                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/acl.ts`         | `getAcl()`: işlemler, kaynaklar, izinler ve kullanıcının rolleri **kullanıcının kendi oturumuyla** okunur, `resolvePermissions` ile hesaplanır. İstek başına bir kez (aynı istekteki kontroller tek okuma). Önbellek yok. `invalidateAcl()`: yetki verisi yazıldıktan sonra, `getMyAccess().refresh()`'ten önce çağrılır; yoksa yanıt yazmadan önceki izinleri taşır. |
|                         | `requirePermission(key, action = 'access')`: oturum yoksa girişe yönlendirir, bakım modunda `503 error_maintenance`, izin yoksa `403 error_forbidden`. Kaynağa bağlı olmayan, yalnızca oturum isteyen uçlarda (yetki bilgisi `getMyAccess`, kayıt seçici) `requireUser()`: bakım ve yetki denetlemez.                                                                 |
| `remotes/acl.remote.ts` | `getMyAccess()`: `{ resources, access }`. Menü, sayfa koruması ve düğmeler bundan çizilir.                                                                                                                                                                                                                                                                            |
| `app-layout.svelte`     | Menü `buildAppMenu`; `canAccessPage` false ise sayfanın yerine `Forbidden` çizilir (sayfa bileşeni kurulmaz, remote fonksiyonları çağrılmaz). Kaynağı olmayan sayfa da 403'tür.                                                                                                                                                                                       |
| Sayfa                   | `can(getMyAccess().current?.access ?? {}, key, 'create')` ile düğmeler gizlenir (ilk yükleme script'te bir kez `await getMyAccess()`). Sorgu önbellekte olduğundan yeni istek yapmaz.                                                                                                                                                                                 |

Simple CRUD örneği ([`page.remote.ts`](<../../src/routes/(app)/app/data-table/crud/simple/page.remote.ts>)):

```ts
const RESOURCE = 'data_table.crud.simple';

export const getList = query(TABLE.listParamsSchema, async (params) => {
	await requirePermission(RESOURCE, 'list'); // 🔒
	// …
});
```

| Fonksiyon                   | İşlem    | Sayfada izin yoksa                                                        |
| --------------------------- | -------- | ------------------------------------------------------------------------- |
| `getList`                   | `list`   | —                                                                         |
| `getOne`                    | `view`   | Görüntüle düğmesi yok. Güncelleme drawer'ı da kaydı okur: `view` gerekir. |
| `createForm`                | `create` | Oluştur düğmesi yok                                                       |
| `updateForm`, `updateCells` | `update` | Güncelle düğmesi yok, hücreler düzenlenemez (`onCellEdit` verilmez)       |
| `deleteRecords`             | `delete` | Sil düğmesi, sağ tık "Sil" ve Delete tuşu yok                             |

Uygulama ayarları: `getSettings` → `view`, `updateSettings` → `update` (izin yoksa Güncelle düğmesi kapalı).

- **Yüklenirken:** şablonların `boundary` özelliği ilk yüklemede ortalanmış dönen halka gösterir ([`Spinner`](../../src/lib/components/base/spinner/spinner.svelte); kısa gecikmeyle belirir, ekran okuyucuya "Yükleniyor"). Drawer başlığında küçük (`compact`).
- **Sunucu reddederse** (ör. izin sayfa açıkken kaldırıldı): şablonların `boundary` özelliği ortak [`Boundary`](../../src/lib/components/base/boundary/boundary.svelte) bileşenini kullanır; hata yalnızca o alanda (ör. drawer içinde) "Tekrar dene" ile gösterilir, sayfa kök hata sayfasına düşmez. Remote hataları boundary'ye `App.Error` biçiminde (`{ status, message, … }`) gelir.
- **`getMyAccess` senkron okunur:** script'te bir kez `await getMyAccess()` (sayfa yetki bilinmeden çizilmesin), sonra `$derived(getMyAccess().current…)`. `$derived(await getMyAccess())` yazmayın: yetki değiştiren komutlar `getMyAccess`'i aynı yanıtta tazeler; her tazelemede async iş başlatan bu ifade, aynı yanıtla gelen tablo güncellemesini (yetki matrisi) sıra karışınca kaybettiriyordu (ekranda eski değer kalıyordu; satır sayısı da değiştiğinde ve yük altında).
- **`await` sırası:** bileşen script'inde `await`'ten sonraki kod bileşen bağlamında çalışmaz (`getContext`, `createToaster`, `afterNavigate` hata verir). `await getMyAccess()` bu çağrılardan sonra, script'in **sonuna** yazılır.
- **İzin değişince:** açık oturumda menü ve düğmeler sayfa yenilenene kadar eski kalır; sunucudaki kontrol ise her istekte güncel veriyi okur.
- **Giriş ve çıkış tam sayfa yüklemesidir:** kullanıcı değişince önceki kullanıcının tarayıcıdaki yetki sorguları kalmaz (bkz. [Gezinme kuralı ve route grupları](./d00_core.md#gezinme-kuralı-ve-route-grupları)).

### Yetki ekranı (3d)

Ayarlar → Yetkiler → **İzinler** ([`permissions/`](<../../src/routes/(app)/app/settings/acl/permissions/>)). Ekran bizim bileşenlerimizle kurulur: özne seçimi `inputs/Select`, matris `DataTable`.

- **Kime (Select):** "Herkes", "Rol: …", "Kullanıcı: …". Değer `everyone` / `role:<id>` / `user:<id>`; matris sorgusunun filtresidir (`list.filter.subject` → `list.search()`).
- **Matris (DataTable):** satır = kaynak (ağaç sırası, girintili; en altta "özellik" etiketli uygulama özellikleri), kolon = işlem. Kolonlar `acl_actions`'tan çalışma anında üretilir (`act_<key>`). Kaynakta tanımlı olmayan işlemin hücresi boş ve düzenlenemez (`DataCell editable={false}`; yapıştırmada atlanır).
- **Hücre = öznenin kendi satırı:** ✓ İzin, ✕ Engel, boş = belirtilmemiş. Boş hücrede etkin sonuç soluk gösterilir (✓ başka yerden izinli, · kapalı): **önizleme**, sunucuda `resolvePermissions` ile hesaplanır (kullanıcı için rolleri ve Herkes, rol için o rol ve Herkes). Seviyesi 500 ve üstü rolde (`system`, `developer`) "her şeye izinli" notu çıkar.
- **Düzenleme:** tablonun kendi düzenleyicisi. Hücrede Enter ya da çift tıklama açılır listeyi açar (`options`): kullanıcıda İzin / Engel, rol ve Herkes'te yalnızca İzin; "—" belirtilmemiş. Enter kaydeder.
- **Toplu (kopyala-yapıştır):** Ctrl+C hücrelerin ham değerini (`allow` / `deny` / boş) kopyalar; Ctrl+V seçili alana yazar (tek değer aralığı doldurur, blok sol üstten). Tek istekte kaydedilir. Geçersiz metin ve rol/Herkes'e `deny` `validateCell` ile reddedilir, sayısı bildirilir.
- **Optimistik ve sıralı:** yeni değer yanıt beklenmeden görünür; sunucu tazelenmiş matrisi (etkin sonuçlarla) aynı yanıtta gönderir. Kayıtlar **sırayla** gider (aynı hücre art arda değişirse istekler ters sırada varıp eski değeri bırakmasın); özne düzenleme anında alınır.
- **Tablo ayarları** açıktır (`persist="acl-permissions"`): genişlik, kenarlık, yoğunluk; "Varsayılana dön" genişlikleri sıfırlar.
- **Yalnızca görüntüleme:** `update` izni yoksa (ör. demo) düzenleyici açılmaz. Yönetici olmayan biri PocketBase kuralı gereği yalnızca kendi, rollerinin ve Herkes satırlarını görür.

| Remote fonksiyon        | İşlem    | Ne yapar                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getPermissionSubjects` | `view`   | Özne seçimi ve kolonlar: işlemler, roller, kullanıcılar, `canEdit`.                                                                                                                                                                                                                                                                |
| `getPermissionMatrix`   | `view`   | DataTable'ın verisi (`createList`, sayfalamasız: dizi): satır başına kaynak, derinlik, tanımlı işlemler, hücreler, etkin izinler.                                                                                                                                                                                                  |
| `setPermissions`        | `update` | Hücreler (tek düzenleme ya da yapıştırma): satır oluşturur, günceller ya da siler (`effect: null`). İşlem kaynakta tanımlı olmalı; `deny` yalnızca kullanıcıda. Özne kendi seviyesinden yüksek olamaz (ekran salt okunur açılır). PocketBase **batch** API'siyle (50'lik parçalar, parça içinde atomik). Matris ve menü tazelenir. |

> [!NOTE]
> Paralel tekil `create` istekleri PocketBase JS SDK'sının otomatik iptaline takılır (aynı adres → aynı istek anahtarı; yalnızca sonuncusu gider). Toplu yazmada batch API (ya da `requestKey: null`) kullanın.

**Uygulama özellikleri:** üst çubukta Yenile `app.refresh`, bildirimler `app.notifications`, dil `app.language`; bildirim panelinde "Tümünü kaldır" `app.notifications.remove_all` izni yoksa görünmez. "Tümünü kaldır" sunucuda da denetlenir (`removeAllNotifications` → `requirePermission`); bildirim akışı ve komutları da (`app.notifications`); Yenile ve dil yalnızca arayüz. `1757107394_initial_acl.js`'te `app.notifications.remove_all` dışındakiler Herkes → erişim ile gelir.

### Kaynak ve işlem düzenleme (3e)

Ayarlar → Yetkiler → **Kaynaklar** ([`resources/`](<../../src/routes/(app)/app/settings/acl/resources/>)) ve **İşlemler** ([`actions/`](<../../src/routes/(app)/app/settings/acl/actions/>)): ayrı sayfalar, her birinde bir DataTable. Kaynak formundaki işlem seçenekleri Kaynaklar'ın kendi sorgusundan gelir (`getActionOptions`, Kaynaklar → görüntüleme izniyle).

- **Kaynaklar:** menü ağacı sırasında, girintili ve ikonlu. Hücrede: ad, ikon (listeden), adres, eşleşme, sıra, aktif, gizli (adres yalnızca sayfa ve modülde, eşleşme yalnızca adresi olanda düzenlenir). Satırı açınca (çift tıklama, Enter ya da kalem) drawer formu: üst kaynak (modül ve gruplar), işlemler (çoklu seçim) ve diğerleri. **Anahtar ve tür yalnızca oluştururken** girilir; kod anahtarı kullanır (`requirePermission('data_table.crud.simple')`).
- **İşlemler** (ayrı sayfa, kaynağı `settings.acl.actions`): ad ve sıra hücrede; "Kullanım" işlemin kaç kaynakta tanımlı olduğunu gösterir. Yeni işlem "İşlem oluştur" ile (anahtar: küçük harf, rakam, `_`).
- **Yazma** yalnızca `create` / `update` / `delete` izni olanlarda (başlangıçta Admin ve Super Admin); diğerleri görür.
- Her yazmadan sonra tablolar ve kullanıcının menüsü aynı yanıtta tazelenir. Hücre yazmaları ve silme PocketBase batch API'siyle.

**Kurallar** (sunucuda, form ve hücre düzenlemede aynı: [`page.shared.ts`](<../../src/routes/(app)/app/settings/acl/resources/page.shared.ts>) → `checkResource`; hata ilgili alanın altında ya da bildirimde):

| Kural                                                                                                        | Neden                                                          |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Anahtar `a-z0-9_` parçaları, nokta ile (`data_table.crud.simple`); tekil                                     | Kodda ve izin satırlarında kullanılır                          |
| Modül ve özellik kökte; grup ve sayfa bir modül ya da grubun altında; kaynak kendi altına taşınamaz          | Menü ağacı                                                     |
| Sayfada adres zorunlu, grupta ve özellikte yok; adres gerçek bir sayfa olmalı; adresi olanda eşleşme         | Kırık bağlantı ve sayfasız kaynak olmasın                      |
| Modülde ikon zorunlu; ikon listede olmalı                                                                    | Ray yalnızca ikon gösterir                                     |
| Sayfası olan kaynakta ve özellikte erişim işlemi                                                             | Erişim yoksa kimse açamaz                                      |
| Alt kaynağı olan kaynak silinemez                                                                            | PocketBase ilişkiyi sessizce boşaltır, çocuklar köke düşerdi   |
| `settings.acl.resources` silinemez, pasif yapılamaz; adresi ve `access`, `view`, `update` işlemleri değişmez | Kaynaklar sayfası herkese kapanır, uygulamadan geri alınamazdı |
| `access` silinemez; bir kaynakta kullanılan işlem silinemez                                                  | Sayfa erişimi; tanımlı işlemi sessizce kaybetmemek             |

- **Gerçek sayfa denetimi:** [`server/routes.ts`](../../src/lib/server/routes.ts) uygulamanın `(app)` sayfalarını derleme anında `import.meta.glob` ile bilir. Kalıpta `(app)` yazılamaz (parantez glob sözdizimidir, hiçbir dosya eşleşmez): tüm `+page.svelte`'ler alınıp `(app)` altındakiler süzülür (`(group)` klasörleri adreste görünmez, `[param]` segmentleri her değerle eşleşir). Yeni bir sayfa dosyası eklendiğinde geliştirme sunucusu bunu hemen görür; üretimde yeni derlemeyle.
- **Adres alanı** metin şemasıyla (`input.Text`; izinli karakterlere `/` eklendi) doğrulanır; `/` ile başlayan uygulama yolu olması sunucudaki kuralda (`acl_href_format`).
- **Tablolar sayfalamasız:** sorgular dizi döndürür; sayfa boyutu kutusu ve sayfalama gösterilmez.
- Kaynak silinince izin satırları da silinir (cascade). Kaynağın işlemlerinden biri çıkarılınca o işlemin izin satırları da silinir (`pb_hooks` → `utils.saveResource`): işlem geri eklenirse izinler yeniden verilir. Anahtarı kodda kullanılan bir kaynağı silmek o sayfayı developer / system dışındaki herkese kapatır.

### `label` ve `search_label` (Türkçe arama)

- `label` ve `search_label` alanı olan **her koleksiyonda** `search_label` kayıtta PocketBase hook'unda üretilir (`pb_hooks/main.pb.js` → `utils.applyLabels`): remote fonksiyonlardan da, PocketBase panelinden yapılan düzenlemede de.
- Normalizasyon `normalizeStringForTurkishSearch` ile aynıdır: aksanlar silinir, küçük harf, `ı` → `i` (`ÖĞRENCİ IŞIKLARI` → `ogrenci isiklari`). Hook TypeScript içe aktaramadığı için kopyadır; iki kopyanın eşitliği [`search-label.spec.ts`](../../tests/e2e/search-label.spec.ts) ile denetlenir.
- Aramada terim de aynı fonksiyondan geçer, sonra `search_label ~ {:q}` (ör. kayıt seçici: `relations.remote.ts`).
- `acl_permissions`'ta `label` ilişkilerden yazılır: "Editör · Basit CRUD · Güncelleme" (en fazla 200 karakter, fazlası kırpılır).
- `sys_users`'ta `label` ad ve soyaddan yazılır ("Ad Soyad", boşluklar kırpılır). Kullanıcı formunda label alanı yok, ad ve soyad zorunlu (yalnızca boşluk olan değeri sunucu reddeder). Veritabanında zorunlu değiller: ikisi de boşsa (ör. eski kayıt, panelden) label olduğu gibi kalır. Kullanıcının etiketi değişince ona ait izin satırlarının label'ı kendiliğinden yenilenmez (izin kaydı düzenlenince yenilenir).
- `sys_notification`'da gönderenin (`from`) oturumdaki kullanıcı olmasını kural denetler (`createRule`: `@request.body.from = @request.auth.id`; başkası adına gönderilemez). Etiket (`from_label`) diğer etiketler gibi kayıt hook'unda (`applyLabels`) gönderenin label'ından yazılır (label boşsa e-postası; gönderen "Sistem" gibi görünmez); istemcinin gönderdiği değer yok sayılır, panelden ve kod içinden yapılan kayıtta da çalışır. Yalnızca yeni kayıtta ya da `from` değişince yazılır: okundu işaretlemek gibi güncellemelerde gönderildiği andaki ad korunur. Süper kullanıcı (panel) gönderen seçmezse sistem bildirimidir ("Sistem").
- Mevcut kayıtlar toplu yeniden hesaplanmadı (`demo_crud`'daki kayıtların `updated` tarihi değişmesin); her yeni kayıt ve düzenleme hook'tan geçer.

### Testler

- [`acl-access.spec.ts`](../../tests/e2e/acl-access.spec.ts): çekirdek, tarayıcısız; her kural örnek kullanıcılarla.
- [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts): gerçek veri; tutarlılık, her kaynak bağlantısının sayfası ve her sayfanın kaynağı, modül ikonları, `menu.<key>` çevirileri (bütün kaynaklarda); Herkes → tüm işlemler ve demo erişimi (yalnızca başlangıç migration'ındaki kaynaklarda: [`initial-acl.ts`](../../tests/e2e/helpers/initial-acl.ts); kendi eklediğiniz modüllerin izinleri farklı olabilir); normal kullanıcı yazamaz, oturumsuz okuyamaz.
- [`acl-admin.spec.ts`](../../tests/e2e/acl-admin.spec.ts): yetki ekranı gerçek yazmayla. Geliştirme superuser'ı (`demoadmin@slc.tr`, migration `1757071369`) geçici bir yönetici ve hedef kullanıcı oluşturur, test sonunda siler. Demo yalnızca görür; yöneticinin verdiği kişisel engel hedefin isteğini **sunucuda 403** ile reddettirir; yapıştırma tek istekte birden çok hücreye yazar, geçersiz değeri reddeder; rolde engel yok (seçenek de yapıştırma da); hızlı art arda düzenlemede satır kalmaz; erişim engelinde menü budanır ve 403 görünümü; ara seviyeli (150) role verilen izin hedef kullanıcıda işler. Kolonlar başlık adından bulunur (işlem listesi değişebilir). Testler demo kullanıcının **yönetici olmayan** rollerde olduğunu varsayar (`acl-data` da: demo yazamaz).
- [`acl-resources.spec.ts`](../../tests/e2e/acl-resources.spec.ts): kaynak ekranı geçici yöneticiyle. Demo yalnızca görür; olmayan adres Adres alanında reddedilir; özellik oluşturulur, hücrede adı düzenlenir, silinir; alt kaynağı olan silinemez; grubun adresi düzenlenemez; işlem oluşturulur, `access` ve kullanılan işlem silinemez. Test verisinin anahtarı `zz_e2e_` ile başlar ve test sonunda silinir; test işlemi en sona eklenir (sıra 9999) ki paralel çalışan yetki testinin kolonları kaymasın.
- Ortak yardımcılar: [`helpers/pb-admin.ts`](../../tests/e2e/helpers/pb-admin.ts) (superuser, geçici kullanıcı, `loginAs`).
- [`acl-ui.spec.ts`](../../tests/e2e/acl-ui.spec.ts): menü veritabanından, budama, 403 görünümü, ray bağlantısı, Simple CRUD düğmeleri, sunucu 403'ünün drawer'da kalması. Demo kullanıcı yetki satırı yazamadığı için `getMyAccess` yanıtı tarayıcıda daraltılır. Üst çubuktaki özellikler.

---

## Yol haritası

| Aşama | İş                                                                                                                                                 | Durum        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 0     | Temizlik: tek `<main>`, nav etiketleri, ölü yer tutucular, gizle düğmelerinin ayrılması, çevrilen başlıklar                                        | ✅ alpha.215 |
| 1     | Tek menü ağacı (`menu.ts`, `tree.ts`), `NavTree`, tek iskelet, modül layout'larının kaldırılması                                                   | ✅ alpha.215 |
| 2     | Küçük ekran: `MediaQuery`, mobilde **drawer** (modüller + ağaç), tablette panel; ağaç genişliği ve açık grupların kaydı; split pane klavye erişimi | ✅ alpha.217 |
| 3a    | Yetki koleksiyonları (`acl_actions`, `acl_resources`, `acl_permissions`), tohum verisi, `search_label` hook'u                                      | ✅ alpha.219 |
| 3b    | Saf çekirdek: `resolvePermissions`, `can`, `canAccessPage`, `buildAccessMenu`, `pruneTree`, `firstHref` + tarayıcısız testler                      | ✅ alpha.221 |
| 3c    | `getMyAccess()` query'si, `requirePermission()`; menü veritabanından, 403 sayfası, Simple CRUD'da izin kontrolü                                    | ✅ alpha.223 |
| 3d    | İzin matrisi ve önizleme ekranı (Ayarlar → Yetkiler)                                                                                               | ✅ alpha.225 |
| 3e    | Kaynak (menü) ve işlem düzenleme ekranı                                                                                                            | ✅ alpha.229 |
| 4a    | Konum çubuğu (breadcrumb)                                                                                                                          | ✅ alpha.233 |
| 4b    | Menüde arama (Ctrl+K)                                                                                                                              | ✅ alpha.235 |
| 4c    | İzin değişikliklerinin açık oturumlara anında yansıması (plan: [yapılacaklar](./todo.md))                                                          | Ertelendi    |

**Sıradaki:** Aşama 4a ve 4b tamam; 4c (izin değişikliklerinin açık oturumlara anında yansıması) ertelendi, planı [yapılacaklar](./todo.md)'da. Diğer açık işler de orada.
