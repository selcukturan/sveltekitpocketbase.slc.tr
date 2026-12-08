# Toast ve Tooltip

> **Belge tarihi:** 2026-11-29 · **Sürüm:** `v0.2.0-alpha.260` · **Commit:** `6543824` (kod), belge sonraki commit'te
>
> Bu belge bildirim (toast) ve ipucu (tooltip) bileşenlerini bu tarihteki hâliyle anlatır. Sonraki değişiklikleri görmek için:
>
> ```bash
> git log --oneline 6543824..HEAD -- src/lib/components/ui/toast src/lib/attachments/tooltip.svelte.ts src/lib/css/s11_tooltip.css
> git diff 6543824..HEAD -- src/lib/components/ui/toast src/lib/attachments/tooltip.svelte.ts
> ```
>
> Ayrıntılı geçmiş: [`CHANGELOG.tr.md`](../../CHANGELOG.tr.md) · Genel sayfa yapısı: [`d00_core.md`](./d00_core.md) · Renkler ve yerleşim: [`d02_layout.md`](./d02_layout.md)

- Toast: [`src/lib/components/ui/toast/`](../../src/lib/components/ui/toast/) (`toaster.svelte.ts` durum ve API, `toasts.svelte` görünüm, `top-layer.ts` üst katman, `types.d.ts`)
- Tooltip: [`src/lib/attachments/tooltip.svelte.ts`](../../src/lib/attachments/tooltip.svelte.ts), stil [`src/lib/css/s11_tooltip.css`](../../src/lib/css/s11_tooltip.css)
- Demolar: Geliştirme → Bileşenler → Toast ve Tooltip
- Testler: [`toast.spec.ts`](../../tests/e2e/toast.spec.ts), [`tooltip.spec.ts`](../../tests/e2e/tooltip.spec.ts)

---

## İçindekiler

