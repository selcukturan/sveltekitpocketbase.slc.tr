# DataTable

> **Belge tarihi:** 2026-11-26 · **Sürüm:** `v0.2.0-alpha.213` · **Commit:** `e15b67d`
>
> Bu belge DataTable'ın bu tarihteki hâlini anlatır. Sonraki değişiklikleri görmek için:
>
> ```bash
> git log --oneline e15b67d..HEAD -- src/lib/components/ui/datatable
> git diff e15b67d..HEAD -- src/lib/components/ui/datatable
> ```
>
> Ayrıntılı geçmiş: [`CHANGELOG.tr.md`](../../CHANGELOG.tr.md) · Genel sayfa yapısı: [`d00_core.md`](./d00_core.md)

PocketBase listelerini SvelteKit remote functions ile gösteren, düzenleyen ve seçen, sanal kaydırmalı (satırları yeniden kullanan) bir veri tablosu. Excel'e yakın klavye ve fare davranışı (hücre gezinmesi, aralık seçimi, kopyala/yapıştır, hücre içi düzenleme), tek ya da çoklu satır seçimi, sağ tık menüsü, kolon ayarları, çoklu sıralama, filtreler ve footer hesapları içerir. Kolonlar ve sunucunun kabul ettiği izinler (sıralama, filtre, düzenleme) tek bir tablo tanımından (`defineTable`) türetilebilir.

- Bileşen: [`src/lib/components/ui/datatable/`](../../src/lib/components/ui/datatable/)
- Örnek sayfalar: [`data-table/crud/simple/`](<../../src/routes/(app)/app/data-table/crud/simple/>) (Basit CRUD, tam özellikli) ve [`data-table/demos/`](<../../src/routes/(app)/app/data-table/demos/>) (her özellik ayrı sayfada; bkz. [Demolar](#demolar))
- Uçtan uca testler: [`datatable.spec.ts`](../../tests/e2e/datatable.spec.ts), [`filter.spec.ts`](../../tests/e2e/filter.spec.ts), [`table-def.spec.ts`](../../tests/e2e/table-def.spec.ts), [`datetime.spec.ts`](../../tests/e2e/datetime.spec.ts) (`npm run test:e2e`) · Tip testi: [`utils/table.typetest.ts`](../../src/lib/components/ui/datatable/utils/table.typetest.ts) (`npm run check`)

---

## İçindekiler

- [Hızlı başlangıç](#hızlı-başlangıç)
- [Mimari](#mimari)
- [ListState (`createList`)](#liststate-createlist)
- [Tablo tanımı (`defineTable`)](#tablo-tanımı-definetable)
- [Filtreler (`defineFilters`, `FilterBar`)](#filtreler-definefilters-filterbar)
- [Kolonlar](#kolonlar)
- [Props](#props)
- [Olaylar](#olaylar)
- [Klavye ve fare](#klavye-ve-fare)
- [Satır seçimi](#satır-seçimi)
- [Hücre aralığı ve çoklu seçim](#hücre-aralığı-ve-çoklu-seçim)
- [Kopyalama ve yapıştırma](#kopyalama-ve-yapıştırma)
- [Excel'e aktarma (XLSX)](#excele-aktarma-xlsx)
- [Hücre düzenleme](#hücre-düzenleme)
- [Satır silme (`createRowDelete`)](#satır-silme-createrowdelete)
- [Sıralama](#sıralama)
- [Footer](#footer)
- [Görünüm ve kullanıcı ayarları](#görünüm-ve-kullanıcı-ayarları)
- [Render'ın tam kontrolü (snippet'ler)](#renderın-tam-kontrolü-snippetler)
- [Dışarıdan erişim (`bind:this`)](#dışarıdan-erişim-bindthis)
- [Tema (CSS değişkenleri)](#tema-css-değişkenleri)
- [Kritik bilgiler](#kritik-bilgiler)
- [Tarifler ve ipuçları](#tarifler-ve-ipuçları)
- [Test](#test)
- [Demolar](#demolar)
- [Sınırlar ve bilinçli tercihler](#sınırlar-ve-bilinçli-tercihler)

---

## Hızlı başlangıç

En küçük kullanım: bir liste sorgusu ve kolonlar.

```svelte
<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { listParamsSchema } from './page.shared';
	import { getList } from './page.remote';

	const list = dt.createList(getList, listParamsSchema); // filtre + sayfalama + sıralama + sorgu

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns: dt.Column<Item>[] = [
		{ field: 'id', label: 'dt_id' },
		{ field: 'text_required', label: 'dt_text_required' },
		{ field: 'number_optional', type: 'number' },
		{ field: 'updated', type: 'datetime' }
	];
</script>

<dt.DataTable {list} {columns} />
```

Bu kadarla şunlar çalışır: sayfalama, sıralama (Ctrl ile çoklu), sanal kaydırma, hücre gezinmesi, aralık seçimi, Ctrl+C, kolon genişletme/gizleme/sabitleme, kenarlık ve yoğunluk ayarları.

> [!TIP]
> Kolonları elle yazmak yerine `page.shared.ts`'te bir tablo tanımı (`defineTable`) kullanın: sıralama, filtre ve düzenleme izinleri sunucuyla aynı yerden gelir, liste şeması da tanımdan türer (`createList(getList, TABLE.listParamsSchema)`, `TABLE.columnsFor<Item>()`). Bkz. [Tablo tanımı](#tablo-tanımı-definetable).

Tam özellikli kullanım (Simple CRUD'dan, kısaltılmış; `columns = TABLE.columnsFor<Item>({ prepend: [seçim, işlem kolonları] })`, filtreler başlıkta `<dt.FilterBar {list} filters={TABLE.filters} />`):

```svelte
<dt.DataTable
	bind:this={table}
	{list}
	{columns}
	{footers}
	freezeLeft={2}
	selection="multiple"
	persist="data-table-crud-simple"
	{...cellEdit}
	onKeyDown={rowDelete.onKeyDown}
	onRowActivate={(row) => drawer.show('update', row.id)}
	onLoad={onTableLoad}
	onError={(error) => toaster.error(error)}
	rowClass={(row) => (row.bool_optional ? 'font-semibold' : undefined)}
>
	{#snippet actions(row)}
		<dt.ActionButton label={t('update')} icon="update" onclick={() => drawer.show('update', row.id)} />
		<dt.ActionButton label={t('delete')} icon="delete" onclick={() => remove(row.id)} />
	{/snippet}
	{#snippet contextMenu(row)}
		<dt.MenuItem label={t('update')} onclick={() => drawer.show('update', row.id)} />
		<dt.MenuItem label={t('delete')} danger onclick={() => remove(row.id)} />
	{/snippet}
</dt.DataTable>
```

---

## Mimari

Bileşenler sunumdan sorumludur. Durum ve davranış, `state/context.svelte.ts`'teki `TableContext` ile onun kullandığı küçük sınıflarda durur. Temel bileşenler kökte, destek dosyaları klasörlerde:

```
datatable/
  index.ts  DataTable.svelte  types.d.ts  Value.svelte
  HeaderRow / HeaderCell / DataRow / DataCell / FooterRow / FooterCell .svelte
  state/   durum sınıfları (.svelte.ts)
  utils/   saf yardımcılar (sunucuda da kullanılabilir)
  parts/   iç parçalar (alt bar, düzenleyici, işlem butonu)
```

| Dosya                                               | Görevi                                                                                                                                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable.svelte`                                  | Kök bileşen: context'i kurar, grid'i, alt barı ve iskeleti çizer; satır seçimini tutar (başlangıç `selected`, değişiklik `table.helpers`).                                                                                |
| `HeaderCell` / `DataCell` / `FooterCell` (+ `…Row`) | Hücre bileşenleri; kendi satır snippet'inizde kullanılabilir.                                                                                                                                                             |
| `Value.svelte`                                      | Değeri kolon tipine göre gösterir (tarih/sayı dile göre, bool ✓, liste virgülle…).                                                                                                                                        |
| `state/context.svelte.ts`                           | `TableContext`: props, veri uzlaştırma, sanal kaydırma, kolon yerleşimi, freeze, olay dinleyicileri, kopyalama, özet.                                                                                                     |
| `state/navigation.svelte.ts`                        | `GridCursor`: aktif hücre, aralık(lar), klavye gezinmesi, görünür alana kaydırma.                                                                                                                                         |
| `state/selection.svelte.ts`                         | `RowSelection`: satır seçimi (`id` ile).                                                                                                                                                                                  |
| `state/editing.svelte.ts`                           | `CellEditor`: hücre düzenleme, doğrulama, yapıştırma, "kaydediliyor" durumu.                                                                                                                                              |
| `state/list-state.svelte.ts`                        | `ListState` / `createList`: filtre, sayfalama, sıralama ve sorgu.                                                                                                                                                         |
| `utils/sort.ts`                                     | Sıralama metni: `parseSort`, `formatSort`, `nextSort`, `isValidSort` (saf; sunucuda da kullanılır).                                                                                                                       |
| `utils/footer.ts`                                   | Footer kısayolları: `parseAggregate`, `aggregate`, `formatAggregate`.                                                                                                                                                     |
| `utils/format.ts`                                   | Intl biçimlendirici önbelleği: `numberFormat`, `dateFormat` (her seçenek + dil için bir kez kurulur).                                                                                                                     |
| `utils/filter.ts`                                   | `defineFilters`: filtre tanımından doğrulama şeması, güvenli PocketBase filtresi ve FilterBar alanları.                                                                                                                   |
| `utils/table.ts`                                    | `defineTable`: kolonlar ve izinler tek tanımda; liste/düzenleme şemaları, filtreler, `canEdit`, `columnsFor<Item>()`.                                                                                                     |
| `utils/value.ts`                                    | Hücre tipi kuralı: `inferType`, `kindOf`, `isEmpty` (tablo hücresi ve Excel'e aktarma ortak).                                                                                                                             |
| `utils/export.ts`                                   | Satırlar → XLSX hücreleri (`toSheet`, `toCell`), dosya adı (`exportFileName`). Yazıcı: `src/lib/utils/xlsx-write.ts`.                                                                                                     |
| `parts/CellInput.svelte`                            | Hücre düzenleyicisi (metin, sayı, tarih, liste).                                                                                                                                                                          |
| `parts/`                                            | Alt bar parçaları (sayfalama, sayfa başına, kolonlar, Excel'e aktar, ayarlar), işlem butonu, sağ tık menüsü (`ContextMenu`, `MenuItem`), filtre çubuğu (`FilterBar`), ağaç girintisi ve kılavuz çizgileri (`TreeIndent`). |

Tasarım ilkeleri:

- **Tek dinleyici:** Tıklama, çift tıklama, tuş, yapıştırma ve sağ tık olaylarının hepsi grid'deki tek bir dinleyicide işlenir. Hücreler kaydırmada sürekli başka kayıtları gösterdiği için hücre başına dinleyici bağlanmaz. Hücrenin konumu `data-row` / `data-col` attribute'larından okunur.
- **Satır geri dönüşümü:** Sanal kaydırmada satırlar kayıt `id`'si ile değil pencere içindeki yuvayla anahtarlanır (`virtualData`, `key = sıra % pencere boyu`). Pencere boyu kaydırma konumundan bağımsızdır: tablonun yüksekliğinden ve satır yüksekliğinden hesaplanır, listenin uçlarında kayar ama kısalmaz. Bu yüzden kaydırırken satır bileşenleri ve DOM düğümleri yeniden oluşturulmaz, yalnızca gösterdikleri kayıt (`dr`) değişir. Tablonun yüksekliği ya da yoğunluk değişince yuva sayısı değişir ve satırlar bir kez yeniden kurulur; genişlik değişimi etkilemez (sanallaştırma yalnızca dikey). Ölçüm: 1000 satırı baştan sona kaydırmak eskiden yaklaşık 35 bin düğüm oluşturuyordu, şimdi hiç oluşturmuyor. Aktif satır pencereden çıkınca kendi yuvasında sabitlenir, böylece düzenleyici ve odak yerinde kalır.
- **Kolon bilgisi kolon başına bir kez:** Freeze, ofset ve hizalama `columnLayout`'ta kolon başına bir kez hesaplanır; hücreler hazır değeri okur.
- **Odak grid'de:** Grid kapsayıcısı `tabindex=0`. Aktif hücre `aria-activedescendant` ile gösterilir; hücreler odak almaz.
- **Aktif hücre ve satır ucuz:** Hücreler imlecin `cursor.key` (`"satır:kolon"`) ve `cursor.activeRow` değerlerini kendi konumlarıyla karşılaştırır (`data-active`, `data-active-row`). İmleç taşınınca yalnızca eski ve yeni hücrenin/satırın DOM'u değişir.
- **Callback ve `bind:` ayrımı:** Bir şey olduğunda bildirilenler callback prop (`onX(payload)`), sayfanın okuyup değiştirebileceği durum tablonun kendisinde. `bind:` kullanılmaz (`bind:this` hariç; helper'lara erişim için): başlangıç değeri prop olarak verilir (`selected`), değişiklik `table.helpers` ile yapılır, izleme callback'le (`onSelectionChange`, `onRangeChange`). Böylece aynı durumun iki sahibi olmaz ve effect içinde prop'a state kopyalamak gerekmez (Svelte: _When not to use `$effect`_).

---

## ListState (`createList`)

Liste sayfasının tek kontrol noktasıdır: filtre, sayfalama, sıralama ve sorgu burada tutulur. DataTable'ın tek veri kaynağıdır (`list={list}`, zorunlu): sorgu, sıralama (`setSort`) ve sayfalama (`paginate`) buradan okunur. Sorgu `ListResult` (sayfalı) ya da dizi (sayfalamasız) döndürebilir.

```ts
const list = dt.createList(getList, listParamsSchema, { autoLoad: true });
```

| Üye                                            | Açıklama                                                                                                                            |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `filter`                                       | Inputların bağlandığı taslak filtre (`bind:value={list.filter.x}`). `search()` çağrılana kadar sorguya gitmez.                      |
| `params`                                       | Sorguya giden, uygulanmış parametreler.                                                                                             |
| `query`                                        | Remote sorgu. `autoLoad: false` ise ilk `search()` / `refresh()` çağrısına kadar `undefined`.                                       |
| `sort`, `loading`, `loaded`                    | Okuma için.                                                                                                                         |
| `search()`, `searchOnEnter(e)`, `clear()`      | Filtreyi uygular ve 1. sayfaya döner; Enter ile arar; filtreyi sıfırlar.                                                            |
| `refresh()`                                    | Aynı parametrelerle yeniden çeker.                                                                                                  |
| `paginate({ page, perPage })`, `setSort(sort)` | Sayfalama ve sıralama. **İstek sürerken çağrılırsa yok sayılır** (art arda tıklamalar ayrı istek atmasın).                          |
| `updates`                                      | Mutasyonlarda tazelenecek sorgular: `submit().updates(...list.updates)`.                                                            |
| `updatesWith(fn)`                              | **Optimistik güncelleme** (SvelteKit `withOverride`): istek sürerken liste `fn` ile değiştirilmiş görünür, hata olursa geri alınır. |

```ts
// Optimistik: yeni değer sunucu yanıtından önce görünür (hücre düzenlemede bunu dt.createCellEdit yapar)
await updateCells([args]).updates(
	...list.updatesWith((result) => ({
		...result,
		items: result.items.map((item) => (item.id === args.id ? { ...item, [args.field]: args.value } : item))
	}))
);
```

> [!NOTE]
> Her `search` / `paginate` / `setSort` yeni bir sorgu örneği üretir (parametrelerde `timestamp` vardır). `refresh()` ve `.updates()` ise aynı örneği tazeler. Tablo yeni sorgunun verisi gelince en üste kayar; tazelemede konumu korur.

---

## Tablo tanımı (`defineTable`)

Kolonlar ve kolon başına izinler `page.shared.ts`'te **tek tanımda** durur. Sunucunun kabul ettiği sıralama alanları, filtreler ve hücre düzenlemeleri yalnızca buradaki işaretlerden türer; istemci ile sunucu birbirinden kopamaz.

```ts
// page.shared.ts (utils/table.js doğrudan içe aktarılır: sunucuda da çalışır)
import { defineTable } from '#lib/components/ui/datatable/utils/table.js';

export const TABLE = defineTable({
	defaultSort: 'text_required', // sortable alanlardan; '-alan' azalan, çoklu: '-number_optional,text_required'
	columns: {
		id: { label: 'dt_id', sortable: true },
		text_required: { label: 'dt_text_required', sortable: true, filter: true, edit: v.pipe(v.string(), v.trim(), v.nonEmpty('err_required')) },
		number_optional: { label: 'dt_number_optional', type: 'number', width: '130px', sortable: true, filter: true, edit: true },
		select_optional_single: { options: Object.values(Options), filter: true, edit: true },
		bool_optional: { type: 'bool', filter: true, edit: true, editable: (row) => !row.locked }, // satır kuralı
		updated: { type: 'datetime', sortable: true }
	}
});
```

| Grup             | Ayarlar                                                                                             | Kim kullanır      |
| ---------------- | --------------------------------------------------------------------------------------------------- | ----------------- |
| Sunum            | `label`, `type`, `width`, `align`, `alignHeader`, `alignFooter`, `hidden`, `resizeable`, `options`  | istemci           |
| İzinler (opt-in) | `sortable`, `filter` (`true`: türü kolondan), `edit` (`true`: türe göre şema, ya da valibot şeması) | sunucu doğrular   |
| Satır kuralı     | `editable: (row) => boolean` (saf)                                                                  | istemci ve sunucu |

`filter: true` türü kolondan alır: `options` → seçim, `number` → aralık, `date` → tarih aralığı (takvim günü), `datetime` → tarih-saat aralığı (uygulama saat diliminde, `config.timezone`; bitiş dakikası dahil), `bool` → evet/hayır, diğerleri → içerir. `edit: true` düzenleyicinin verdiği değer tipine göre şema kullanır (metin: kırpılmış string, sayı: `number | null`, bool, tarih: `'YYYY-MM-DD' | null`, `options`: listeden biri ya da `null`).

**`defaultSort`** PocketBase biçimindedir: `'-'` azalan, virgülle çoklu, ilk alan öncelikli (`'-updated'`, `'-number_optional,text_required'`, `''` = PocketBase varsayılanı). **Derleme zamanında denetlenir:** tanımda olmayan ya da `sortable: true` olmayan alan, tekrar eden alan editörde hata verir (örn. `"Geçersiz defaultSort: 'nam' tanımda yok ya da sortable: true değil"`). Parçalar arasında boşluk yazılmaz (`'-a,b'`). Aynı denetim çalışma zamanında da yapılır (modül yüklenirken hata).

**Türetilenler:**

| Üye                                             | Nerede                          | Açıklama                                                                                                                                                                     |
| ----------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TABLE.listParamsSchema`                        | `query(...)`, `createList(...)` | Yalnızca `page`, `perPage` (≤ 1000), doğrulanmış `options.sort` (varsayılanıyla) ve `filterData`. `expand` / `fields` istemciden gelmez, gerekiyorsa sunucuda sabit verilir. |
| `TABLE.filters`                                 | `toPb`, `FilterBar`             | `defineFilters` çıktısı (etiketler kolonlardan).                                                                                                                             |
| `TABLE.cellEditSchema` / `cellsEditSchema`      | `command(...)`, `validateCell`  | Yalnızca `edit` verilen alanlar düzenlenebilir.                                                                                                                              |
| `TABLE.canEdit(row, field)`, `TABLE.ruleFields` | sunucu                          | Satır kuralı olan alanlarda kaydın güncel hâli okunup denetlenir (Simple CRUD: `assertEditable`, 403).                                                                       |
| `TABLE.columnsFor<Item>(opts)`                  | sayfa                           | DataTable kolonları (aşağıda).                                                                                                                                               |

### Sayfada kolonlar: `columnsFor<Item>()`

Tanım satır tipini bilmez (alan adları string); veri kaynağı koleksiyon, view ya da özel sorgu olabilir. `Item` her zaman listenin döndürdüğü tiptir ve kontrol sayfada yapılır:

```ts
type Item = Awaited<ReturnType<typeof getList>>['items'][number];
const columns = TABLE.columnsFor<Item>({
	prepend: [
		{ field: '_select', type: 'select' },
		{ field: '_actions', type: 'actions', label: 'dt_actions' }
	],
	override: { id: { width: '80px' }, bool_optional: { editable: (row) => row.owner === me } },
	append: [{ field: '_total', label: 'Toplam', type: 'number' }],
	order: ['_select', 'id'] // isteğe bağlı; listede olmayanlar mevcut sıralarıyla sona
});
```

**Kural: sayfa sunumu değiştirebilir, izin veremez.**

- Tanımdaki bir alan `Item`'da yoksa **derleme hatası** (yazım hatası ya da view'ın döndürmediği alan).
- `override` yalnızca sunumu ezer; `sortable` / `filter` / `edit` verilemez (tip hatası). `editable` yalnızca **daraltılır**: `false` ya da tanımdaki kuralla VE'lenen ek kural.
- `prepend` / `append` kolonları istemcide yaşar: sıralanmaz, filtrelenmez, düzenlenmez (tip seviyesinde engellenir).

> [!IMPORTANT]
> Bir kolona `sortable` / `filter` / `edit` eklemek **sunucuda yeni bir izin açar**. Satır kuralı (`editable`) saf olmalı (sunucuda da çalışır); `t()`, snippet ya da bileşen tanımda kullanılamaz, etiketler çeviri anahtarıdır.

## Filtreler (`defineFilters`, `FilterBar`)

Filtrelenebilecek alanlar `page.shared.ts`'te **bir kez** tanımlanır. Aynı tanımdan üç şey üretilir: sunucunun doğruladığı şema, güvenli PocketBase filtresi ve filtre arayüzü. `defineTable` kullanılıyorsa filtreler kolonlardaki `filter` işaretinden gelir (`TABLE.filters`, etiketler kolonlardan):

```ts
const filter = TABLE.filters.toPb(locals.pb, params.filterData); // page.remote.ts
```

```svelte
<dt.FilterBar {list} filters={TABLE.filters} />
```

Tablo tanımı olmadan tek başına da kullanılabilir:

```ts
// page.shared.ts (utils/filter.js doğrudan içe aktarılır: sunucuda da çalışır)
import { defineFilters } from '#lib/components/ui/datatable/utils/filter.js';

export const FILTERS = defineFilters({
	text_required: 'text', // içerir (~)
	number_optional: 'number', // en az / en çok
	date_optional: 'date', // başlangıç / bitiş (gün dahil)
	bool_optional: 'bool', // Tümü / Evet / Hayır
	select_optional_single: { type: 'select', options: Object.values(Options) } // eşittir
});
export const listParamsSchema = v.object({ …, filterData: FILTERS.schema });
```

```ts
// page.remote.ts
const filter = FILTERS.toPb(locals.pb, params.filterData); // filtre yoksa ''
```

```svelte
<!-- +page.svelte: etiketler kolonlardan gelir -->
<dt.FilterBar {list} filters={FILTERS} {columns} />
```

- **Arayüz:** Metin filtreleri satır içinde (hızlı arama, Enter arar). Sayı, tarih, evet/hayır ve seçim filtreleri "Filtreler" panelinde; butonda uygulanmış filtre sayısı görünür. Ara uygular, Temizle tüm filtreleri (metin dahil) sıfırlayıp arar.
- **Değerler** hep metindir, `''` filtre yok demektir. `list.filter` anahtarları: metin/evet-hayır/seçim için alan adı, sayı ve tarih için `alan__min` / `alan__max`.
- **Filtreler birlikte uygulanır** (VE).

> [!IMPORTANT]
> **Güvenlik:** Filtre alanları ve operatörleri tanımla sınırlıdır (sıralamadaki `sortable` gibi). Sunucu değerleri `FILTERS.schema` ile doğrular (tanımda olmayan anahtarlar atılır, geçersiz sayı/tarih reddedilir). `toPb` alan adlarını yalnızca tanımdan alır, değerleri yer tutuculara (`{:f0}`) koyar. İstemci ham filtre metni gönderemez; liste şemasında serbest bir `filter` alanı bulunmamalı.

## Kolonlar

```ts
type Column<TData> = {
	field: Field<TData>; // veri alanı ya da '_' ile başlayan sanal alan ('_actions', '_select')
	label?: string; // çeviri anahtarı olabilir; bulunamazsa olduğu gibi gösterilir
	type?: 'text' | 'number' | 'bool' | 'date' | 'datetime' | 'list' | 'json' | 'actions' | 'select';
	hidden?: boolean;
	resizeable?: boolean; // varsayılan true
	sortable?: boolean; // elle yazılan kolonda varsayılan true; defineTable'da opt-in (varsayılan false). actions/select sıralanmaz
	align?: 'left' | 'center' | 'right';
	alignHeader?: Align;
	alignFooter?: Align;
	width?: Width; // '120px' | 'minmax(50px,1fr)' | 'minmax(1fr,2fr)'
	editable?: boolean | ((row: TData) => boolean);
	options?: readonly (string | { value: string; label: string })[]; // düzenlemede açılır liste; { value, label } ise hücre, kayıt görünümü ve Excel etiketi gösterir
	exportValue?: (row: TData) => unknown; // Excel'e aktarmada yazılacak değer (varsayılan: alan değeri)
};
```

**Tip verilmezse** değerden tahmin edilir (`utils/value.ts`; tablo hücresi ve Excel'e aktarma aynı kuralı kullanır): boolean → bool, number → number, dizi → list, nesne → json, `YYYY-MM-DD` → date, PocketBase tarih-saati → datetime. Kesin sonuç için `type` verin; örneğin `'5'` gibi bir metin `text` sayılır.

**Varsayılan genişlik** (`width` verilmezse, `dt.DEFAULT_COLUMN_WIDTHS`): sabit px (alpha.295'ten önce `minmax`). Kolon ekran genişliğine göre değişmez; tablo dar kalırsa sağda boş alan olur.

| Tip      | Genişlik |
| -------- | -------- |
| text     | `160px`  |
| number   | `120px`  |
| bool     | `90px`   |
| date     | `120px`  |
| datetime | `170px`  |
| list     | `180px`  |
| json     | `200px`  |
| actions  | `100px`  |
| select   | `44px`   |

**Esnek genişlik:** `width: 'minmax(120px,1fr)'` kolonu en az 120 px yapar ve tablodaki boş alanı diğer esnek kolonlarla `fr` oranında paylaştırır; tablo her ekranda kartı doldurur. Bir kolon elle genişletilince diğer esnek kolonlar o anki genişliklerinde px'e sabitlenir. Demo: Veri Tablosu → Demolar → Esnek Genişlik.

**Saat dilimi:** `datetime` gerçek andır (PocketBase'de UTC); uygulama saat diliminde (`config.timezone`) gösterilir, düzenlenir ve filtrelenir, tarayıcının saat dilimi kullanılmaz. Filtre paneli `inputs/` bileşenlerini kullanır (sayı: `Number nullable`, boş = filtre yok, 0 ≠ boş). `date` takvim günüdür (UTC gece yarısı) ve çevrilmeden gösterilir. Ayrıntı: `src/lib/utils/timezone.ts`.

**Varsayılan hizalama:** number / date / datetime sağda; bool / actions / select ortada; diğerleri solda. Başlık ve footer, verilmezse kolonun hizasını izler.

**Özel kolonlar:**

```ts
{ field: '_select', type: 'select' },                       // satır seçim onay kutuları (selection açıkken görünür)
{ field: '_actions', type: 'actions', label: 'dt_actions' }, // içerik: actions snippet'i
```

---

## Props

| Prop                                                    | Tip                                                                                             | Varsayılan               | Açıklama                                                                                                       |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `list`                                                  | `ListSource`                                                                                    | **zorunlu**              | `createList` sonucu: sorgu, sıralama ve sayfalama buradan gelir.                                               |
| `columns`                                               | `Column[]`                                                                                      | **zorunlu**              |                                                                                                                |
| `footers`                                               | `Footer[]`                                                                                      | `[]`                     | Footer satırları (bkz. [Footer](#footer)).                                                                     |
| `selection`                                             | `'none' \| 'single' \| 'multiple'`                                                              | `'none'`                 | Satır seçimi.                                                                                                  |
| `selected`                                              | `id[]`                                                                                          | `[]`                     | **Başlangıç** seçimi (yalnızca kurulurken okunur). Sonrası: `table.helpers`, `onSelectionChange`.              |
| `freezeLeft` / `freezeRight`                            | `number`                                                                                        | `0`                      | Soldan / sağdan sabit kolon sayısı (görünür kolonlara göre).                                                   |
| `borders`                                               | `'none' \| 'horizontal' \| 'vertical' \| 'both'`                                                | `'horizontal'`           | Hücre çizgileri.                                                                                               |
| `density`                                               | `'compact' \| 'normal' \| 'relaxed'`                                                            | `'compact'`              | Satır yüksekliği 40 / 48 / 56 px (`dt.DENSITY_ROW_HEIGHTS`).                                                   |
| `persist`                                               | `string`                                                                                        | —                        | Kullanıcı ayarlarını bu anahtarla `localStorage`'da saklar. **Uygulamada tekil olmalı.**                       |
| `headerRowHeight` / `dataRowHeight` / `footerRowHeight` | `number`                                                                                        | 44 / yoğunluğa göre / 40 | `dataRowHeight` yoğunluğun yerine geçer; kullanıcı yoğunluk seçerse o geçerli olur.                            |
| `settings`                                              | `boolean`                                                                                       | `true`                   | Alt bardaki tablo ayarları düğmesi.                                                                            |
| `exportable`                                            | `boolean \| { fileName?: string; sheetName?: string }`                                          | `true`                   | Alt bardaki Excel'e aktar düğmesi; nesneyle dosya ve sayfa adı (bkz. [Excel'e aktarma](#excele-aktarma-xlsx)). |
| `rowClass`                                              | `(row) => string \| undefined`                                                                  | —                        | Satırın tüm hücrelerine class ekler.                                                                           |
| `validateCell`                                          | `(e) => string \| undefined`                                                                    | —                        | Düzenlemede kayıttan önce doğrulama.                                                                           |
| `tableClass` / `containerClass` / `mainClass`           | `string`                                                                                        | —                        | Ek class'lar.                                                                                                  |
| Snippet'ler                                             | `toolbar`, `statusbar`, `actions(row)`, `contextMenu(row)`, `headerRow`, `dataRow`, `footerRow` | —                        | Bkz. [Render'ın tam kontrolü](#renderın-tam-kontrolü-snippetler).                                              |

---

## Olaylar

| Olay                             | Payload                                                    | Ne zaman                                                                                                                                                               |
| -------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onLoad`                         | `{ items, page, perPage, totalItems, totalPages, reason }` | Tabloda yeni veri göründü. `reason: 'query'` yeni sorgu (ilk yükleme, sayfa, sıralama, arama); `'refresh'` aynı sorgunun tazelenmesi (optimistik güncellemeler dahil). |
| `onError`                        | `App.Error`                                                | Sorgu hata verdi; her yeni hata bir kez. Tablo ayrıca mesaj kartı gösterir.                                                                                            |
| `onRowClick`                     | `row`                                                      | Tek tıklama (hücre içi buton/link hariç). Satırı seçmez.                                                                                                               |
| `onRowActivate`                  | `row`                                                      | Çift tıklama ya da Enter (düzenlenebilir hücrede Enter düzenleme başlatır).                                                                                            |
| `onCellClick` / `onCellDblClick` | `{ row, rowIndex, field, colIndex, value, event }`         | Hücre tıklamaları.                                                                                                                                                     |
| `onContextMenu`                  | aynı                                                       | Sağ tık. Kendi menünüzü çizmek için (hazır menü için `contextMenu` snippet'i). Verilirse tarayıcı menüsü açılmaz; seçim içindeyse seçim korunur.                       |
| `onActiveCellChange`             | `{ row, rowIndex, field, colIndex } \| undefined`          | Aktif hücre değişti.                                                                                                                                                   |
| `onKeyDown`                      | `(e, { cell, ranges, selected })`                          | Grid odaktayken tuş; **yerleşik davranıştan önce**. `e.preventDefault()` yerleşik davranışı engeller. Düzenleyici açıkken çağrılmaz.                                   |
| `onSelectionChange`              | `id[]`                                                     | Satır seçimi değişti (kullanıcıdan ya da `table.helpers`'tan).                                                                                                         |
| `onRangeChange`                  | `RangeInfo \| undefined`                                   | Hücre seçimi değişti.                                                                                                                                                  |
| `onVisibleRowsChange`            | `{ first, last, total }`                                   | Görünen satırlar değişti (yalnızca aralık değişince).                                                                                                                  |
| `onCellEdit`                     | `{ row, field, value, oldValue }`                          | Hücre düzenlendi; sayfa kaydeder.                                                                                                                                      |
| `onCellsEdit`                    | `(edits[], { invalid })`                                   | Yapıştırmada toplu kayıt. Verilmezse her hücre için `onCellEdit`.                                                                                                      |
| `onCopy`                         | `{ rows, cols, partial }`                                  | Ctrl+C panoya yazıldı. Tablo kendi "Kopyalandı" bildirimini zaten gösterir; callback ek iş içindir. `partial`: çoklu seçim tek blok yapılamadı, son alan kopyalandı.   |

Tipler: `dt.CellEvent`, `dt.ActiveCell`, `dt.LoadEvent`, `dt.KeyContext`, `dt.RangeInfo`, `dt.VisibleRows`, `dt.CellEditEvent`.

---

## Klavye ve fare

Klavye, grid odaktayken çalışır. Bir hücreye tıklamak grid'e odak verir.

### Gezinme

| Tuş                  | Davranış                                                          |
| -------------------- | ----------------------------------------------------------------- |
| (Tab ile gelince)    | Aktif hücre yoksa görünen ilk satırın ilk hücresi aktif olur      |
| ← → ↑ ↓              | Bir hücre; ilk satırda ↑ kolonun başlığına (sıralanabilirse)      |
| Tab / Shift+Tab      | Odak tablodan çıkar (tablo tek durak). Düzenlerken: kaydedip yana |
| Home / End           | Satırın ilk / son kolonu                                          |
| Ctrl+Home / Ctrl+End | İlk / son hücre (10.000. satıra tek karede)                       |
| PageUp / PageDown    | Ekrana sığan satır sayısı kadar                                   |
| Enter                | Düzenlenebilir hücrede düzenleme; diğerlerinde `onRowActivate`    |
| Esc                  | Önce hücre seçimini, sonra satır seçimini temizler                |

### Seçim ve pano

| Tuş / hareket                    | Davranış                                          |
| -------------------------------- | ------------------------------------------------- |
| Shift + gezinme tuşları          | Aralığı genişletir                                |
| Shift + tıklama                  | Aktif hücreden tıklanana aralık                   |
| Sürükleme                        | Aralık; veri alanının kenarında otomatik kaydırma |
| **Ctrl/⌘ + tıklama / sürükleme** | Seçime yeni alan ekler (çoklu seçim)              |
| Space / Shift+Space              | Satır seçimini değiştirir / aralık seçer          |
| Ctrl/⌘+A                         | Sayfadaki satırları seçer (`multiple`)            |
| Ctrl/⌘+C / Ctrl/⌘+V              | Kopyala / yapıştır                                |

### Düzenleme

| Tuş                                          | Davranış                  |
| -------------------------------------------- | ------------------------- |
| Yazmaya başlamak / F2 / Enter / çift tıklama | Düzenlemeyi başlatır      |
| Backspace                                    | Boş başlatır              |
| Enter / Shift+Enter                          | Kaydedip alt / üst satıra |
| Tab / Shift+Tab                              | Kaydedip yana             |
| ↑ ↓ (metin, sayı)                            | Kaydedip taşır            |
| Esc                                          | İptal                     |

Yazmaya başlamak: metin ve sayıda yazılan karakterle boş başlar. Tarihte alan mevcut değerle açılır ve tuş tarayıcının tarih alanına yazılır ("21" → gün 21, ay ve yıl korunur); bunun için editör tuşun içinde hemen çizilip odaklanır (`flushSync`) ve tuş engellenmez. Liste (select) yalnızca açılır.

Geçersiz tarih: tarayıcının tarih alanı eksik ya da takvimde olmayan tarihte (31.02) değeri boş verir; editör bunu `validity.badInput` ile ayırır, boş (sil) olarak kaydetmez: "Geçersiz değer" gösterir, açık kalır. Yapıştırmada tarih `YYYY-MM-DD` (ya da PocketBase'in `YYYY-MM-DD hh:mm:ss.sssZ` biçimi, Ctrl+C) olmalı ve takvimde bulunmalı; değilse yapıştırılamayanlar arasında sayılır. Tarih-saat iki biçimde yapıştırılır: saat dilimli (Ctrl+C'nin verdiği `2026-10-27 19:37:00.000Z`, ISO `+03:00`) kesin bir an olarak, dilimsiz (`2026-10-27 22:37`) uygulama saat dilimindeki duvar saati olarak. Liste kolonları (çoklu seçim) düzenlenemediği için yapıştırmada atlanır.

### Başlık

| Hareket                      | Davranış                                               |
| ---------------------------- | ------------------------------------------------------ |
| Tıklama / Enter / Space      | Yalnızca o kolona göre sırala: artan → azalan → kapalı |
| **Ctrl/⌘ + tıklama / Enter** | Çoklu sıralama (diğerleri korunur)                     |
| ← →                          | Başlıklar arasında (sıralanabilir olanlar)             |
| ↓ / Esc                      | Veriye: aynı kolonun ilk satırı                        |
| Kenardaki tutamağı sürükleme | Genişlik (en az 50 px)                                 |

Başlıklar Tab sırasında değildir (`tabindex=-1`): tablo klavyede tek duraktır, başlığa veride ilk satırda ↑ ile gelinir. İmleç klavyeyle başlıktayken aktif hücrenin çerçevesi gizlenir (görünür tek odak başlık); veriye dönünce geri gelir.

> [!TIP]
> Hücre içindeki butonlar `tabindex=-1`'dir; klavyeyle gezinme grid üzerinden yapılır. Odak hücredeki bir butondayken (örneğin drawer kapanınca tarayıcı odağı butona geri verir) Tab, Esc ya da ok tuşları odağı aktif hücreye döndürür.

---

## Satır seçimi

```svelte
<script lang="ts">
	const columns: dt.Column<Item>[] = [{ field: '_select', type: 'select' } /* … */];
</script>

<!-- selected: başlangıç seçimi (isteğe bağlı). Değiştirmek: table.helpers; izlemek: onSelectionChange -->
<dt.DataTable bind:this={table} {list} {columns} selection="multiple" selected={['abc123']} onSelectionChange={(ids) => console.log(ids)} />
<button onclick={() => table?.helpers.clearSelection()}>Seçimi temizle</button>
```

- **Seçimin sahibi tablodur.** `selected` yalnızca başlangıç değeridir; sonradan değişmesi tabloyu etkilemez. Sayfa seçimi `table.helpers` ile okur ve değiştirir (`getSelected`, `setSelected`, `deselect`, `clearSelection`), değişiklikleri `onSelectionChange(ids)` ile izler (kullanıcıdan ya da helper'dan gelsin).
- Seçim **satır `id`'siyle** tutulur; tazeleme, sıralama ve sayfa değişiminde doğru kayıtlar seçili kalır. **Sayfalar arası korunur.**
- Başlıktaki onay kutusu üç durumludur ve yalnızca **yüklü sayfayı** seçer ya da kaldırır.
- Hücreye tıklamak satırı **seçmez** (`single` ve `multiple`); yalnızca hücreyi aktif yapar. Satır seçimi seçim kolonundan, Space / Shift+Space / Ctrl+A ile yapılır.
- **Aktif satır** (aktif hücrenin satırı) hafifçe renklenir (`--dt-row-active`): işlem yapılan satır gözle izlenir. Seçili satır ve hücre aralığı rengi bunun üzerindedir.
- Seçim kolonu `selection` kapalıyken görünmez ve "Kolonlar" menüsünde listelenmez.
- Alt barda "N seçili · Seçimi temizle" görünür.

---

## Hücre aralığı ve çoklu seçim

- **Tek aralık:** Shift ile (tuş, tıklama) ya da sürükleyerek seçilir. Aralık, sabit uç (anchor) ile aktif hücrenin dikdörtgenidir.
- **Çoklu seçim (Excel gibi):** Ctrl/⌘ + tıklama ya da sürükleme seçime yeni alan ekler. Shift son alanı genişletir. Seçili bir hücreye Ctrl+tıklama onu çıkarmaz, yalnızca aktif yapar.
- **Alt bar özeti:** "48 hücre · Toplam: 1.871,96 · Ort.: 233,99". Örtüşen hücreler bir kez sayılır; toplam ve ortalama yalnızca sayılardan hesaplanır. Sığmazsa `…` ile kısalır; tam metin `title`'dadır. Bar yüksekliğini değiştirmez.
- **Sayfadan okuma:** `onRangeChange(info)` → `{ ranges: CellRange[], count, numericCount, sum, average }` ya da seçim yoksa `undefined`.

```svelte
<script lang="ts">
	let range = $state<dt.RangeInfo>();
</script>

<dt.DataTable {list} {columns} onRangeChange={(info) => (range = info)} />
{#if range?.numericCount}<p>Seçilenlerin toplamı: {range.sum}</p>{/if}
```

---

## Kopyalama ve yapıştırma

**Ctrl/⌘+C** seçimi (yoksa aktif hücreyi) sekmeyle ayrılmış metin (TSV) olarak kopyalar; Excel ve Google Sheets'e yapıştırılabilir.

**Kopyalandı bildirimi:** Tablo, kopyalamadan sonra kendi sağ üst köşesinde küçük bir bilgi kutusu gösterir ("Kopyalandı · N hücre panoya kopyalandı."). Kutu yukarıdan kayarak gelir, 2,5 saniye sonra gider (kısmi kopyada uyarı renginde, 5 saniye). `role="status"` olduğu için ekran okuyucu da okur. Sayfanın toast yazması gerekmez.

- Seçim ve işlem kolonları atlanır. Değerler ham hâliyle kopyalanır: liste virgülle birleşir, nesne JSON olur, hücre içi sekme ve satır sonu boşluk olur.
- **Çoklu seçim:**
  - Alanlar aynı kolonlardaysa satırlar alt alta, aynı satırlardaysa kolonlar yan yana birleşir.
  - Değilse yalnızca son alan kopyalanır; bildirim uyarı renginde gösterilir ve `onCopy` `partial: true` ile çağrılır.

**Ctrl/⌘+V**, tarayıcının `paste` olayıyla çalışır; pano izni gerekmez.

- TSV okunur; Excel'in tırnaklı hücreleri de çözülür.
- **Tek değer + birden çok hücre ya da çoklu seçim:** Tüm alanlar doldurulur.
- **Blok:** Son alanın sol üstünden yazılır; yazılan alan seçili olur.
- **Atlananlar:** Düzenlenemeyen hücreler sessizce atlanır. Geçersiz değerler kaydedilmez ve `invalid` olarak sayılır.
- **Bool:** `evet / hayır / true / false / 1 / 0 / ✓` kabul edilir.
- **Kayıt:** `onCellsEdit` ile tek istekte yapılır (bkz. [Hücre düzenleme](#hücre-düzenleme)).

---

## Excel'e aktarma (XLSX)

Alt çubukta, kolonlar ile ayarlar düğmesinin arasında **Excel'e aktar** düğmesi vardır (varsayılan açık). Dosya tamamen tarayıcıda üretilir: sunucuya istek atılmaz, bağımlılık yoktur. Yazıcı (`src/lib/utils/xlsx-write.ts`) ilk tıklamada yüklenir, sayfa paketine girmez.

```svelte
<dt.DataTable {list} {columns} />
<!-- düğme var -->
<dt.DataTable {list} {columns} exportable={false} />
<!-- düğme yok -->
<dt.DataTable {list} {columns} exportable={{ fileName: 'urunler.xlsx', sheetName: 'Ürünler' }} />
<button onclick={() => table?.helpers.exportXlsx()}>Excel'e aktar</button>
<!-- sayfanın kendi düğmesi -->
```

**Ne aktarılır**

- **Satırlar:** tabloda yüklü satırların hepsi, ekrandaki sırayla (sanal kaydırmada çizilmeyenler de; DOM'dan okunmaz). Footer aktarılmaz; satır seçimi sonucu etkilemez.
- **Sayfalı liste:** yalnızca açık sayfa tarayıcıdadır ve yalnızca o aktarılır; diğer sayfalar için istek atılmaz. Toplam kayıt yüklü satırdan fazlaysa düğmenin ipucu bunu söyler ("Bu sayfadaki 30 kaydı Excel'e aktar"). Bütün kayıtlar gerekiyorsa sayfa başına kayıt sayısını büyütün.
- **Kolonlar:** görünür kolonlar, ekrandaki sırayla. Gizlenen kolonlar, `actions` ve `select` tipleri ve `_` ile başlayan sanal kolonlar aktarılmaz.
- **Başlık:** tablodaki metin (`t(label)`); kalın, dondurulmuş, otomatik filtreli.

**Hücre tipleri** tablodaki kuralla aynıdır (kolonun `type`'ı, yoksa değerden tahmin; `utils/value.ts`):

| Tip      | Excel hücresi                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------ |
| number   | Sayı (sonlu değilse metin)                                                                       |
| bool     | DOĞRU / YANLIŞ                                                                                   |
| date     | Gerçek tarih; takvim günü UTC'den okunur, gün kaymaz                                             |
| datetime | Gerçek tarih-saat; `config.timezone`'daki duvar saati (tablodaki gibi, bilgisayarın saati değil) |
| list     | `, ` ile birleştirilmiş metin                                                                    |
| json     | `JSON.stringify` metni                                                                           |
| text     | Metin. `=`, `+`, `-`, `@` ile başlayan metin formüle, `007` sayıya dönüşmez                      |
| boş      | Boş hücre                                                                                        |

- `options` `{ value, label }` biçimindeyse değer yerine etiketi yazılır (tablodaki gibi; çoklu seçimde her eleman). Etiket `utils/value.ts`'teki `optionLabel` ile bulunur; `exportValue` verilmiş kolonda onun döndürdüğü yazılır.
- Excel sınırları: 32.767 karakteri aşan metin kısaltılır; 1900-03-01 öncesi ve 9999 sonrası tarihler metin olarak yazılır. XML'de geçersiz kontrol karakterleri atılır.
- **Snippet ile çizilen kolon:** varsayılan olarak ham alan değeri yazılır. Ekrandakini yazdırmak için kolona `exportValue` verin (`columnsFor`'un `override`'ında da olur):

```ts
{ field: 'customer', label: 'Müşteri', exportValue: (row) => row.expand?.customer?.name }
```

**Dosya ve sayfa adı:** varsayılan olarak sayfanın menüdeki adından (sayfa başlığı ve konum çubuğuyla aynı, seçili dilde) ve bugünün tarihinden (`config.timezone`): "Basit CRUD" → `basit-crud-2026-12-18.xlsx`, sayfa adı "Basit CRUD". Menüde kaydı olmayan sayfada `persist` anahtarı, o da yoksa `tablo`. `fileName` verilirse geçersiz karakterleri temizlenip olduğu gibi kullanılır.

**Durumlar:** satır yokken, liste yüklenirken ve dosya hazırlanırken düğme devre dışıdır (çift tıklama iki dosya indirmez). Hata olursa tablonun kendi bildirimi ("Dışa aktarılamadı") sağ üstte görünür.

**Süre:** 10.000 satır × 15 kolon geliştirme sunucusunda yaklaşık 0,3 sn (tablodan hücrelere ~85 ms, XML ve ZIP ~180 ms); ana iş parçacığı en fazla ~125 ms bloklanır, dosya ~790 KB.

---

## Hücre düzenleme

### Tablo tarafı

```ts
const columns: dt.Column<Item>[] = [
	{ field: 'text_required', editable: true },
	{ field: 'number_optional', type: 'number', editable: true },
	{ field: 'select_optional_single', editable: true, options: Object.values(DemoCrudSelectOptionalSingleOptions) },
	{ field: 'date_optional', type: 'date', editable: true },
	{ field: 'bool_optional', type: 'bool', editable: true },
	{ field: 'text_optional', editable: (row) => !row.locked } // satır bazında
];
```

| Kolon tipi         | Düzenleyici                                                                 | `onCellEdit`'teki `value` |
| ------------------ | --------------------------------------------------------------------------- | ------------------------- |
| text               | Metin                                                                       | `string`                  |
| number             | Metin + sayısal klavye; dile göre ondalık (`747,44`), virgül ve nokta kabul | `number \| null`          |
| date               | Tarih seçici                                                                | `'YYYY-MM-DD' \| null`    |
| datetime           | Tarih-saat seçici (uygulama saat dilimi, `config.timezone`)                 | ISO `string \| null`      |
| `options` verilmiş | Açılır liste                                                                | `string \| null`          |
| bool               | Düzenleyici yok: F2 / Enter / çift tıklama değeri tersine çevirir           | `boolean`                 |

**Düzenlenebilirliğin önceliği:** `<DataCell editable>` → kolondaki fonksiyon ya da boolean → hiçbiri yoksa düzenlenemez. Ayrıca `onCellEdit` verilmemişse hiçbir hücre düzenlenmez.

### Sayfa tarafı (önerilen kalıp)

Düzenlenebilir alanlar ve doğrulamaları tablo tanımındadır (`edit`, satır kuralı `editable`); istemci ve sunucu aynı şemayı kullanır (bkz. [Tablo tanımı](#tablo-tanımı-definetable)).

```ts
// page.remote.ts — tek komut: tek hücre de bir elemanlı liste olarak gelir (RESOURCE: sayfanın yetki kaynağı)
export const updateCells = command(TABLE.cellsEditSchema, async (edits) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	await assertEditable(edits); // satır kuralı olan alanlarda: kaydı oku, TABLE.canEdit, değilse 403
	// kayıt bazında birleştir, her kayıt tek istek: update(id, { [field]: value ?? '' })
	await requested(getList, 1).refreshAll();
});
```

```ts
// +page.svelte — doğrulama, anında gösterme, kaydetme ve hata bildirimi tek yardımcıda
const cellEdit = dt.createCellEdit({ list, table: TABLE, save: updateCells, onError: toaster.error });
```

```svelte
<dt.DataTable {list} {columns} {...cellEdit} />
```

`dt.createCellEdit` DataTable'a üç özellik verir:

| Özellik        | Ne yapar                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `validateCell` | Kayıttan önce `TABLE.cellEditSchema` ile doğrular; mesaj dönerse düzenleyici açık kalır, mesaj hücrenin altında görünür (çeviri anahtarıysa çevrilir). |
| `onCellEdit`   | Tek hücreyi `save([düzenleme])` ile kaydeder; yeni değer `list.updatesWith` ile hemen görünür, hata olursa SvelteKit geri alır.                        |
| `onCellsEdit`  | Yapıştırma: tek istek. Geçersiz hücre sayısı `onError(null, 'N hücre yapıştırılamadı')` ile bildirilir.                                                |

Kayıt hatası `onError(error)` ile bildirilir (`toaster.error` bu imzaya uyar).

Liste sorgusu sayfalı (`ListResult`, `{ items, … }`) ya da sayfalamasız (dizi) olabilir; `createCellEdit` ikisinde de çalışır. Sayfalamasız tabloda (ör. tüm kayıtların ağaç sırasıyla geldiği Ayarlar → Kaynaklar) sayfalama ve sayfa boyutu kutusu gösterilmez: sorgu dizi döndürmeli.

> [!IMPORTANT]
> **Neden `form` değil `command`?** Hücre düzenleme, sayfadan bağımsız tablonun içinden, kodla ve tipli bir değerle (sayı, boolean, null) yapılır. Form fonksiyonları ise bir `<form>` elemanı ve FormData'dan okunan metin değerleri gerektirir. Kural: tek hücre için `command` + `withOverride`, çok alanlı düzenleme için drawer'daki `form` + `preflight`.

**Davranış:**

- Kayıt sürerken hücre "kaydediliyor" görünür (soluk, italik).
- Yeni değeri hemen göstermek SvelteKit'in işidir (`withOverride`); tablo kendi bekleyen değerini tutmaz.
- Veri tazelenince seçili aralık korunur.
- Açık sayfa artık yoksa (ör. son sayfadaki son kayıt silindi) son geçerli sayfaya geçilir.
- Düzenlerken veri tazelenip satırlar yer değiştirirse düzenleyici kaydını izler (yazılan metin ve imleç korunur); değer hep düzenlemeye başlanan kayda yazılır. Kayıt listeden çıktıysa düzenleme iptal olur.

---

## Satır silme (`createRowDelete`)

Silmenin sayfaya özgü olmayan kısmı tek yardımcıda: onay sorusu, silme komutu, listeyi tazeleme, silinenleri seçimden çıkarma (`table.helpers.deselect`) ve bildirim. Seçimi tablodan okuduğu için tabloyu (`bind:this`) alır.

```ts
// page.remote.ts — tek komut: tek kayıt da bir elemanlı liste olarak gelir (RESOURCE: sayfanın yetki kaynağı)
export const deleteRecords = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	// her id için collection.delete(id); hata varsa throwError
	await requested(getList, 1).refreshAll();
});
```

```ts
// +page.svelte
let table = $state<ReturnType<typeof dt.DataTable<Item>>>();
const toaster = createToaster({ name: 'items-toaster' });
const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteRecords, toaster });
```

```svelte
<dt.DataTable bind:this={table} {list} {columns} onKeyDown={rowDelete.onKeyDown}>
	{#snippet contextMenu(row)}
		{const targets = $derived(rowDelete.targetsOf(row.id))}
		<dt.MenuItem label={t('delete')} danger onclick={() => rowDelete.remove(targets)} />
	{/snippet}
	{#snippet actions(row)}
		<dt.ActionButton label={t('delete')} icon="delete" onclick={() => rowDelete.remove([row.id])} />
	{/snippet}
</dt.DataTable>
```

| Üye             | Ne yapar                                                                                                                                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `remove(ids)`   | Onay sorar (tek kayıtta id ile, çokta sayıyla), onaylanırsa siler. Bildirim promise toast'tur (`toaster.promise`): silme sürerken "Siliniyor…", bitince aynı toast başarıya ya da sunucunun hata mesajına döner. |
| `targetsOf(id)` | Sağ tık hedefleri: satır seçimdeyse tüm seçim, değilse yalnızca o satır.                                                                                                                                         |
| `onKeyDown`     | Delete tuşu: seçili satırlar, seçim yoksa aktif hücrenin satırı. `preventDefault` yalnızca işlenince çağrılır.                                                                                                   |

> [!NOTE]
> `{...rowDelete}` ile yayılmaz: `remove` ve `targetsOf` DataTable özelliği değildir, tanınmayan özellik olarak HTML'e düşerdi. `onKeyDown` açıkça bağlanır. Sayfa başka tuşlar da işleyecekse kendi `onKeyDown`'ını yazıp içinde `rowDelete.onKeyDown(e, ctx)` çağırır.

---

## Sıralama

- **Biçim (PocketBase):** Alanlar virgülle ayrılır, `-` azalan demektir, ilk alan önceliklidir: `-number_optional,text_required`. Sunucuda ek bir şey gerekmez; metin `getList`'e olduğu gibi gider.
- **Arayüz:**
  - Düz tıklama yalnızca o kolona göre sıralar.
  - Ctrl/⌘ + tıklama, kolonu çoklu sıralamaya ekler, azalana çevirir ya da çıkarır.
  - Birden çok kolon sıralanıyorsa okun yanında öncelik numarası (↓¹ ↑²) ve `title`'da "2. sıralama, artan" görünür.
  - `aria-sort` yalnızca birincil kolondadır.
- **Yardımcılar:** `dt.parseSort`, `dt.formatSort`, `dt.nextSort`, `dt.isValidSort`.

> [!WARNING]
> **Sunucuda sıralama alanlarını doğrulayın.** Serbest metin bir `sort`, gösterilmeyen bir alana göre sıralayarak o alan hakkında dolaylı bilgi sızdırabilir. `defineTable` kullanılıyorsa yalnızca `sortable: true` kolonlar kabul edilir (`TABLE.listParamsSchema`, varsayılan `defaultSort`). Tanım olmadan:
>
> ```ts
> sort: v.optional(v.pipe(v.string(), v.check((s) => isValidSort(s, SORTABLE), 'Geçersiz sıralama alanı.')), 'text_required'),
> ```
>
> `sort.ts`'i `index.ts` üzerinden değil doğrudan içe aktarın (`#lib/components/ui/datatable/utils/sort.js`): sunucu tarafına Svelte bileşenleri taşınmasın.

---

## Footer

```ts
const footers: dt.Footer<Item>[] = [
	{ text_optional: 'dt_footer_sum', number_optional: 'sum(2)', date_optional: 'count()' },
	{ text_optional: 'dt_footer_avg', number_optional: 'avg(2)', bool_optional: (items) => `${items.filter((i) => i.bool_optional).length} ✓` },
	{ text_optional: 'dt_footer_max', number_optional: 'max()' }
];
```

| Değer                                  | Sonuç                                                                                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sum(n)`, `avg(n)`, `min(n)`, `max(n)` | `n` verilirse tam `n` basamak (`30,50`); `n` yoksa en fazla 2, sondaki sıfırlar yok (`20,5`)                                                          |
| `count()`                              | Boş olmayan değerlerin sayısı                                                                                                                         |
| `(items) => değer`                     | Fonksiyon; sonuç sayıysa aynı kurala göre biçimlenir                                                                                                  |
| Diğer her şey                          | Metin: çeviri anahtarıysa çevrilir (`dt_footer_sum`, `dt_footer_avg`, `dt_footer_min`, `dt_footer_max`, `dt_footer_count` hazır), değilse olduğu gibi |

- Hesaplamalar yalnızca **yüklü satırlardan, yani bu sayfadan** yapılır. Hesaplanan hücrenin `title`'ı: "Bu sayfadaki N kayıttan hesaplandı".
- Boş ve sayı olmayan değerler atlanır; `avg` yalnızca sayıların ortalamasını alır. Hiç sayı yoksa hücre boş kalır.
- Veri değişince (düzenleme, yapıştırma, optimistik güncelleme) kendiliğinden güncellenir.
- Geliştirme modunda `summ(2)` gibi kısayola benzeyip uymayan değerler için konsolda bir kez uyarı çıkar.

> [!TIP]
> **Tüm kayıtların toplamı** gerekiyorsa sunucuda hesaplayıp footer'a düz değer olarak verin; kalıba uymayan değer metin olarak gösterilir.

---

## Görünüm ve kullanıcı ayarları

- **Alt bardaki ayarlar düğmesi:** Kenarlık (yok / yatay / dikey / ikisi), yoğunluk (sık / normal / rahat), sol ve sağ sabit kolon sayısı, "Varsayılana dön".
- **"Kolonlar" menüsü:** Kolon gizleme ve gösterme.
- **Genişletme:**
  - Tutamak başlığın üzerine gelince görünür.
  - Sürükleme karede bir kez uygulanır; sürüklerken yalnızca grid şablonu değişir, bırakınca kaydedilir.
  - İlk harekette diğer `minmax` kolonlar o anki genişliklerinde px'e sabitlenir; kaymasınlar diye.
- **`persist="anahtar"`:** Genişlik, gizleme, freeze, kenarlık ve yoğunluk `localStorage`'da `slc-dt:anahtar` adıyla saklanır. "Varsayılana dön" kaydı siler. Gizli pencerede ya da depolama engelliyken ayarlar yalnızca o oturumda kalır.
- **Sabit kolonlar:** Ofsetler başlık hücrelerinin gerçek genişliğinden ölçülür (`ResizeObserver`); `minmax` kolonlarda da doğrudur.
- **İlk yükleme:** Veri gelene kadar alt bar iskelet gösterir; kontroller birlikte gelir, bar yüksekliği değişmez.

---

## Render'ın tam kontrolü (snippet'ler)

Varsayılan satırlar çoğu ihtiyaç için yeterlidir. Hücreye özel içerik, koşullu görünüm ya da hücre bazında ayar gerekirse başlık, veri ve footer satırlarını kendiniz çizebilirsiniz. **Davranışlar korunur:** gezinme, seçim, aralık, düzenleme, freeze, genişletme ve sıralama hücre bileşenlerinde ve context'te durur. Siz yalnızca ne gösterileceğine karar verirsiniz.

### Yapı

Her satır snippet'i aynı kalıbı izler: satır bileşeni, içinde hücre snippet'i, içinde hücre bileşeni.

| Satır snippet'i (DataTable prop'u) | Satır bileşeni        | Hücre snippet'i  | Hücre bileşeni              |
| ---------------------------------- | --------------------- | ---------------- | --------------------------- |
| `headerRow(hr)`                    | `<dt.HeaderRow {hr}>` | `headerCell(hc)` | `<dt.HeaderCell {hr} {hc}>` |
| `dataRow(dr)`                      | `<dt.DataRow {dr}>`   | `dataCell(dc)`   | `<dt.DataCell {dr} {dc}>`   |
| `footerRow(fr)`                    | `<dt.FooterRow {fr}>` | `footerCell(fc)` | `<dt.FooterCell {fr} {fc}>` |

Snippet'lerin aldığı değerler (tipler `types.d.ts`'te):

| Değer | Alanlar                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------ |
| `hr`  | `headerIndex`                                                                                          |
| `hc`  | `label`, `col` (`{ data: Column, originalIndex }`), `colVisibleIndex`                                  |
| `dr`  | `row` (kayıt), `rowOriginalIndex` (yüklü verideki sıra), `rowVirtualIndex`                             |
| `dc`  | `value` (ham değer), `col`, `colVisibleIndex`                                                          |
| `fr`  | `footerRow` (footer tanımı), `footerIndex`                                                             |
| `fc`  | `value` (footer tanımındaki ham değer: kısayol metni, fonksiyon ya da metin), `col`, `colVisibleIndex` |

**Hücre bileşenlerinin ortak kuralları:**

- **`children` verilirse varsayılan içeriğin yerine geçer.**
  - `HeaderCell`'de etiketin yerine geçer; sıralama oku ve genişletme tutamağı kalır.
  - `DataCell`'de `<Value>`'nun yerine geçer.
  - `FooterCell`'de hesaplanan metnin yerine geçer.
- **`class`, `style` ve diğer HTML attribute'ları** hücreye aktarılır. `class`, `rowClass` ile birleşir.
- **Hücre kendi konumunu ve davranışını yönetir:** grid konumu, freeze, `data-row`/`data-col`, aktif ve seçili hâli. Yalnızca içeriği değiştirin, hücreyi başka bir elemanla sarmayın.

### Tam örnek

```svelte
<dt.DataTable {list} {columns} {footers} {...cellEdit}>
	<!-- Başlık: bir kolona birim ekle, diğerleri varsayılan -->
	{#snippet headerRow(hr)}
		<dt.HeaderRow {hr}>
			{#snippet headerCell(hc)}
				{#if hc.col.data.field === 'number_optional'}
					{const label = $derived(hc.label ?? 'number_optional')}
					<dt.HeaderCell {hr} {hc} title="Tutarlar TL">
						{t(label, undefined, label)} <small>(TL)</small>
					</dt.HeaderCell>
				{:else}
					<dt.HeaderCell {hr} {hc} />
				{/if}
			{/snippet}
		</dt.HeaderRow>
	{/snippet}

	<!-- Veri: işlem butonları, rozet, hücre bazında düzenlenebilirlik ve koşullu class -->
	{#snippet dataRow(dr)}
		<dt.DataRow {dr}>
			{#snippet dataCell(dc)}
				{#if dc.col.data.type === 'actions'}
					<dt.DataCell {dr} {dc}>
						<div class="flex h-full w-full items-center justify-center gap-1">
							<dt.ActionButton label={t('update')} icon="update" onclick={() => open(dr.row.id)} />
						</div>
					</dt.DataCell>
				{:else if dc.col.data.field === 'select_optional_single'}
					<dt.DataCell {dr} {dc}>
						<span class="badge">{dc.value ?? '—'}</span>
					</dt.DataCell>
				{:else if dc.col.data.field === 'text_optional'}
					<!-- kolonda editable: true; işaretli satırlarda bu hücre düzenlenemez -->
					<dt.DataCell {dr} {dc} editable={!dr.row.bool_optional} />
				{:else if dc.col.data.field === 'number_optional'}
					<!-- özel içerik + biçim korunsun diye Value; negatif sayı kırmızı -->
					<dt.DataCell {dr} {dc} class={Number(dc.value) < 0 ? 'text-danger-text' : undefined}>
						<dt.Value value={dc.value} type="number" />
					</dt.DataCell>
				{:else}
					<dt.DataCell {dr} {dc} />
				{/if}
			{/snippet}
		</dt.DataRow>
	{/snippet}

	<!-- Footer: bir hücrede hesabı kendiniz gösterin, diğerleri varsayılan (kısayollar çalışır) -->
	{#snippet footerRow(fr)}
		<dt.FooterRow {fr}>
			{#snippet footerCell(fc)}
				{#if fc.col.data.field === 'number_optional' && fr.footerIndex === 0}
					{const sum = $derived(dt.aggregate('sum', list.query?.current?.items ?? [], 'number_optional'))}
					<dt.FooterCell {fr} {fc}>
						<strong>{sum === undefined ? '' : dt.formatAggregate(sum, 2, getSelectedLang())} ₺</strong>
					</dt.FooterCell>
				{:else}
					<dt.FooterCell {fr} {fc} />
				{/if}
			{/snippet}
		</dt.FooterRow>
	{/snippet}
</dt.DataTable>
```

> [!IMPORTANT]
> **`dataRow` verince `actions` snippet'i kendiliğinden çizilmez.** İşlem kolonunu varsayılan veri satırı çizer. Kendi satırınızda `type === 'actions'` kolonunu yukarıdaki gibi siz doldurun. Seçim kolonu (`type: 'select'`) ise `DataCell`'in kendisinde çizilir; `children` vermezseniz onay kutusu gelir.

### Hücre bazında düzenlenebilirlik (`editable`)

`<dt.DataCell editable={…}>` kolondaki `editable`'ı **yalnızca o hücre için** geçersiz kılar:

| Kolon                   | `DataCell editable` | Sonuç                                    |
| ----------------------- | ------------------- | ---------------------------------------- |
| `editable: true`        | verilmedi           | Düzenlenir                               |
| `editable: true`        | `false`             | **Düzenlenmez** (o hücre için kapatılır) |
| `editable: false` / yok | `true`              | **Düzenlenir** (o hücre için açılır)     |
| `editable: (row) => …`  | verilmedi           | Fonksiyonun sonucu                       |
| herhangi                | `true` / `false`    | `DataCell`'deki değer kazanır            |

Kurallar ve ayrıntılar:

- **Ön koşullar:** DataTable'a `onCellEdit` verilmiş olmalı ve kolon tipinin bir düzenleyicisi olmalı (text, number, bool, date, datetime ya da `options`). Liste, JSON, `actions` ve `select` kolonları `editable={true}` ile de düzenlenmez.
- **Hangi yolları etkiler:** Düzenlemenin her yolu bu kararı izler: F2, Enter, yazmaya başlamak, çift tıklama ve Ctrl+V. Yapıştırmada düzenlenemeyen hücreler sessizce atlanır.
- **Nasıl çalışır:** Değer, hücre DOM'dayken bir attachment ile tabloya bildirilir ve kaydın `id`'si ile alan adına göre tutulur. Hücre başka bir kaydı göstermeye başlayınca ya da DOM'dan kalkınca eski kayıt silinir. Aktif hücre her zaman DOM'da tutulduğu için klavyeyle düzenlemede sorun olmaz.
- **Basit durumda gerek yok:** Karar yalnızca satıra bağlıysa kolonda `editable: (row) => !row.locked` yeterlidir; kendi snippet'inizi yazmanız gerekmez. `DataCell editable`, render'ı zaten kendiniz yaptığınızda ya da karar satırın dışındaki bir şeye bağlı olduğunda kullanışlıdır (izinler, sayfa durumu…).
- **`children` ile birlikte:** Düzenleme sırasında düzenleyici görünür. Düzenleme bitince yeniden `children` görünür; `children`, düzenleyiciyi etkilemez.

### İpuçları

- **`DataCell` yalnızca `dr`, `dc`, `class`, `editable` ve `children` alır.** Ek HTML attribute'u (`title`, `onclick`, `data-*` …) verilemez: spread, kaydırmada her hücrenin tüm attribute'larını yeniden kurdurduğu için kaldırıldı. Böyle bir şey gerekiyorsa `children` içindeki kendi elemanınıza verin.
- **Biçimi korumak için `<dt.Value>` kullanın.** `<dt.Value value={dc.value} type="number" />` tarih, sayı ve bool biçimini tablonun geri kalanıyla aynı tutar.
- **Çeviri yedeği:** Başlıkta `t(label)` yerine `t(label, undefined, label)` kullanın. Çeviri yoksa "… not found" mesajı yerine etiket görünür.
- **Footer'da kısayolu koruyun:** Özel `FooterCell` yazmadığınız hücrelerde kısayollar (`sum(2)` …) çalışmaya devam eder. Kendi hesabınız için `dt.aggregate` ve `dt.formatAggregate` aynı kuralları uygular.
- **Durumu satırda tutmayın:** Satırlar kaydırmada yeniden kullanılır: aynı bileşen kaydırınca başka bir kaydı gösterir. Satır içinde tutulan `$state` kayıtla değil yuvayla kalır, yani yanlış kayda taşınır. Durumu sayfada `row.id` ile tutun; satırda yalnızca `dr`'den türetin (`$derived`).
- **Kendi satır elemanınızda `data-row-id`:** `<dt.DataRow>` kullanmıyorsanız satır kapsayıcısına `data-row-id={dr.row.id}` verin. Odak koruması bununla, odaklı butonun satırı başka kayda geçince odağı grid'e geri verir.
- **Koşullu görünüm için önce prop'lara bakın:** `rowClass(row)` ya da kolondaki `align`/`type` çoğu zaman yeterlidir; snippet'e yalnızca içerik değişecekse geçin.

### Diğer snippet'ler

- `toolbar`: Tablonun üstü.
- `statusbar`: Alt barın altı. Örnek: "Görünen satırlar: 1–12 / 30".
- `actions(row)`: `type: 'actions'` kolonunun içeriği (varsayılan veri satırında). `dt.ActionButton` tooltip'li ve `tabindex=-1`'dir.
- `contextMenu(row)`: Sağ tık menüsünün öğeleri (`dt.MenuItem`). Bkz. [Sağ tık menüsü](#tarifler-ve-ipuçları).

---

## Dışarıdan erişim (`bind:this`)

```svelte
<script lang="ts">
	let table = $state<ReturnType<typeof dt.DataTable<Item>>>();
</script>

<dt.DataTable bind:this={table} … />
<button onclick={() => table?.helpers.copy()}>Kopyala</button>
```

| `table.helpers`                                    |                                                                                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `copy()`                                           | Seçimi panoya kopyalar (sağ tık menüsü gibi yerlerden)                                                                        |
| `focus()`                                          | Odağı tabloya, yani aktif hücreye verir; aktif hücre yoksa görünen ilk satırın ilk hücresi aktif olur                         |
| `exportXlsx()`                                     | Yüklü satırları ve görünür kolonları `.xlsx` olarak indirir (alt bardaki düğmeyle aynı; `exportable={false}` iken de çalışır) |
| `setFreeze('freezeLeft' \| 'freezeRight', n)`      | Sabit kolon sayısı                                                                                                            |
| `setColumnProp(index, 'width' \| 'hidden', value)` | Kolonun kullanıcı ayarı                                                                                                       |
| `setDensity(d)`, `setBorders(b)`                   | Görünüm                                                                                                                       |
| `resetLayout()`                                    | Kullanıcı ayarlarını siler                                                                                                    |
| `getSelected()`                                    | Seçili satır id'leri (sayfalar arası)                                                                                         |
| `setSelected(ids)`                                 | Seçimi değiştirir (`single`: en fazla bir satır)                                                                              |
| `deselect(ids)`                                    | Verilen satırları seçimden çıkarır                                                                                            |
| `clearSelection()`                                 | Seçimi temizler                                                                                                               |

`table.states.loading` ve `table.states.headerRowHeight` okunabilir.

---

## Tema (CSS değişkenleri)

Tüm renkler değişkenlerden gelir; açık ve koyu temaya kendiliğinden uyar. Sayfa düzeyinde ezmek için:

```svelte
<dt.DataTable --dt-header-bg="var(--accent-soft)" --dt-accent="var(--success)" … />
```

| Değişken                                                  | Varsayılan                                                            |
| --------------------------------------------------------- | --------------------------------------------------------------------- |
| `--dt-bg`, `--dt-text`, `--dt-muted`                      | `--bg-card` / `--fg` / `--fg-subtle`                                  |
| `--dt-header-bg`, `--dt-header-text`, `--dt-header-hover` | `--bg-muted` / `--fg-muted` / başlık zemininin `--fg` ile %8 karışımı |
| `--dt-bar-bg`                                             | tablo zemininin `--fg` ile %2 karışımı                                |
| `--dt-row-hover`                                          | `--fg`'in %5 karışımı (nötr: aktif satırın vurgu tonuyla karışmaz)    |
| `--dt-row-active`, `--dt-row-selected`, `--dt-range`      | `--accent`'in %11 / %15 / %26 karışımı                                |
| `--dt-border`, `--dt-border-strong`, `--dt-freeze-border` | `--line` / `--line-strong` / `--fg`'nin %30 karışımı                  |
| `--dt-accent`                                             | `--accent` (aktif hücre, odak, sıralama oku)                          |
| `--dt-shadow`                                             | siyahın %18'i (freeze gölgesi, kartlar)                               |

---

## Kritik bilgiler

> [!IMPORTANT]
> **Svelte async modu açık** (`vite.config.ts` → `experimental.async: true`). Remote sorgulardan gelen DOM güncellemeleri `tick()`'ten sonra uygulanabilir; attachment temizliği de DOM düğümü kaldırıldıktan sonra çalışır. "Bir eleman DOM'dan kalkınca bir şey yap" gerekiyorsa `MutationObserver` kullanın. Silinen satırla kaybolan odak bu yüzden `MutationObserver` ile grid'e geri verilir. Satırlar yeniden kullanıldığı için gözlemci ayrıca `data-row-id` değişimini de izler: silinen kaydın yuvasına sonraki kayıt geçtiğinde odak, başka kaydın Sil butonunda kalmaz.

> [!IMPORTANT]
> **SvelteKit 3:** `dev`, `browser` gibi bayraklar `$app/environment`'tan değil **`$app/env`**'den gelir.

> [!WARNING]
> **Sanal kaydırma ve satır yüksekliği:** Satırlar sabit yükseklikte çizilir (`dataRowHeight`); hücre içeriği taşarsa kesilir. Değişken yükseklikli satır ya da hücrede çok satırlı metin desteklenmez. Uzun metin `…` ile kısalır, tam hâli `title`'dadır.

> [!WARNING]
> **Footer hesapları ve aralık özeti yalnızca yüklü sayfayı kapsar.** Tüm kayıtlar için sunucuda hesaplayın.

- **Tablo verisi `$state.raw`:** sorgunun sonucu salt okunur ve bütün olarak değiştirilir; satırlar proxy'lenmez. Değişmeyen satır tazelemede aynı nesne kalır ve yeniden kurulmaz. (Derin `$state` her atamada satırları yeni proxy'lerle sarıyordu: `===` hep yanlış çıkıyor, Svelte `state_proxy_equality_mismatch` uyarısı veriyordu.) Satır nesnelerini yerinde değiştirmeyin; yeni sorgu sonucu ya da `list.updatesWith` kullanın.
- **Seçim `id` ile tutulur:** Satırların benzersiz bir `id`'si olmalıdır (`Row = { id: string | number }`).
- **`persist` anahtarı uygulamada tekil olmalıdır.** Aynı anahtarı kullanan iki tablo birbirinin ayarlarını ezer.
- **`freezeLeft` / `freezeRight` görünür kolonlara göre sayar.** Örneğin seçim kolonu `selection` kapalıyken görünmez; o zaman sayı bir kayar.
- **İstek sürerken sayfalama ve sıralama kilitlidir.** Hem arayüz devre dışıdır hem `ListState` çağrıyı yok sayar.
- **Az kayıtta sayfalama denetimleri gizlenir.** Sayfa düğmeleri yalnızca birden çok sayfa varken, sayfa başına seçicisi yalnızca kayıt sayısı en küçük seçenekten (30) fazlayken görünür (aksi halde her seçenek aynı sonucu verir). Aralık yazısı (`1–12 / 12 kayıt`) her zaman kalır.
- **Toplu işlem sınırı:** Yapıştırma ve toplu silme şemaları bir istekte en fazla 1000 öğe kabul eder.
- **Kırıcı değişiklik (alpha.171):** `RangeInfo` artık `ranges: CellRange[]` içerir; `KeyContext.range` adı `ranges` oldu.
- **Kırıcı değişiklik (alpha.208):** `bind:range` kaldırıldı; aralık özeti `onRangeChange(info)` ile okunur.
- **Kırıcı değişiklik (alpha.209):** `bind:selected` ve `list.selected` kaldırıldı. `selected` yalnızca başlangıç seçimi; değişiklik `table.helpers` (`getSelected`, `setSelected`, `deselect`, `clearSelection`), izleme `onSelectionChange`. `createRowDelete` tabloyu alır: `{ list, table: () => table, … }`.

---

## Tarifler ve ipuçları

**Delete ile seçili satırları silmek** (`onKeyDown`): hazırı `rowDelete.onKeyDown` (bkz. [Satır silme](#satır-silme-createrowdelete)). Başka bir tuşla birlikte:

```ts
const onTableKeyDown = (e: KeyboardEvent, ctx: dt.KeyContext<Item>) => {
	if (e.key === 'F5') {
		e.preventDefault();
		list.refresh();
		return;
	}
	rowDelete.onKeyDown(e, ctx);
};
```

**Sağ tık menüsü** (`contextMenu` snippet'i + `dt.MenuItem`)

```svelte
<dt.DataTable …>
	{#snippet contextMenu(row)}
		<dt.MenuItem label={t('update')} onclick={() => drawer.show('update', row.id)} />
		<dt.MenuItem label={t('dt_copy')} onclick={() => table?.helpers.copy()} />
		<dt.MenuItem label={t('delete')} danger onclick={() => rowDelete.remove(rowDelete.targetsOf(row.id))} />
	{/snippet}
</dt.DataTable>
```

Menüyü tablo açar ve yönetir: imlecin olduğu yerde açılır (ekrana sığmazsa içeri kayar), ilk öğe odak alır, ↑ ↓ Home End gezinir. Esc, dışarı tıklama ya da tablo kaydırılınca kapanır ve odak tabloya döner. Klavyede ContextMenu tuşu ya da Shift+F10 menüyü aktif hücrenin üzerinde açar. `MenuItem` tıklanınca sırasıyla odağı tabloya verir, işlemi çalıştırır, menüyü kapatır (işlem bir onay penceresi açarsa odak kapanınca tabloya döner). Props: `label`, `onclick`, `danger`, `disabled`. Renkler tablonun `--dt-*` değişkenlerinden gelir.

**Boş arama sonucunda bilgi vermek** (`onLoad`)

```ts
const onTableLoad = ({ reason, totalItems }: dt.LoadEvent<Item>) => {
	if (reason === 'query' && totalItems === 0) toaster.add({ type: 'info', title: t('dt_no_data') });
};
```

**Görünen satırları göstermek** (`onVisibleRowsChange` + `statusbar`)

```svelte
<script lang="ts">
	let visibleRows = $state<dt.VisibleRows>();
</script>

<dt.DataTable onVisibleRowsChange={(rows) => (visibleRows = rows)} …>
	{#snippet statusbar()}
		{#if visibleRows && visibleRows.total > 0}
			<p>Görünen satırlar: {visibleRows.first + 1}–{visibleRows.last + 1} / {visibleRows.total}</p>
		{/if}
	{/snippet}
</dt.DataTable>
```

> [!NOTE]
> Tablo her seferinde **tek bir sayfayı** gösterir; `list.paginate` sonraki sayfayı eklemez, yerine koyar. Sonsuz kaydırma (sona yaklaşınca sonraki sayfayı **eklemek**) için sayfaların birikmesi gerekir ve bu bugün desteklenmiyor. `onVisibleRowsChange` bunun için gereken sinyali verir: `last`, `total`'e yaklaştığında.

**Koşullu satır görünümü** (`rowClass`)

```ts
rowClass={(row) => (isOverdue(row) ? 'text-danger-text' : undefined)}
```

> [!TIP]
> `rowClass` hücreye class ekler. Arka plan rengi vermek isterseniz hover, seçili satır ve aralık renklerinin `!important` olduğunu unutmayın; metin rengi ya da yazı kalınlığı daha güvenlidir.

**Diğer ipuçları:**

- **Kolon bazında hizalama:** `align`, `alignHeader`, `alignFooter`. Sayısal ve tarih kolonları zaten sağa dayalıdır, başlık da onlarla aynı kenarda biter.
- **Çok kolonlu tablolarda:** Sol tarafta kimlik ya da ad kolonunu sabitleyin (`freezeLeft`), kullanıcıya "Kolonlar" menüsünü bırakın.
- **Bir alanı yalnızca bazı satırlarda düzenlenebilir yapmak:** `editable: (row) => …` yeterlidir; kendi `dataRow` snippet'inizi yazmanıza gerek yok.

---

## Test

```bash
npm run test:e2e
```

- Açık dev sunucusunu (`.env.development` PORT, varsayılan 5173) kullanır, kapalıysa açar. **PocketBase ayakta olmalıdır** (`npm run pb`).
- `auth.setup.ts` bir kez "Giriş"e tıklar (demo bilgileri formda hazırdır) ve oturumu `tests/e2e/.auth`'a kaydeder; bu klasör gitignore'dadır.
- **Gerçek veri silinmez:** Silme, düzenleme, yapıştırma ve footer testleri kendi `seed-e2e-…` kayıtlarını "Oluştur" formuyla ekler ve sonunda siler. Yarıda kalırsa bu kayıtlar `text_optional` alanında `seed-e2e-` ile aranıp silinebilir.
- `networkidle` kullanmayın: bildirim SSE bağlantısı hep açıktır.
- **Test verisi:** tablo testleri büyük bir listeye dayanır (sayfalama, kaydırma, Ctrl+End). `auth.setup.ts` `demo_crud`'da 1000'den az kayıt varsa 10.000 rastgele kayıt ekler (Batch API; uygulamadaki "10.000 kayıt ekle" ile aynı üreteç: `src/lib/app/demo-data.ts`). Temiz kurulumda ilk koşu birkaç saniye uzar.
- `datatable-demos.spec.ts`: her demo sayfası açılır, tablo çizilir, belge bağlantısı doğru bölüme gider; olay günlüğü; varsayılan px genişlik; "10.000 kayıt ekle" düğmesi yalnızca developer'a görünür.
- DataTable testleri:
  - `datatable.spec.ts` (30): gezinme, seçim, aralık, çoklu seçim, kopyala/yapıştır, düzenleme ve doğrulama, odak koruma, olaylar, footer, çoklu sıralama, sağ tık menüsü (fare ve klavye), satır geri dönüşümü (kaydırmada düğüm oluşmaz, içerik doğru), dar kolon / dar ekran görünümü.
  - `filter.spec.ts` (1): metin, sayı aralığı ve evet/hayır filtreleri birlikte; Temizle.
  - `table-def.spec.ts` (2): tanımdan gelen kolon sıralanır, sayfanın eklediği kolon sıralanmaz; `override` ile gizlenen kolon menüden açılır.
  - `datatable-export.spec.ts` (8): düğmenin yeri ve `exportable={false}`, indirilen dosyanın ZIP'i açılıp hücreleri denetlenir: yüklü satırların hepsi ve sırası, gizli/işlem/seçim kolonları, hücre tipleri (tarayıcı saat dilimi farklıyken tarih ve tarih-saat), özel metinler, seçenek etiketi (hücre ve dosya), boş listede devre dışı, sayfalı listede ipucu.
- Sıralama testleri varsayılan sıralamadan (`defaultSort`) bağımsızdır: kolon düz tıklamayla tek başına istenen yöne getirilir (`sortOnly`).
- `npm run check`, `utils/table.typetest.ts`'teki derleme zamanı güvencelerini de denetler (alan `Item`'da yok, `override` izin veremez, `defaultSort` geçersiz …).

---

## Demolar

Uygulamada **Veri Tablosu → Demolar** altında her özellik ayrı bir sayfada gösterilir ([`data-table/demos/`](<../../src/routes/(app)/app/data-table/demos/>)). Hepsi Basit CRUD'un remote fonksiyonlarını kullanır (`demo_crud`); başlıktaki "Belge" bağlantısı bu belgede ilgili bölüme gider. Ortak çerçeve `DemoPage.svelte` (başlık ve açıklama, belge bağlantısı, demo verisi düğmesi, isteğe bağlı araç çubuğu ve bilgi alanı).

| Sayfa                 | Gösterdiği                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------- |
| Temel Kullanım        | Liste + elle yazılmış kolonlar: `<dt.DataTable {list} {columns} />`                          |
| Kolonlar              | Tipler, sabit px genişlik, hizalama, gizli ve genişletilemeyen kolon                         |
| Esnek Genişlik        | `minmax(Npx,Xfr)` deseni                                                                     |
| Sıralama ve Sayfalama | Başlık tıklaması, Ctrl ile çoklu sıralama, alt bar sayfalama; `list.sort`                    |
| Filtreler             | `FilterBar` + `TABLE.filters`                                                                |
| Seçim                 | Satır seçimi (`onSelectionChange`) ve hücre aralığı özeti (`onRangeChange`)                  |
| Klavye ve Kopyalama   | Gezinme, Ctrl+C, `onActiveCellChange`, `onCopy` (salt okunur)                                |
| Hücre Düzenleme       | `createCellEdit`, doğrulama, satıra göre düzenlenebilirlik (`override.editable`), yapıştırma |
| Satır Eylemleri       | İşlem kolonu, sağ tık menüsü, `createRowDelete`, `onRowActivate`                             |
| Footer                | `sum` / `avg` / `min` / `max` / `count` ve fonksiyon                                         |
| Görünüm               | `freezeLeft/Right`, `borders`, `density`, `rowClass`, `--dt-*` değişkenleri                  |
| Snippet'ler           | `headerRow` / `dataRow` / `footerRow`, `statusbar` + `onVisibleRowsChange`                   |
| Olaylar               | Tüm olaylar canlı günlükte                                                                   |
| Dışarıdan Erişim      | `bind:this` → `helpers`, `states`                                                            |

- **`persist` her tabloda:** uygulamadaki her DataTable'ın tekil bir `persist` anahtarı vardır (`data-table-crud-simple`, `dt-demo-*`, `acl-*`).
- **Demo verisi:** başlıktaki "10.000 kayıt ekle" `demo_crud`'a rastgele kayıt ekler (`src/lib/remotes/demo.remote.ts`, `seedDemoRecords`; Batch API ile 50'lik parçalar). Kaynak `demo.seed` (özellik) kimseye verilmez: yalnızca developer ve system rolleri (her şeye izinli) görür ve çalıştırabilir; sunucu `requirePermission('demo.seed')` ile denetler.

---

## Sınırlar ve bilinçli tercihler

| Konu                                                     | Durum | Neden / alternatif                                                                                                                 |
| -------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kolon sırasını sürükleyerek değiştirme                   | Yok   | İhtiyaç doğunca `#ui`'ye sıra bilgisi eklenebilir.                                                                                 |
| Ayarları PocketBase'de kullanıcı bazında saklamak        | Yok   | Şimdilik `persist` (`localStorage`). Eklenirse `bind:` değil: başlangıç prop'u + `onLayoutChange`.                                 |
| Liste / JSON kolonlarını hücrede düzenleme               | Yok   | Drawer formu.                                                                                                                      |
| Delete ile hücre temizleme                               | Yok   | Backspace ile boş başlat, Enter. Delete `onKeyDown` ile sayfaya bırakıldı.                                                         |
| Kopyalama sonrası görsel işaret (Excel'deki kesik çizgi) | Yok   | Tablonun kendi "Kopyalandı" bildirimi.                                                                                             |
| Sayfalı listede bütün kayıtları dışa aktarma             | Yok   | Yalnızca tarayıcıdaki sayfa aktarılır (istek atılmaz); sayfa başına kayıt sayısı büyütülebilir. Gerekirse sunucuda üretilen dosya. |
| Seçili hücreye Ctrl+tıklamayla seçimden çıkarma          | Yok   | Bilinçli: Excel'in eski davranışı; çıkarmak aralığı bölmeyi gerektirir.                                                            |
| Değişken satır yüksekliği / açılır satır                 | Yok   | Sanal kaydırma sabit satır yüksekliği varsayar.                                                                                    |
| Filtrelerde VEYA, ilişki ve liste (çoklu seçim) alanları | Yok   | Filtreler VE ile birleşir; türler: text, number, date, datetime, bool, select.                                                     |
| `defaultSort`'ta boşluk (`'-a, b'`)                      | Yok   | Derleme zamanı denetimi boşluksuz biçimi bekler: `'-a,b'`.                                                                         |