- [Toast](#toast)
  - [Toaster'lar](#toasterlar)
  - [API](#api)
  - [Toast alanları](#toast-alanları)
  - [Süreler](#süreler)
  - [Görünür sınır, kuyruk ve birleştirme](#görünür-sınır-kuyruk-ve-birleştirme)
  - [Erişilebilirlik](#toast-erişilebilirlik)
  - [Üst katman ve diyaloglar](#üst-katman-ve-diyaloglar)
  - [Tarifler](#tarifler)
  - [Testlerde toast](#testlerde-toast)
- [Tooltip](#tooltip)
  - [Kullanım](#kullanım)
  - [Çok sayıda öğe: `tooltipDelegate`](#çok-sayıda-öğe-tooltipdelegate)
  - [Seçenekler](#seçenekler)
  - [Davranış](#davranış)
  - [Erişilebilirlik](#tooltip-erişilebilirlik)
  - [Konum ve üst katman](#konum-ve-üst-katman)
  - [Ne zaman kullanılmaz](#ne-zaman-kullanılmaz)

---

## Toast

Kısa süreli bildirim: işlem sonucu, hata, bilgi. Bir **toaster** toast listesini tutar; `<Toasts>` bileşeni onu ekranın bir köşesinde gösterir.

### Toaster'lar

| Toaster             | Nerede                                            | Ne zaman                                                                                   |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `app-toaster`       | Kök layout (`src/routes/+layout.svelte`), sağ üst | Uygulama geneli; sayfa değişince de görünür kalır. `getToaster('app-toaster')` ile alınır. |
| Sayfa toaster'ı     | Sayfanın kendisi                                  | Sayfaya ait bildirimler; sayfadan çıkınca kaybolur.                                        |
| Drawer'ın toaster'ı | `Drawer` içinde (`drawer.toast(…)`)               | Drawer'a özgü; drawer'ın üst ortasında, drawer kapanınca temizlenir.                       |

Sayfa toaster'ı kurmak:

```svelte
<script lang="ts">
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';

	// Bileşen kurulurken (await'ten önce): createToaster bağlam (setContext) kullanır
	const toaster = createToaster({ name: 'page-toaster', max: 3 }); // ortada altta (varsayılan)
</script>

<Toasts toasterName="page-toaster" />
```

- `position`: `'bottom-center'` (varsayılan; sayfa toast'ları ekranın altında ortada), `'top-right'` (üst çubuğun altında; kök layout'taki uygulama toaster'ı: bildirimler, kullanıcı menüsü), `'bottom-left'`, `'bottom-right'`, `'top-center'` (drawer), `'top-left'`. Üstteki konumlarda yeni toast listenin başına eklenir. (alpha.290'a kadar varsayılan `'bottom-right'`, alpha.290–295 arası `'bottom-left'` idi.)
- `max`: aynı anda görünen en fazla toast (varsayılan 3).
- `dedupe`: `id`'siz aynı mesajı birleştir (`×n`; varsayılan `true`). `false`: her `add` ayrı toast (Drawer'ın toaster'ı böyle).
- Aynı adla alt bileşenlerden: `getToaster('page-toaster')`.

### API

| Yöntem                                    | Döner         | Açıklama                                                                                                                      |
| ----------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `add(toast)`                              | `string` (id) | Ekler. `id` verilen toast zaten varsa (görünen ya da kuyrukta) onu günceller. `id` verilmeden aynı mesaj gelirse birleştirir. |
| `update(id, patch)`                       | `boolean`     | Var olan toast'u değiştirir. `patch.duration` verilmezse süre yeni türe göre yeniden hesaplanır. Toast yoksa `false`.         |
| `remove(id)` · `removeAll()`              | —             | Kapatır; görünür yer açılırsa kuyruktaki sıradaki çıkar. `removeAll` kuyruğu da boşaltır.                                     |
| `success(title, description?)`            | —             | Kısa yol: `add({ type: 'success', … })`.                                                                                      |
| `error(error, description?)`              | —             | Hata toast'u. `error` bir `HttpError` ise sunucu mesajı (çeviri anahtarı olabilir) gösterilir, değilse genel hata metni.      |
| `promise(p, { loading, success, error })` | `p` (aynen)   | İşlem süresince "yükleniyor", bitince **aynı toast** başarı ya da hata olur. Bkz. [Tarifler](#tarifler).                      |

`success` ve `error` imzaları `createFormSave`, `createCellEdit`, `createRowDelete` gibi yardımcıların `onSuccess` / `onError` beklentisine uyar: `onSuccess: toaster.success, onError: toaster.error`.

### Toast alanları

| Alan          | Tip                                                                     | Açıklama                                                                        |
| ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `id`          | `string`                                                                | Verilirse aynı id'li toast güncellenir (yinelenmez). Verilmezse üretilir.       |
| `type`        | `'default' \| 'info' \| 'success' \| 'warning' \| 'error' \| 'loading'` | Renk şeridi, ikon ve varsayılan süre. `loading` ikonunu döndürür ve süresizdir. |
| `title`       | `string`                                                                | Kalın satır.                                                                    |
| `description` | `string`                                                                | Açıklama (satır kaydırır).                                                      |
| `closable`    | `boolean`                                                               | `false` ise kapat (X) düğmesi yok. Varsayılan: var.                             |
| `duration`    | `number` (ms)                                                           | Kendiliğinden kapanma süresi; `0` kapanmaz. Verilmezse [Süreler](#süreler).     |
| `action`      | `{ label, onClick(id) }`                                                | Eylem düğmesi. Eylemli toast süre verilmedikçe kendiliğinden kapanmaz.          |
| `count`       | `number`                                                                | Birleştirme sayacı (toaster yönetir); 2 ve üstü `×n` rozetiyle görünür.         |

### Süreler

| Tür                  | Varsayılan |
| -------------------- | ---------- |
| `default`, `success` | 4 sn       |
| `info`, `warning`    | 6 sn       |
| `error`              | 8 sn       |
| `loading`            | süresiz    |
| eylemli (`action`)   | süresiz    |

- **Okuma süresi:** uzun metin daha uzun kalır: `1500 ms + 60 ms × karakter` (başlık + açıklama); türün süresinin altına inmez, **15 sn'yi geçmez**.
- **Süre durur:** fare toaster'ın üstündeyken, klavye odağı bir toast'un içindeyken ve sekme arka plandayken. Hepsi bitince kalan süreden devam eder.
- Açıkça verilen `duration` her zaman geçerlidir.

### Görünür sınır, kuyruk ve birleştirme

- **Sınır:** aynı anda en fazla `max` (varsayılan 3) toast görünür; fazlası kuyrukta bekler, biri kapanınca sıradaki çıkar. Kuyruktaki toast'un süresi ekrana gelince başlar.
- **Birleştirme:** `id` verilmeden eklenen ve **tür, başlık, açıklaması aynı** bir toast zaten görünür ya da kuyruktaysa yeni toast açılmaz: sayaç artar (`×2`, `×3`), süre yeniden başlar. Eylemli toast'lar birleştirilmez (eylemler karşılaştırılamaz; birleştirmek öncekinin eylemini kaybettirirdi). `dedupe: false` olan toaster'da (Drawer'ınki) hiç birleştirilmez.
- **Aynı id:** `add({ id: 'x', … })` ikinci kez çağrılırsa toast yerinde güncellenir. Örnek: bildirim akışı her yeni bildirimde `id: 'notifications-new'` ile tek toast'u günceller, toast'lar yığılmaz.

<a id="toast-erişilebilirlik"></a>

### Erişilebilirlik

- Her `<Toasts>` sayfada **hep duran iki gizli canlı bölge** kurar: `aria-live="polite"` ve hatalar için `aria-live="assertive"`. Toast eklenince metni (`başlık. açıklama`) buraya yazılır. Sonradan eklenen bir bölge bazı ekran okuyucularda duyurulmadığı için görünür toast'ların kendisi canlı bölge değildir (metin bir kez okunur).
- Aynı metin art arda gelirse de duyurulur (bölge önce boşaltılır).
- Kapat düğmesinin adı `t('close')`. Başlık bir `<p>`; sayfanın başlık düzenine karışmaz.
- `prefers-reduced-motion`: giriş/çıkış animasyonları ve dönen yükleniyor ikonu durur.
- Animasyon: giriş ve çıkış `fly` (toaster'ın kenarına doğru 20 px), yer değiştirme `animate:flip`. Girişte `slide`
  kullanılmaz: yüksekliği 0'dan büyütürken `flip` de aynı kaymayı uygular ve açık toast'lar geri sıçrar
  (`tests/e2e/toast-motion.spec.ts` konumları kare kare denetler).

### Üst katman ve diyaloglar

- Toaster kabı `popover="manual"` ile **üst katmandadır** ve her yeni ya da güncellenen toast'ta yeniden açılır: sonradan açılan diyalog, drawer ve açılır panellerin de üstüne çıkar.
- Modal bir diyalog (drawer, onay penceresi, `<dialog>.showModal()`) açıkken diyaloğun dışındaki her şey **inert** olur: toast görünse de düğmeleri tıklanmaz, duyurusu okunmazdı. Bu yüzden toaster (canlı bölgeleriyle birlikte) en son açılan modal diyaloğun içine taşınır, diyalog kapanınca yerine döner ([`top-layer.ts`](../../src/lib/components/ui/toast/top-layer.ts)).
- Zaten bir diyaloğun içinde duran toaster (Drawer'ın kendi toaster'ı) taşınmaz.

### Tarifler

**Form kaydı** (drawer'da ya da sayfada; bkz. d00 "createFormSave"):

```ts
const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
```

**Uzun işlem** (yükleniyor → sonuç, aynı toast):

```ts
const result = await toaster.promise(exportRecords(), {
	loading: t('export_running'),
	success: (file) => ({ title: t('export_done'), description: file.name }),
	error: (error) => ({ title: t('error'), description: String(error) })
});
```

`loading`, `success`, `error` metin ya da toast nesnesi olabilir; `success` ve `error` sonuca göre üreten bir fonksiyon da olabilir. `promise` sözü aynen döndürür: `await` edilirse işlemin hatası fırlatılır (hata toast'u yine gösterilir); sonuç gerekmiyorsa `.catch(() => {})` ile kenara atılabilir.

**Elle güncelleme:**

```ts
const id = toaster.add({ type: 'loading', title: t('uploading') });
// …
toaster.update(id, { type: 'success', title: t('uploaded'), closable: true });
```

**Eylemli toast** (kullanıcı eylemi yetiştirebilsin diye kendiliğinden kapanmaz; kapanması isteniyorsa süre verin):

```ts
toaster.add({ type: 'info', title: t('notif_title'), duration: 10000, action: { label: t('notif_open'), onClick: (id) => open(id) } });
```

### Testlerde toast

Toast metni hem görünür toast'ta hem gizli canlı bölgede bulunur; `page.getByText('…')` iki öğe bulur. Testlerde [`helpers/toast.ts`](../../tests/e2e/helpers/toast.ts) kullanılır:

```ts
import { toast } from './helpers/toast';
await expect(toast(page, 'Başarıyla kaydedildi!')).toBeVisible();
await expect(toast(page)).toHaveCount(0);
```

Görünür toast `[data-slc-toast="<tür>"]`, toaster kabı `[data-slc-toaster="<ad>"]`, sayaç `[data-slc-toast-count]` ile seçilir. Süre testleri sahte saatle yapılır (`page.clock.install()`, `runFor`); fare toaster'ın üstünde kalırsa süre durduğu için önce `page.mouse.move(0, 0)`. Not: giriş/çıkış animasyonları Web Animations API ile çalışır, sahte saatle ilerlemez; ekran görüntüsü için gerçek bekleme gerekir.

---

## Tooltip

Bir öğenin üzerine gelince ya da klavyeyle odaklanınca görünen kısa açıklama. Tek bir tooltip öğesi (`#slc-tooltip`) tüm uygulamaya hizmet eder; olaylar belge düzeyinde tek dinleyici setiyle dinlenir (yüzlerce tooltip'li öğede de dinleyici sayısı sabit).

Uygulamada **native `title` özelliği kullanılmaz**: ipuçlarının hepsi bu attachment ile (aynı görünüm, klavyede de açılır, tema renginde). Tablo başlığında `hideOnClick: true` (tıklayınca kapanır). Tablo hücreleri (`Value`) için öğe başına attachment yerine `tooltipDelegate` (aşağıda). Testlerde ipucu `expectTooltip(page, öğe, metin)` ile denetlenir (`tests/e2e/helpers/tooltip.ts`).

### Kullanım

```svelte
<script lang="ts">
	import { tooltip } from '#lib/attachments/index.js';
</script>

<!-- Metin: konum varsayılan (alt) -->
<button aria-label={t('change_theme')} {@attach tooltip(t('change_theme'))}>…</button>

<!-- Seçeneklerle -->
<button {@attach tooltip({ text: t('details'), position: 'top', delay: 0 })}>…</button>
```

Seçenekler (örn. dil değişince metin) değişirse ek yeniden bağlanır; tooltip o öğede açıksa yeni metinle yenilenir.

### Çok sayıda öğe: `tooltipDelegate`

Sık kurulup kaldırılan çok sayıda öğede (sanal tablonun hücreleri) öğe başına attachment kurulmaz; kaba bir kez bağlanır:

```svelte
<div {@attach tooltipDelegate({ selector: '[data-slc-value]', text: (el) => (el.scrollWidth > el.clientWidth ? el.textContent : undefined) })}>
```

- Fare seçiciye uyan bir öğenin üzerine gelince `text(öğe)` okunur; boşsa ipucu açılmaz (DataTable: yalnızca kesilmiş metin).
- Tıklayınca ve sayfada herhangi bir kaydırmada kapanır: sanal satır geri dönüştürülünce hücrenin metni değişir.
- Yalnızca fareyle; klavye odağı öğenin kendisinde olmadığı için açılmaz.
- Neden: 1000 satırlık tabloda baştan sona kaydırırken hücre başına attachment betik süresini ~%18 artırıyordu (satır geri dönüşümünde her hücrenin attachment'ı yeniden kurulur); `tooltipDelegate` ile süre ipucusuz tabloyla aynı.

### Seçenekler

| Seçenek       | Tip                                                                                                      | Varsayılan | Açıklama                                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| `text`        | `string`                                                                                                 | —          | Gösterilecek metin (düz metin; HTML yorumlanmaz). Boşsa tooltip açılmaz.                            |
| `position`    | `'top' \| 'bottom' \| 'left' \| 'right' \| 'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'bottom'` | Tercih edilen yer; sığmazsa karşı tarafa döner. `-left`/`-right`: tetikleyicinin o kenarına hizalı. |
| `delay`       | `number` (ms)                                                                                            | `400`      | Fareyle açılma gecikmesi. Klavye odağında gecikme yoktur.                                           |
| `hideOnClick` | `boolean \| null`                                                                                        | `null`     | Tıklayınca gizle. `null` (ya da verilmezse): odaklanabilir öğelerde (düğme, bağlantı, girdi) evet.  |
| `class`       | `string`                                                                                                 | —          | Ek sınıf. `'code'`: eş aralıklı, sola dayalı, daha geniş (kod ya da uzun teknik metin).             |

Tipler: `import { tooltip, type TooltipOptions, type TooltipPosition } from '#lib/attachments/index.js'`.

### Davranış

- **Fare:** üzerine gelince `delay` sonra açılır; öğenin çocukları arasında gezinmek çıkış sayılmaz; öğeden çıkınca kapanır.
- **Isınma:** bir tooltip açıkken ya da kapandıktan sonraki 500 ms içinde komşu öğeye geçilirse yenisi gecikmesiz açılır (araç çubuğunda gezinirken yanıp sönmez).
- **Klavye:** öğe klavye odağı aldığında (`:focus-visible`) gecikmesiz açılır; odak gidince kapanır. Fareyle tıklayınca odak alan öğede açılmaz.
- **Esc** açık tooltip'i kapatır (varsayılanı engellemez: Esc açık diyaloğu da kapatabilir).
- **Tıklama:** `hideOnClick` ise gizler; fare öğenin içinde kaldıkça yeniden açılmaz.
- **Dokunmatik:** dokunuşla açılmaz.
- Öğe DOM'dan kalkarsa açık tooltip kapanır.

<a id="tooltip-erişilebilirlik"></a>

### Erişilebilirlik

- Tooltip öğesi `role="tooltip"`, `id="slc-tooltip"`.
- Metin, tetikleyicinin erişilebilir adından (`aria-label` ya da görünen metni) **farklıysa** açıkken tetikleyiciye `aria-describedby="slc-tooltip"` eklenir (mevcut değer korunur, kapanınca geri yüklenir). Aynıysa eklenmez; ekran okuyucu aynı metni iki kez okumaz.
- Yalnızca ikonlu düğmede tooltip **ad yerine geçmez**: düğmeye ayrıca `aria-label` verin (`Button iconOnly label` bunu yapar).
- Esc ile kapanır, klavyeyle açılır (WCAG 1.4.13).

### Konum ve üst katman

- Konum **CSS anchor positioning** ile ([`s11_tooltip.css`](../../src/lib/css/s11_tooltip.css)): açılınca tetikleyiciye `anchor-name: --slc-tooltip-anchor` verilir; `position-area` konumu seçer, `position-try-fallbacks` sığmazsa karşı tarafa döndürür, `position-visibility: anchor-visible` tetikleyici görünmez olunca gizler. Sayfa kayınca tooltip tetikleyiciyle birlikte hareket eder; JS konum hesabı yoktur.
- Tetikleyicinin kendi `anchor-name`'i varsa (ör. Toggler tetikleyicisi) korunur: tooltip çapası listeye eklenir, kapanınca eski değer geri yüklenir.
- Tooltip `popover="manual"` ile **üst katmandadır**: drawer, modal diyalog ve açılır paneller içindeki öğelerde de üstte görünür. Her gösterimde yeniden açılır (sonradan açılan katmanın da üstüne çıkar).
- Gereksinim: CSS anchor positioning ve Popover API (Toggler ile aynı tarayıcı tabanı).

### Ne zaman kullanılmaz

- **Asıl bilgi için değil:** dokunmatik ekranda görünmez. Gerekli bilgi etikette ya da açıklama metninde olmalı.
- **Etkileşimli içerik için değil:** tooltip'e tıklanamaz (`pointer-events: none`). Bağlantı, düğme ya da form gerekiyorsa Toggler (açılır panel) kullanın.
- **Görünen metni tekrarlamak için değil:** düğmenin yazısı zaten aynıysa gereksizdir (kesilmiş metnin tamamını göstermek hariç).
