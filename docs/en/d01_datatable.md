# DataTable

> **Document date:** 2026-11-26 · **Version:** `v0.2.0-alpha.213` · **Commit:** `e15b67d`
>
> This document describes DataTable as of this date. To see subsequent changes:
>
> ```bash
> git log --oneline e15b67d..HEAD -- src/lib/components/ui/datatable
> git diff e15b67d..HEAD -- src/lib/components/ui/datatable
> ```
>
> Detailed history: [`CHANGELOG.md`](../../CHANGELOG.md) · General page architecture: [`d00_core.md`](./d00_core.md)

A virtual-scrolling (row-recycling) data table for displaying, editing, and selecting PocketBase lists via SvelteKit remote functions. Includes Excel-like keyboard and mouse behavior (cell navigation, range selection, copy/paste, inline cell editing), single or multiple row selection, context menu, column settings, multi-column sorting, filters, and footer aggregations. Columns and server-accepted permissions (sorting, filtering, editing) can be derived from a single table definition (`defineTable`).

- Component: [`src/lib/components/ui/datatable/`](../../src/lib/components/ui/datatable/)
- Example pages: [`data-table/crud/simple/`](<../../src/routes/(app)/app/data-table/crud/simple/>) (Simple CRUD, full-featured) and [`data-table/demos/`](<../../src/routes/(app)/app/data-table/demos/>) (each feature on its own page; see [Demos](#demos))
- End-to-end tests: [`datatable.spec.ts`](../../tests/e2e/datatable.spec.ts), [`filter.spec.ts`](../../tests/e2e/filter.spec.ts), [`table-def.spec.ts`](../../tests/e2e/table-def.spec.ts), [`datetime.spec.ts`](../../tests/e2e/datetime.spec.ts) (`npm run test:e2e`) · Type test: [`utils/table.typetest.ts`](../../src/lib/components/ui/datatable/utils/table.typetest.ts) (`npm run check`)

---

## Table of Contents

- [Quick start](#quick-start)
- [Architecture](#architecture)
- [ListState (`createList`)](#liststate-createlist)
- [Table definition (`defineTable`)](#table-definition-definetable)
- [Filters (`defineFilters`, `FilterBar`)](#filters-definefilters-filterbar)
- [Columns](#columns)
- [Props](#props)
- [Events](#events)
- [Keyboard and mouse](#keyboard-and-mouse)
- [Row selection](#row-selection)
- [Cell range and multi-selection](#cell-range-and-multi-selection)
- [Copy and paste](#copy-and-paste)
- [Export to Excel (XLSX)](#export-to-excel-xlsx)
- [Cell editing](#cell-editing)
- [Row deletion (`createRowDelete`)](#row-deletion-createrowdelete)
- [Sorting](#sorting)
- [Footer](#footer)
- [Appearance and user settings](#appearance-and-user-settings)
- [Full render control (snippets)](#full-render-control-snippets)
- [External access (`bind:this`)](#external-access-bindthis)
- [Theming (CSS variables)](#theming-css-variables)
- [Critical notes](#critical-notes)
- [Recipes and tips](#recipes-and-tips)
- [Testing](#testing)
- [Demos](#demos)
- [Limits and deliberate choices](#limits-and-deliberate-choices)

---

## Quick start

Minimal usage: a list query and columns.

```svelte
<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { listParamsSchema } from './page.shared';
	import { getList } from './page.remote';

	const list = dt.createList(getList, listParamsSchema); // filter + pagination + sort + query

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

With just this, the following work out of the box: pagination, sorting (multi-sort with Ctrl), virtual scrolling, cell navigation, range selection, Ctrl+C, column resizing/hiding/freezing, borders, and density settings.

> [!TIP]
> Instead of hand-writing columns, use a table definition (`defineTable`) in `page.shared.ts`: sort, filter, and edit permissions come from the same place as the server, and the list schema is derived from the definition (`createList(getList, TABLE.listParamsSchema)`, `TABLE.columnsFor<Item>()`). See [Table definition](#table-definition-definetable).

Full-featured usage (from Simple CRUD, abbreviated; `columns = TABLE.columnsFor<Item>({ prepend: [select, actions columns] })`, filters in the header via `<dt.FilterBar {list} filters={TABLE.filters} />`):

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

## Architecture

Components are responsible for presentation. State and behavior live in `TableContext` inside `state/context.svelte.ts` and the small classes it composes. Core components sit at the root; supporting files live in subfolders:

```
datatable/
  index.ts  DataTable.svelte  types.d.ts  Value.svelte
  HeaderRow / HeaderCell / DataRow / DataCell / FooterRow / FooterCell .svelte
  state/   state classes (.svelte.ts)
  utils/   pure helpers (also usable on the server)
  parts/   internal parts (bottom bar, editor, action button)
```

| File                                                | Responsibility                                                                                                                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable.svelte`                                  | Root component: sets up context, renders the grid, bottom bar, and skeleton; owns row selection (initial `selected`, mutations via `table.helpers`).                                                          |
| `HeaderCell` / `DataCell` / `FooterCell` (+ `…Row`) | Cell components; usable inside your own row snippets.                                                                                                                                                         |
| `Value.svelte`                                      | Formats values by column type (locale-aware date/number, bool ✓, comma-joined list…).                                                                                                                         |
| `state/context.svelte.ts`                           | `TableContext`: props, data reconciliation, virtual scrolling, column layout, freeze, event listeners, copy, summary.                                                                                         |
| `state/navigation.svelte.ts`                        | `GridCursor`: active cell, range(s), keyboard navigation, scroll-into-view.                                                                                                                                   |
| `state/selection.svelte.ts`                         | `RowSelection`: row selection (by `id`).                                                                                                                                                                      |
| `state/editing.svelte.ts`                           | `CellEditor`: cell editing, validation, paste, "saving" state.                                                                                                                                                |
| `state/list-state.svelte.ts`                        | `ListState` / `createList`: filter, pagination, sorting, and query.                                                                                                                                           |
| `utils/sort.ts`                                     | Sort string utilities: `parseSort`, `formatSort`, `nextSort`, `isValidSort` (pure; also used on the server).                                                                                                  |
| `utils/footer.ts`                                   | Footer shortcuts: `parseAggregate`, `aggregate`, `formatAggregate`.                                                                                                                                           |
| `utils/format.ts`                                   | Intl formatter cache: `numberFormat`, `dateFormat` (instantiated once per options + locale).                                                                                                                  |
| `utils/filter.ts`                                   | `defineFilters`: validation schema, safe PocketBase filter, and FilterBar fields from a filter definition.                                                                                                    |
| `utils/table.ts`                                    | `defineTable`: columns and permissions in one definition; list/edit schemas, filters, `canEdit`, `columnsFor<Item>()`.                                                                                        |
| `utils/value.ts`                                    | Cell type rule: `inferType`, `kindOf`, `isEmpty` (shared by the table cell and Excel export).                                                                                                                 |
| `utils/export.ts`                                   | Rows → XLSX cells (`toSheet`, `toCell`), file name (`exportFileName`). Writer: `src/lib/utils/xlsx-write.ts`.                                                                                                 |
| `parts/CellInput.svelte`                            | Cell editor (text, number, date, select).                                                                                                                                                                     |
| `parts/`                                            | Bottom bar parts (pagination, per-page, columns, Excel export, settings), action button, context menu (`ContextMenu`, `MenuItem`), filter bar (`FilterBar`), tree indentation and guide lines (`TreeIndent`). |

Design principles:

- **Single listener:** Click, double-click, key, paste, and contextmenu events are all handled by a single delegated listener on the grid. Because cells continuously render different records during scrolling, no per-cell listeners are attached. Cell coordinates are read from `data-row` / `data-col` attributes.
- **Row recycling:** Under virtual scrolling, rows are keyed by their slot in the viewport window rather than by record `id` (`virtualData`, `key = index % windowSize`). The window size does not depend on the scroll position: it is derived from the table height and the row height, and at the ends of the list the window slides but never shrinks. So row components and DOM nodes are never recreated during scrolling — only the record they display (`dr`) changes. When the table height or density changes, the slot count changes and the rows are rebuilt once; width changes have no effect (virtualization is vertical only). Measurement: scrolling through 1,000 rows previously created ~35,000 nodes; now it creates zero. When the active row scrolls out of the window, it stays pinned in its slot so the editor and focus remain intact.
- **Column metadata computed once per column:** Freeze, offsets, and alignment are computed once per column in `columnLayout`; cells read ready-made values.
- **Focus stays on the grid:** The grid container has `tabindex=0`. The active cell is exposed via `aria-activedescendant`; cells themselves do not receive focus.
- **Cheap active cell and row updates:** Cells compare `cursor.key` (`"row:col"`) and `cursor.activeRow` against their own coordinates (`data-active`, `data-active-row`). Moving the cursor only updates the DOM of the previous and new cell/row.
- **Callback vs `bind:` separation:** Notifications use callback props (`onX(payload)`), while state that the page can read and mutate stays owned by the table. `bind:` is not used (except `bind:this` for accessing helpers): initial values are passed as props (`selected`), mutations go through `table.helpers`, and observation goes through callbacks (`onSelectionChange`, `onRangeChange`). This prevents dual ownership and avoids copying state to props in effects (Svelte: _When not to use `$effect`_).

---

## ListState (`createList`)

The single control point for a list page: holds filter, pagination, sort, and query. It is the sole data source for DataTable (`list={list}`, required): query, sorting (`setSort`), and pagination (`paginate`) are read from it. The query may return a `ListResult` (paginated) or an array (unpaginated).

```ts
const list = dt.createList(getList, listParamsSchema, { autoLoad: true });
```

| Member                                         | Description                                                                                                                               |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `filter`                                       | Draft filter bound to inputs (`bind:value={list.filter.x}`). Not sent to the query until `search()` is called.                            |
| `params`                                       | Applied parameters sent to the query.                                                                                                     |
| `query`                                        | Remote query. When `autoLoad: false`, remains `undefined` until the first `search()` / `refresh()` call.                                  |
| `sort`, `loading`, `loaded`                    | Read-only state.                                                                                                                          |
| `search()`, `searchOnEnter(e)`, `clear()`      | Applies the filter and resets to page 1; searches on Enter; clears the filter.                                                            |
| `refresh()`                                    | Re-fetches with the same parameters.                                                                                                      |
| `paginate({ page, perPage })`, `setSort(sort)` | Pagination and sorting. **Ignored while a request is in flight** (prevents rapid clicks from firing separate requests).                   |
| `updates`                                      | Queries to refresh on mutations: `submit().updates(...list.updates)`.                                                                     |
| `updatesWith(fn)`                              | **Optimistic update** (SvelteKit `withOverride`): displays the list transformed by `fn` while the request is in flight; reverts on error. |

```ts
// Optimistic: new value appears before the server responds (dt.createCellEdit does this for cell editing)
await updateCells([args]).updates(
	...list.updatesWith((result) => ({
		...result,
		items: result.items.map((item) => (item.id === args.id ? { ...item, [args.field]: args.value } : item))
	}))
);
```

> [!NOTE]
> Every `search` / `paginate` / `setSort` produces a new query instance (parameters include a `timestamp`). `refresh()` and `.updates()` refresh the same instance. The table scrolls to the top when data arrives from a new query, and preserves scroll position on refresh.

---

## Table definition (`defineTable`)

Columns and per-column permissions live in a **single definition** in `page.shared.ts`. Server-accepted sort fields, filters, and cell edits are derived solely from the flags declared here, so client and server cannot drift apart.

```ts
// page.shared.ts (import utils/table.js directly: also runs on the server)
import { defineTable } from '#lib/components/ui/datatable/utils/table.js';

export const TABLE = defineTable({
	defaultSort: 'text_required', // from sortable fields; '-field' descending, multi: '-number_optional,text_required'
	columns: {
		id: { label: 'dt_id', sortable: true },
		text_required: { label: 'dt_text_required', sortable: true, filter: true, edit: v.pipe(v.string(), v.trim(), v.nonEmpty('err_required')) },
		number_optional: { label: 'dt_number_optional', type: 'number', width: '130px', sortable: true, filter: true, edit: true },
		select_optional_single: { options: Object.values(Options), filter: true, edit: true },
		bool_optional: { type: 'bool', filter: true, edit: true, editable: (row) => !row.locked }, // row rule
		updated: { type: 'datetime', sortable: true }
	}
});
```

| Group                | Options                                                                                             | Used by             |
| -------------------- | --------------------------------------------------------------------------------------------------- | ------------------- |
| Presentation         | `label`, `type`, `width`, `align`, `alignHeader`, `alignFooter`, `hidden`, `resizeable`, `options`  | client              |
| Permissions (opt-in) | `sortable`, `filter` (`true`: type inferred from column), `edit` (`true`: typed schema, or valibot) | validated on server |
| Row rule             | `editable: (row) => boolean` (pure)                                                                 | client and server   |

`filter: true` infers the filter type from the column: `options` → select, `number` → range, `date` → date range (calendar day), `datetime` → datetime range (in application timezone, `config.timezone`; end minute inclusive), `bool` → yes/no, others → contains. `edit: true` uses a schema matching the editor's value type (text: trimmed string, number: `number | null`, bool, date: `'YYYY-MM-DD' | null`, `options`: one of the list or `null`).

**`defaultSort`** uses PocketBase format: `'-'` for descending, comma-separated for multi-sort, first field has highest priority (`'-updated'`, `'-number_optional,text_required'`, `''` = PocketBase default). **Checked at compile time:** any field missing from the definition, not marked `sortable: true`, or duplicated raises an editor error (e.g. `"Geçersiz defaultSort: 'nam' tanımda yok ya da sortable: true değil"`). Spaces between segments are not allowed (`'-a,b'`). The same check runs at runtime (throws on module load).

**Derived members:**

| Member                                          | Where used                      | Description                                                                                                                                                               |
| ----------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TABLE.listParamsSchema`                        | `query(...)`, `createList(...)` | Only `page`, `perPage` (≤ 1000), validated `options.sort` (with default), and `filterData`. `expand` / `fields` never come from the client; hardcode on server if needed. |
| `TABLE.filters`                                 | `toPb`, `FilterBar`             | `defineFilters` output (labels taken from columns).                                                                                                                       |
| `TABLE.cellEditSchema` / `cellsEditSchema`      | `command(...)`, `validateCell`  | Only fields with `edit` can be edited.                                                                                                                                    |
| `TABLE.canEdit(row, field)`, `TABLE.ruleFields` | server                          | For fields with a row rule, the current record is fetched and checked (Simple CRUD: `assertEditable`, 403).                                                               |
| `TABLE.columnsFor<Item>(opts)`                  | page                            | DataTable columns (below).                                                                                                                                                |

### Columns on the page: `columnsFor<Item>()`

The definition does not know the row type (field names are strings); the data source may be a collection, view, or custom query. `Item` is always the type returned by the list, and verification happens on the page:

```ts
type Item = Awaited<ReturnType<typeof getList>>['items'][number];
const columns = TABLE.columnsFor<Item>({
	prepend: [
		{ field: '_select', type: 'select' },
		{ field: '_actions', type: 'actions', label: 'dt_actions' }
	],
	override: { id: { width: '80px' }, bool_optional: { editable: (row) => row.owner === me } },
	append: [{ field: '_total', label: 'Total', type: 'number' }],
	order: ['_select', 'id'] // optional; unlisted columns stay in their existing order at the end
});
```

**Rule: the page can change presentation, never grant permissions.**

- If a field in the definition does not exist on `Item`, it is a **compile error** (typo or field omitted by a view).
- `override` only overrides presentation; `sortable` / `filter` / `edit` cannot be set (type error). `editable` can only be **narrowed**: `false` or an additional rule ANDed with the definition's rule.
- `prepend` / `append` columns live on the client only: not sortable, not filterable, not editable (enforced at the type level).

> [!IMPORTANT]
> Adding `sortable` / `filter` / `edit` to a column **opens a new permission on the server**. Row rules (`editable`) must be pure (they also run on the server); `t()`, snippets, or components cannot be used in the definition — labels are translation keys.

## Filters (`defineFilters`, `FilterBar`)

Filterable fields are defined **once** in `page.shared.ts`. Three things are produced from the same definition: the server validation schema, the safe PocketBase filter, and the filter UI. When using `defineTable`, filters come from the `filter` flag on columns (`TABLE.filters`, labels from columns):

```ts
const filter = TABLE.filters.toPb(locals.pb, params.filterData); // page.remote.ts
```

```svelte
<dt.FilterBar {list} filters={TABLE.filters} />
```

Can also be used standalone without a table definition:

```ts
// page.shared.ts (import utils/filter.js directly: also runs on the server)
import { defineFilters } from '#lib/components/ui/datatable/utils/filter.js';

export const FILTERS = defineFilters({
	text_required: 'text', // contains (~)
	number_optional: 'number', // min / max
	date_optional: 'date', // start / end (day inclusive)
	bool_optional: 'bool', // All / Yes / No
	select_optional_single: { type: 'select', options: Object.values(Options) } // equals
});
export const listParamsSchema = v.object({ …, filterData: FILTERS.schema });
```

```ts
// page.remote.ts
const filter = FILTERS.toPb(locals.pb, params.filterData); // '' if no filter
```

```svelte
<!-- +page.svelte: labels come from columns -->
<dt.FilterBar {list} filters={FILTERS} {columns} />
```

- **UI:** Text filters are inline (quick search, Enter searches). Number, date, boolean, and select filters live in the "Filters" panel; the button shows the active filter count. Search applies; Clear resets all filters (including text) and searches.
- **Values** are always strings, with `''` meaning no filter. `list.filter` keys: the field name for text/bool/select, and `field__min` / `field__max` for number and date.
- **Filters combine with AND.**

> [!IMPORTANT]
> **Security:** Filter fields and operators are restricted to the definition (just like `sortable` for sorting). The server validates values with `FILTERS.schema` (unknown keys are stripped, invalid numbers/dates are rejected). `toPb` takes field names solely from the definition and places values in placeholders (`{:f0}`). The client cannot send raw filter strings; the list schema must never have a free-form `filter` field.

## Columns

```ts
type Column<TData> = {
	field: Field<TData>; // data field or virtual field starting with '_' ('_actions', '_select')
	label?: string; // may be a translation key; shown as-is if not found
	type?: 'text' | 'number' | 'bool' | 'date' | 'datetime' | 'list' | 'json' | 'actions' | 'select';
	hidden?: boolean;
	resizeable?: boolean; // default true
	sortable?: boolean; // default true for hand-written columns; opt-in (default false) in defineTable. actions/select are never sortable
	align?: 'left' | 'center' | 'right';
	alignHeader?: Align;
	alignFooter?: Align;
	width?: Width; // '120px' | 'minmax(50px,1fr)' | 'minmax(1fr,2fr)'
	editable?: boolean | ((row: TData) => boolean);
	options?: readonly (string | { value: string; label: string })[]; // dropdown when editing; with { value, label } the cell, record view and Excel show the label
	exportValue?: (row: TData) => unknown; // value written when exporting to Excel (default: the field value)
};
```

**When `type` is omitted**, it is inferred from the value (`utils/value.ts`; the table cell and Excel export use the same rule): boolean → bool, number → number, array → list, object → json, `YYYY-MM-DD` → date, PocketBase datetime → datetime. Specify `type` for certainty; for example, a string like `'5'` is treated as `text`.

**Default width** (when `width` is omitted, `dt.DEFAULT_COLUMN_WIDTHS`): fixed px (`minmax` prior to alpha.295). Columns do not stretch with screen width; if the table is narrower than its container, empty space appears on the right.

| Type     | Width   |
| -------- | ------- |
| text     | `160px` |
| number   | `120px` |
| bool     | `90px`  |
| date     | `120px` |
| datetime | `170px` |
| list     | `180px` |
| json     | `200px` |
| actions  | `100px` |
| select   | `44px`  |

**Flexible width:** `width: 'minmax(120px,1fr)'` gives a column a minimum of 120 px and distributes remaining space among flexible columns proportionally by `fr`, so the table fills the card on every screen. When a column is manually resized, other flexible columns lock to their current widths in px. Demo: Data Table → Demos → Flexible Width.

**Timezone:** `datetime` is an exact instant (UTC in PocketBase); displayed, edited, and filtered in the application timezone (`config.timezone`), never the browser's timezone. The filter panel uses `inputs/` components (number: `Number nullable`, empty = no filter, 0 ≠ empty). `date` is a calendar day (UTC midnight) and is displayed without conversion. Details: `src/lib/utils/timezone.ts`.

**Default alignment:** number / date / datetime right; bool / actions / select center; others left. Header and footer inherit the column's alignment unless overridden.

**Special columns:**

```ts
{ field: '_select', type: 'select' },                       // row selection checkboxes (visible when selection is enabled)
{ field: '_actions', type: 'actions', label: 'dt_actions' }, // content: actions snippet
```

---

## Props

| Prop                                                    | Type                                                                                            | Default              | Description                                                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `list`                                                  | `ListSource`                                                                                    | **required**         | Result of `createList`: supplies query, sorting, and pagination.                                                                 |
| `columns`                                               | `Column[]`                                                                                      | **required**         |                                                                                                                                  |
| `footers`                                               | `Footer[]`                                                                                      | `[]`                 | Footer rows (see [Footer](#footer)).                                                                                             |
| `selection`                                             | `'none' \| 'single' \| 'multiple'`                                                              | `'none'`             | Row selection mode.                                                                                                              |
| `selected`                                              | `id[]`                                                                                          | `[]`                 | **Initial** selection (read once on mount). Subsequent changes: `table.helpers`, `onSelectionChange`.                            |
| `freezeLeft` / `freezeRight`                            | `number`                                                                                        | `0`                  | Number of frozen columns from left / right (based on visible columns).                                                           |
| `borders`                                               | `'none' \| 'horizontal' \| 'vertical' \| 'both'`                                                | `'horizontal'`       | Cell gridlines.                                                                                                                  |
| `density`                                               | `'compact' \| 'normal' \| 'relaxed'`                                                            | `'compact'`          | Row height 40 / 48 / 56 px (`dt.DENSITY_ROW_HEIGHTS`).                                                                           |
| `persist`                                               | `string`                                                                                        | —                    | Persists user settings in `localStorage` under this key. **Must be unique across the app.**                                      |
| `headerRowHeight` / `dataRowHeight` / `footerRowHeight` | `number`                                                                                        | 44 / by density / 40 | `dataRowHeight` overrides density; if the user picks a density, that takes precedence.                                           |
| `settings`                                              | `boolean`                                                                                       | `true`               | Table settings button in the bottom bar.                                                                                         |
| `exportable`                                            | `boolean \| { fileName?: string; sheetName?: string }`                                          | `true`               | Export to Excel button in the bottom bar; an object sets the file and sheet name (see [Export to Excel](#export-to-excel-xlsx)). |
| `rowClass`                                              | `(row) => string \| undefined`                                                                  | —                    | Adds CSS class(es) to all cells in a row.                                                                                        |
| `validateCell`                                          | `(e) => string \| undefined`                                                                    | —                    | Pre-save validation during cell editing.                                                                                         |
| `tableClass` / `containerClass` / `mainClass`           | `string`                                                                                        | —                    | Extra CSS classes.                                                                                                               |
| Snippets                                                | `toolbar`, `statusbar`, `actions(row)`, `contextMenu(row)`, `headerRow`, `dataRow`, `footerRow` | —                    | See [Full render control](#full-render-control-snippets).                                                                        |

---

## Events

| Event                            | Payload                                                    | When                                                                                                                                                                                       |
| -------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onLoad`                         | `{ items, page, perPage, totalItems, totalPages, reason }` | New data rendered in the table. `reason: 'query'` for a new query (initial load, page, sort, search); `'refresh'` for refreshing the same query (incl. optimistic).                        |
| `onError`                        | `App.Error`                                                | Query failed; fires once per new error. The table also displays an error card.                                                                                                             |
| `onRowClick`                     | `row`                                                      | Single click (excluding buttons/links inside cells). Does not select the row.                                                                                                              |
| `onRowActivate`                  | `row`                                                      | Double-click or Enter (on an editable cell, Enter starts editing instead).                                                                                                                 |
| `onCellClick` / `onCellDblClick` | `{ row, rowIndex, field, colIndex, value, event }`         | Cell clicks.                                                                                                                                                                               |
| `onContextMenu`                  | same                                                       | Right-click. For rendering your own menu (use the `contextMenu` snippet for the built-in menu). When provided, suppresses the browser menu; preserves selection if inside it.              |
| `onActiveCellChange`             | `{ row, rowIndex, field, colIndex } \| undefined`          | Active cell changed.                                                                                                                                                                       |
| `onKeyDown`                      | `(e, { cell, ranges, selected })`                          | Keydown while grid is focused; runs **before built-in behavior**. `e.preventDefault()` suppresses built-in handling. Not called while an editor is open.                                   |
| `onSelectionChange`              | `id[]`                                                     | Row selection changed (by user or via `table.helpers`).                                                                                                                                    |
| `onRangeChange`                  | `RangeInfo \| undefined`                                   | Cell range selection changed.                                                                                                                                                              |
| `onVisibleRowsChange`            | `{ first, last, total }`                                   | Visible rows changed (only when the range actually changes).                                                                                                                               |
| `onCellEdit`                     | `{ row, field, value, oldValue }`                          | Cell edited; the page persists the change.                                                                                                                                                 |
| `onCellsEdit`                    | `(edits[], { invalid })`                                   | Batch save on paste. Falls back to `onCellEdit` per cell if omitted.                                                                                                                       |
| `onCopy`                         | `{ rows, cols, partial }`                                  | Ctrl+C wrote to clipboard. The table already shows its own "Copied" notice; callback is for extra work. `partial`: multi-selection could not merge into one block, only last range copied. |

Types: `dt.CellEvent`, `dt.ActiveCell`, `dt.LoadEvent`, `dt.KeyContext`, `dt.RangeInfo`, `dt.VisibleRows`, `dt.CellEditEvent`.

---

## Keyboard and mouse

Keyboard shortcuts work when the grid has focus. Clicking a cell focuses the grid.

### Navigation

| Key                  | Behavior                                                                      |
| -------------------- | ----------------------------------------------------------------------------- |
| (Tabbing in)         | If there is no active cell, activates the first cell of the first visible row |
| ← → ↑ ↓              | Move one cell; ↑ on the first row moves to the column header (if sortable)    |
| Tab / Shift+Tab      | Leaves the table (single tab stop). While editing: saves and moves sideways   |
| Home / End           | First / last column in the row                                                |
| Ctrl+Home / Ctrl+End | First / last cell (jumps to row 10,000 in a single frame)                     |
| PageUp / PageDown    | Moves by the number of rows visible on screen                                 |
| Enter                | Starts editing on an editable cell; otherwise fires `onRowActivate`           |
| Esc                  | Clears cell selection first, then row selection                               |

### Selection and clipboard

| Key / gesture             | Behavior                                          |
| ------------------------- | ------------------------------------------------- |
| Shift + navigation keys   | Extends the range                                 |
| Shift + click             | Range from active cell to clicked cell            |
| Drag                      | Range; auto-scrolls at the edges of the data area |
| **Ctrl/⌘ + click / drag** | Adds a new area to selection (multi-selection)    |
| Space / Shift+Space       | Toggles row selection / selects row range         |
| Ctrl/⌘+A                  | Selects all rows on the current page (`multiple`) |
| Ctrl/⌘+C / Ctrl/⌘+V       | Copy / paste                                      |

### Editing

| Key                                      | Behavior                  |
| ---------------------------------------- | ------------------------- |
| Start typing / F2 / Enter / double-click | Starts editing            |
| Backspace                                | Starts empty              |
| Enter / Shift+Enter                      | Saves and moves down / up |
| Tab / Shift+Tab                          | Saves and moves sideways  |
| ↑ ↓ (text, number)                       | Saves and moves           |
| Esc                                      | Cancels                   |

Start typing: for text and number, starts empty with the typed character. For date, the field opens with the current value and the key goes into the browser's date input ("21" → day 21, preserving month and year); to achieve this, the editor mounts and focuses synchronously inside the key event (`flushSync`) without preventing the key. Select dropdowns simply open.

Invalid date: for incomplete or non-existent calendar dates (e.g. Feb 31), the browser's date input reports an empty value; the editor distinguishes this via `validity.badInput` and does not save it as empty (delete): it shows "Invalid value" and stays open. On paste, dates must be `YYYY-MM-DD` (or PocketBase's `YYYY-MM-DD hh:mm:ss.sssZ` format from Ctrl+C) and exist on the calendar; otherwise they are counted as invalid. Datetime accepts two paste formats: with timezone (`2026-10-27 19:37:00.000Z` from Ctrl+C, ISO `+03:00`) as an exact instant, or without timezone (`2026-10-27 22:37`) as wall-clock time in the application timezone. List columns (multi-select) are not editable and are skipped on paste.

### Header

| Action                     | Behavior                                               |
| -------------------------- | ------------------------------------------------------ |
| Click / Enter / Space      | Sort by this column only: ascending → descending → off |
| **Ctrl/⌘ + click / Enter** | Multi-sort (preserves other sorted columns)            |
| ← →                        | Move between headers (sortable ones)                   |
| ↓ / Esc                    | Return to data: first row of the same column           |
| Drag edge handle           | Resize width (minimum 50 px)                           |

Headers are not in the Tab order (`tabindex=-1`): the table is a single keyboard stop, and headers are reached with ↑ from the first data row. While the cursor is in the header via keyboard, the active cell outline is hidden (so the header is the sole visible focus); returning to data restores it.

> [!TIP]
> Buttons inside cells have `tabindex=-1`; keyboard navigation runs through the grid. When focus lands on a button inside a cell (e.g. the browser restores focus to it after a drawer closes), Tab, Esc, or arrow keys return focus to the active cell.

---

## Row selection

```svelte
<script lang="ts">
	const columns: dt.Column<Item>[] = [{ field: '_select', type: 'select' } /* … */];
</script>

<!-- selected: initial selection (optional). Mutate: table.helpers; observe: onSelectionChange -->
<dt.DataTable bind:this={table} {list} {columns} selection="multiple" selected={['abc123']} onSelectionChange={(ids) => console.log(ids)} />
<button onclick={() => table?.helpers.clearSelection()}>Clear selection</button>
```

- **The table owns selection.** `selected` is only the initial value; mutating it later has no effect on the table. The page reads and mutates selection via `table.helpers` (`getSelected`, `setSelected`, `deselect`, `clearSelection`) and observes changes via `onSelectionChange(ids)` (whether triggered by the user or a helper).
- Selection is tracked **by row `id`**; the right records stay selected across refreshes, sorts, and page changes. **Preserved across pages.**
- The header checkbox is tri-state and only selects or deselects the **loaded page**.
- Clicking a cell does **not** select the row (`single` and `multiple`); it only activates the cell. Row selection is done via the select column or Space / Shift+Space / Ctrl+A.
- **Active row** (the row of the active cell) is lightly tinted (`--dt-row-active`) for easy visual tracking. Selected row and cell range highlights layer on top of it.
- The select column is hidden when `selection` is off and is omitted from the "Columns" menu.
- The bottom bar shows "N selected · Clear selection".

---

## Cell range and multi-selection

- **Single range:** Selected with Shift (keys or click) or by dragging. A range is the rectangle between the anchor and the active cell.
- **Multi-selection (Excel-style):** Ctrl/⌘ + click or drag adds a new area to the selection. Shift extends the last area. Ctrl+clicking an already selected cell does not remove it; it only activates it.
- **Bottom bar summary:** "48 cells · Sum: 1,871.96 · Avg: 233.99". Overlapping cells are counted once; sum and average consider numeric values only. Truncates with `…` if narrow, with full text in `title`. Never changes the bar height.
- **Reading from the page:** `onRangeChange(info)` → `{ ranges: CellRange[], count, numericCount, sum, average }` or `undefined` when nothing is selected.

```svelte
<script lang="ts">
	let range = $state<dt.RangeInfo>();
</script>

<dt.DataTable {list} {columns} onRangeChange={(info) => (range = info)} />
{#if range?.numericCount}<p>Sum of selected: {range.sum}</p>{/if}
```

---

## Copy and paste

**Ctrl/⌘+C** copies the selection (or the active cell if none) as tab-separated values (TSV), ready to paste into Excel and Google Sheets.

**Copied notice:** After copying, the table displays a small status banner in its top-right corner ("Copied · N cells copied to clipboard."). It slides down from the top and dismisses after 2.5 seconds (warning color and 5 seconds on partial copy). Uses `role="status"` so screen readers announce it. The page does not need to fire a toast.

- Selection and action columns are skipped. Values are copied raw: lists join with commas, objects serialize as JSON, and embedded tabs/newlines become spaces.
- **Multi-selection:**
  - If ranges share the same columns, rows stack vertically; if they share the same rows, columns join horizontally.
  - Otherwise only the last range is copied; the notice displays in warning color and `onCopy` is called with `partial: true`.

**Ctrl/⌘+V** uses the browser's `paste` event; no clipboard permission is required.

- Parses TSV, including Excel's quoted cells.
- **Single value + multiple cells or multi-selection:** Fills every selected cell.
- **Block:** Written starting at the top-left of the last range; the written area becomes selected.
- **Skipped cells:** Non-editable cells are silently skipped. Invalid values are not saved and are counted in `invalid`.
- **Bool:** Accepts `evet / hayır / true / false / 1 / 0 / ✓`.
- **Saving:** Sent in a single request via `onCellsEdit` (see [Cell editing](#cell-editing)).

---

## Export to Excel (XLSX)

The bottom bar has an **Export to Excel** button between the columns and settings buttons (on by default). The file is built entirely in the browser: no request goes to the server and there is no dependency. The writer (`src/lib/utils/xlsx-write.ts`) is loaded on the first click and is not part of the page bundle.

```svelte
<dt.DataTable {list} {columns} />
<!-- button shown -->
<dt.DataTable {list} {columns} exportable={false} />
<!-- no button -->
<dt.DataTable {list} {columns} exportable={{ fileName: 'products.xlsx', sheetName: 'Products' }} />
<button onclick={() => table?.helpers.exportXlsx()}>Export to Excel</button>
<!-- the page's own button -->
```

**What is exported**

- **Rows:** every row loaded in the table, in on-screen order (including the ones virtual scrolling has not drawn; nothing is read from the DOM). The footer is not exported; row selection does not affect the result.
- **Paginated list:** only the open page is in the browser and only that page is exported; no requests are made for other pages. When the total exceeds the loaded rows, the button's tooltip says so ("Export the 30 records on this page to Excel"). If you need every record, increase the page size.
- **Columns:** visible columns, in on-screen order. Hidden columns, `actions` and `select` types and virtual columns starting with `_` are not exported.
- **Header:** the same text as in the table (`t(label)`); bold, frozen, with an auto filter.

**Cell types** follow the table's rule (the column's `type`, otherwise inferred from the value; `utils/value.ts`):

| Type     | Excel cell                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------- |
| number   | Number (text if not finite)                                                                           |
| bool     | TRUE / FALSE                                                                                          |
| date     | Real date; the calendar day is read in UTC, so it never shifts                                        |
| datetime | Real date-time; wall-clock time in `config.timezone` (as in the table, not the computer's timezone)   |
| list     | Text joined with `, `                                                                                 |
| json     | `JSON.stringify` text                                                                                 |
| text     | Text. Text starting with `=`, `+`, `-`, `@` does not become a formula, `007` does not become a number |
| empty    | Empty cell                                                                                            |

- If `options` are `{ value, label }`, the label is written instead of the value (as in the table; each element of a multiple selection). The label is looked up with `optionLabel` in `utils/value.ts`; a column with `exportValue` writes what it returns.
- Excel limits: text longer than 32,767 characters is truncated; dates before 1900-03-01 and after 9999 are written as text. Control characters that are invalid in XML are dropped.
- **Column drawn with a snippet:** the raw field value is written by default. To write what the screen shows, give the column `exportValue` (also allowed in `columnsFor`'s `override`):

```ts
{ field: 'customer', label: 'Customer', exportValue: (row) => row.expand?.customer?.name }
```

**File and sheet name:** by default from the page's menu name (the same as the page title and breadcrumb, in the selected language) and today's date (`config.timezone`): "Basit CRUD" → `basit-crud-2026-12-18.xlsx`, sheet "Basit CRUD". On a page with no menu entry, the `persist` key; failing that, `tablo`. If `fileName` is given, it is used as is after invalid characters are removed.

**States:** the button is disabled when there are no rows, while the list is loading and while the file is being prepared (a double click does not download two files). On error, the table's own notice ("Export failed") appears at the top right.

**Timing:** 10,000 rows × 15 columns take about 0.3 s on the dev server (table to cells ~85 ms, XML and ZIP ~180 ms); the main thread is blocked for at most ~125 ms; the file is ~790 KB.

---

## Cell editing

### Table side

```ts
const columns: dt.Column<Item>[] = [
	{ field: 'text_required', editable: true },
	{ field: 'number_optional', type: 'number', editable: true },
	{ field: 'select_optional_single', editable: true, options: Object.values(DemoCrudSelectOptionalSingleOptions) },
	{ field: 'date_optional', type: 'date', editable: true },
	{ field: 'bool_optional', type: 'bool', editable: true },
	{ field: 'text_optional', editable: (row) => !row.locked } // per-row
];
```

| Column type        | Editor                                                                  | `value` in `onCellEdit` |
| ------------------ | ----------------------------------------------------------------------- | ----------------------- |
| text               | Text input                                                              | `string`                |
| number             | Text + numeric keypad; locale decimal (`747,44`), accepts comma and dot | `number \| null`        |
| date               | Date picker                                                             | `'YYYY-MM-DD' \| null`  |
| datetime           | Datetime picker (application timezone, `config.timezone`)               | ISO `string \| null`    |
| `options` provided | Dropdown select                                                         | `string \| null`        |
| bool               | No editor: F2 / Enter / double-click toggles the value                  | `boolean`               |

**Editability precedence:** `<DataCell editable>` → column function or boolean → not editable if neither is set. Furthermore, no cell is editable unless `onCellEdit` is provided.

### Page side (recommended pattern)

Editable fields and their validations live in the table definition (`edit`, row rule `editable`); client and server share the same schema (see [Table definition](#table-definition-definetable)).

```ts
// page.remote.ts — single command: a single cell also arrives as a one-element list (RESOURCE: the page's permission resource)
export const updateCells = command(TABLE.cellsEditSchema, async (edits) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	await assertEditable(edits); // for fields with a row rule: fetch record, TABLE.canEdit, 403 if not
	// group by record, one request per record: update(id, { [field]: value ?? '' })
	await requested(getList, 1).refreshAll();
});
```

```ts
// +page.svelte — validation, optimistic display, saving, and error reporting in one helper
const cellEdit = dt.createCellEdit({ list, table: TABLE, save: updateCells, onError: toaster.error });
```

```svelte
<dt.DataTable {list} {columns} {...cellEdit} />
```

`dt.createCellEdit` supplies three props to DataTable:

| Prop           | What it does                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `validateCell` | Validates with `TABLE.cellEditSchema` before saving; if a message is returned, the editor stays open and displays it under the cell (translated if it is a translation key). |
| `onCellEdit`   | Saves a single cell via `save([edit])`; displays the new value immediately with `list.updatesWith`, and SvelteKit reverts on error.                                          |
| `onCellsEdit`  | Paste: single request. Invalid cell count is reported via `onError(null, 'N cells could not be pasted')`.                                                                    |

Save errors are reported via `onError(error)` (`toaster.error` matches this signature).

The list query may be paginated (`ListResult`, `{ items, … }`) or unpaginated (array); `createCellEdit` works with both. On an unpaginated table (e.g., Settings → Resources where all records arrive in tree order), pagination and page-size controls are hidden: the query simply returns an array.

> [!IMPORTANT]
> **Why `command` instead of `form`?** Cell editing is triggered programmatically from inside the table with a typed value (number, boolean, null), independent of any page form. Form functions require a `<form>` element and string values parsed from FormData. Rule: `command` + `withOverride` for single-cell edits, drawer `form` + `preflight` for multi-field editing.

**Behavior:**

- While saving, the cell appears in a "saving" state (dimmed, italic).
- Showing the new value immediately is SvelteKit's job (`withOverride`); the table does not keep its own pending value.
- Selected range is preserved when data refreshes.
- If the open page no longer exists (e.g. the last record on the last page was deleted), the table moves to the last valid page.
- If data refreshes while editing and rows change places, the editor follows its record (typed text and caret are kept); the value is always written to the record where editing started. If the record is no longer in the list, editing is cancelled.

---

## Row deletion (`createRowDelete`)

The page-agnostic parts of deletion live in one helper: confirmation dialog, delete command, list refresh, removing deleted rows from selection (`table.helpers.deselect`), and toast notification. Because it reads selection from the table, it takes the table reference (`bind:this`).

```ts
// page.remote.ts — single command: a single record also arrives as a one-element list (RESOURCE: the page's permission resource)
export const deleteRecords = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	// collection.delete(id) for each id; throwError on failure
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

| Member          | What it does                                                                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `remove(ids)`   | Prompts for confirmation (with id for one record, with count for multiple), deletes if confirmed. Notification is a promise toast (`toaster.promise`): shows "Deleting…" while running, then turns the same toast into success or the server's error message. |
| `targetsOf(id)` | Context menu targets: if the row is in the selection, the entire selection; otherwise just that row.                                                                                                                                                          |
| `onKeyDown`     | Delete key: selected rows, or the active cell's row if none selected. Calls `preventDefault` only when handled.                                                                                                                                               |

> [!NOTE]
> Do not spread `{...rowDelete}`: `remove` and `targetsOf` are not DataTable props and would fall through as unknown HTML attributes. Wire `onKeyDown` explicitly. If the page handles other keys too, write a custom `onKeyDown` and call `rowDelete.onKeyDown(e, ctx)` inside it.

---

## Sorting

- **Format (PocketBase):** Comma-separated fields, `-` means descending, first field has highest priority: `-number_optional,text_required`. Nothing extra is needed on the server; the string is passed directly to `getList`.
- **UI:**
  - Plain click sorts by that column only.
  - Ctrl/⌘ + click adds the column to multi-sort, flips it to descending, or removes it.
  - When multiple columns are sorted, a priority badge appears next to the arrow (↓¹ ↑²) and `title` shows "2nd sort, ascending".
  - `aria-sort` is set only on the primary sorted column.
- **Helpers:** `dt.parseSort`, `dt.formatSort`, `dt.nextSort`, `dt.isValidSort`.

> [!WARNING]
> **Validate sort fields on the server.** A free-form `sort` string can leak information about hidden fields by sorting on them. With `defineTable`, only `sortable: true` columns are accepted (`TABLE.listParamsSchema`, defaulting to `defaultSort`). Without a table definition:
>
> ```ts
> sort: v.optional(v.pipe(v.string(), v.check((s) => isValidSort(s, SORTABLE), 'Invalid sort field.')), 'text_required'),
> ```
>
> Import `sort.ts` directly (`#lib/components/ui/datatable/utils/sort.js`), not via `index.ts`, so Svelte components are not pulled into server bundles.

---

## Footer

```ts
const footers: dt.Footer<Item>[] = [
	{ text_optional: 'dt_footer_sum', number_optional: 'sum(2)', date_optional: 'count()' },
	{ text_optional: 'dt_footer_avg', number_optional: 'avg(2)', bool_optional: (items) => `${items.filter((i) => i.bool_optional).length} ✓` },
	{ text_optional: 'dt_footer_max', number_optional: 'max()' }
];
```

| Value                                  | Result                                                                                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sum(n)`, `avg(n)`, `min(n)`, `max(n)` | Exactly `n` decimals if `n` is given (`30.50`); otherwise up to 2 with no trailing zeros (`20.5`)                                                        |
| `count()`                              | Count of non-empty values                                                                                                                                |
| `(items) => value`                     | Function; if the result is a number, formatted with the same rule                                                                                        |
| Anything else                          | Text: translated if it is a translation key (`dt_footer_sum`, `dt_footer_avg`, `dt_footer_min`, `dt_footer_max`, `dt_footer_count` built in), else as-is |

- Aggregations run only over **loaded rows (the current page)**. Calculated cells have `title`: "Calculated from N records on this page".
- Empty and non-numeric values are skipped; `avg` averages numeric values only. If there are no numbers, the cell stays empty.
- Updates automatically whenever data changes (editing, pasting, optimistic updates).
- In dev mode, shortcut-like typos such as `summ(2)` emit a one-time console warning.

> [!TIP]
> If you need a **total across all records**, compute it on the server and pass it to the footer as a plain value; anything that does not match a shortcut pattern is displayed as text.

---

## Appearance and user settings

- **Bottom bar settings button:** Borders (none / horizontal / vertical / both), density (compact / normal / relaxed), left and right frozen column counts, "Reset to defaults".
- **"Columns" menu:** Show and hide columns.
- **Resizing:**
  - Handle appears on header hover.
  - Dragging applies once per frame; only the grid template updates while dragging, and persists on release.
  - On first drag, other `minmax` columns lock to their current widths in px so they do not shift.
- **`persist="key"`:** Widths, visibility, freeze, borders, and density are saved in `localStorage` under `slc-dt:key`. "Reset to defaults" clears the entry. In private browsing or when storage is blocked, settings live for the session only.
- **Frozen columns:** Offsets are measured from actual header cell widths (`ResizeObserver`), so they stay accurate even for `minmax` columns.
- **Initial load:** Until data arrives, the bottom bar shows a skeleton; controls appear together without changing bar height.

---

## Full render control (snippets)

Default rows cover most needs. When you need custom cell content, conditional styling, or per-cell settings, you can render header, data, and footer rows yourself. **Behaviors remain intact:** navigation, selection, ranges, editing, freeze, resizing, and sorting live in the cell components and context. You only decide what to render inside.

### Structure

Every row snippet follows the same pattern: row component → cell snippet → cell component.

| Row snippet (DataTable prop) | Row component         | Cell snippet     | Cell component              |
| ---------------------------- | --------------------- | ---------------- | --------------------------- |
| `headerRow(hr)`              | `<dt.HeaderRow {hr}>` | `headerCell(hc)` | `<dt.HeaderCell {hr} {hc}>` |
| `dataRow(dr)`                | `<dt.DataRow {dr}>`   | `dataCell(dc)`   | `<dt.DataCell {dr} {dc}>`   |
| `footerRow(fr)`              | `<dt.FooterRow {fr}>` | `footerCell(fc)` | `<dt.FooterCell {fr} {fc}>` |

Arguments passed to snippets (types in `types.d.ts`):

| Arg  | Fields                                                                                                   |
| ---- | -------------------------------------------------------------------------------------------------------- |
| `hr` | `headerIndex`                                                                                            |
| `hc` | `label`, `col` (`{ data: Column, originalIndex }`), `colVisibleIndex`                                    |
| `dr` | `row` (record), `rowOriginalIndex` (index in loaded data), `rowVirtualIndex`                             |
| `dc` | `value` (raw value), `col`, `colVisibleIndex`                                                            |
| `fr` | `footerRow` (footer definition), `footerIndex`                                                           |
| `fc` | `value` (raw value from footer definition: shortcut string, function, or text), `col`, `colVisibleIndex` |

**Common rules for cell components:**

- **Providing `children` replaces the default content.**
  - In `HeaderCell`, replaces the label; the sort arrow and resize handle stay.
  - In `DataCell`, replaces `<Value>`.
  - In `FooterCell`, replaces the aggregated text.
- **`class`, `style`, and other HTML attributes** are forwarded to the cell. `class` merges with `rowClass`.
- **Cells manage their own position and behavior:** grid placement, freeze, `data-row`/`data-col`, active and selected states. Only change the content — do not wrap the cell in another element.

### Full example

```svelte
<dt.DataTable {list} {columns} {footers} {...cellEdit}>
	<!-- Header: add a unit to one column, keep defaults for others -->
	{#snippet headerRow(hr)}
		<dt.HeaderRow {hr}>
			{#snippet headerCell(hc)}
				{#if hc.col.data.field === 'number_optional'}
					{const label = $derived(hc.label ?? 'number_optional')}
					<dt.HeaderCell {hr} {hc} title="Amounts in TRY">
						{t(label, undefined, label)} <small>(TL)</small>
					</dt.HeaderCell>
				{:else}
					<dt.HeaderCell {hr} {hc} />
				{/if}
			{/snippet}
		</dt.HeaderRow>
	{/snippet}

	<!-- Data: action buttons, badge, per-cell editability, and conditional class -->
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
					<!-- column has editable: true; disable this cell on checked rows -->
					<dt.DataCell {dr} {dc} editable={!dr.row.bool_optional} />
				{:else if dc.col.data.field === 'number_optional'}
					<!-- custom content + Value to keep formatting; negative numbers in red -->
					<dt.DataCell {dr} {dc} class={Number(dc.value) < 0 ? 'text-danger-text' : undefined}>
						<dt.Value value={dc.value} type="number" />
					</dt.DataCell>
				{:else}
					<dt.DataCell {dr} {dc} />
				{/if}
			{/snippet}
		</dt.DataRow>
	{/snippet}

	<!-- Footer: render a custom calculation in one cell, keep defaults (shortcuts work) for others -->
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
> **Providing `dataRow` suppresses automatic rendering of the `actions` snippet.** The default data row renders the actions column. In a custom row, render the `type === 'actions'` column yourself as shown above. The selection column (`type: 'select'`) is rendered by `DataCell` itself; omitting `children` renders the checkbox automatically.

### Per-cell editability (`editable`)

`<dt.DataCell editable={…}>` overrides the column's `editable` setting **for that cell only**:

| Column                   | `DataCell editable` | Result                                    |
| ------------------------ | ------------------- | ----------------------------------------- |
| `editable: true`         | omitted             | Editable                                  |
| `editable: true`         | `false`             | **Not editable** (disabled for this cell) |
| `editable: false` / none | `true`              | **Editable** (enabled for this cell)      |
| `editable: (row) => …`   | omitted             | Result of the function                    |
| any                      | `true` / `false`    | `DataCell` value wins                     |

Rules and details:

- **Prerequisites:** `onCellEdit` must be passed to DataTable and the column type must have an editor (text, number, bool, date, datetime, or `options`). List, JSON, `actions`, and `select` columns are never editable even with `editable={true}`.
- **Affected entry points:** Every editing path respects this decision: F2, Enter, typing, double-click, and Ctrl+V. Non-editable cells are silently skipped on paste.
- **How it works:** While the cell is in the DOM, an attachment reports the value to the table, keyed by record `id` and field name. When the cell recycles to another record or unmounts, the old entry is removed. Because the active cell is always kept in the DOM, keyboard editing works reliably.
- **Not needed for simple cases:** If the rule depends only on the row, `editable: (row) => !row.locked` on the column is enough — no custom snippet needed. `DataCell editable` is useful when you already write a custom renderer or the decision depends on external state (permissions, page state…).
- **With `children`:** While editing, the editor is shown. Once editing ends, `children` renders again; `children` does not interfere with the editor.

### Tips

- **`DataCell` only accepts `dr`, `dc`, `class`, `editable`, and `children`.** Extra HTML attributes (`title`, `onclick`, `data-*` …) are not supported: prop spreading was removed because it forced every cell to reapply all attributes while scrolling. Attach them to your own element inside `children` instead.
- **Use `<dt.Value>` to preserve formatting.** `<dt.Value value={dc.value} type="number" />` keeps date, number, and bool formatting consistent with the rest of the table.
- **Translation fallback:** Use `t(label, undefined, label)` in headers instead of `t(label)` so missing keys show the label rather than "… not found".
- **Keep footer shortcuts working:** Cells without a custom `FooterCell` continue evaluating shortcuts (`sum(2)` …). For custom calculations, `dt.aggregate` and `dt.formatAggregate` follow the same rules.
- **Do not store state inside a row:** Rows are recycled during scrolling — the same component instance displays different records. Any `$state` inside a row sticks to the slot, not the record, leaking onto the wrong row. Store state on the page keyed by `row.id`; inside a row, only derive from `dr` (`$derived`).
- **Set `data-row-id` on custom row elements:** If you do not use `<dt.DataRow>`, set `data-row-id={dr.row.id}` on your row container. Focus preservation uses this to return focus to the grid when a focused button's row recycles to another record.
- **Check props before reaching for snippets:** `rowClass(row)` or column `align`/`type` is often enough; switch to snippets only when cell content itself needs to change.

### Other snippets

- `toolbar`: Above the table.
- `statusbar`: Below the bottom bar. Example: "Visible rows: 1–12 / 30".
- `actions(row)`: Content of the `type: 'actions'` column (in the default data row). `dt.ActionButton` comes with a tooltip and `tabindex=-1`.
- `contextMenu(row)`: Items for the right-click menu (`dt.MenuItem`). See [Context menu](#recipes-and-tips).

---

## External access (`bind:this`)

```svelte
<script lang="ts">
	let table = $state<ReturnType<typeof dt.DataTable<Item>>>();
</script>

<dt.DataTable bind:this={table} … />
<button onclick={() => table?.helpers.copy()}>Copy</button>
```

| `table.helpers`                                    |                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `copy()`                                           | Copies the selection to the clipboard (e.g. from a context menu)                                                               |
| `focus()`                                          | Moves focus to the table (active cell); if none, activates the first cell of the first visible row                             |
| `exportXlsx()`                                     | Downloads the loaded rows and visible columns as `.xlsx` (same as the bottom-bar button; also works with `exportable={false}`) |
| `setFreeze('freezeLeft' \| 'freezeRight', n)`      | Frozen column count                                                                                                            |
| `setColumnProp(index, 'width' \| 'hidden', value)` | User column setting                                                                                                            |
| `setDensity(d)`, `setBorders(b)`                   | Appearance                                                                                                                     |
| `resetLayout()`                                    | Clears user settings                                                                                                           |
| `getSelected()`                                    | Selected row IDs (across pages)                                                                                                |
| `setSelected(ids)`                                 | Replaces selection (`single`: at most one row)                                                                                 |
| `deselect(ids)`                                    | Removes given rows from selection                                                                                              |
| `clearSelection()`                                 | Clears selection                                                                                                               |

`table.states.loading` and `table.states.headerRowHeight` are readable.

---

## Theming (CSS variables)

All colors come from CSS variables and adapt automatically to light and dark themes. To override at the page level:

```svelte
<dt.DataTable --dt-header-bg="var(--accent-soft)" --dt-accent="var(--success)" … />
```

| Variable                                                  | Default                                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------- |
| `--dt-bg`, `--dt-text`, `--dt-muted`                      | `--bg-card` / `--fg` / `--fg-subtle`                              |
| `--dt-header-bg`, `--dt-header-text`, `--dt-header-hover` | `--bg-muted` / `--fg-muted` / 8% mix of header bg with `--fg`     |
| `--dt-bar-bg`                                             | 2% mix of table bg with `--fg`                                    |
| `--dt-row-hover`                                          | 5% mix of `--fg` (neutral: does not clash with active row accent) |
| `--dt-row-active`, `--dt-row-selected`, `--dt-range`      | 11% / 15% / 26% mix of `--accent`                                 |
| `--dt-border`, `--dt-border-strong`, `--dt-freeze-border` | `--line` / `--line-strong` / 30% mix of `--fg`                    |
| `--dt-accent`                                             | `--accent` (active cell, focus, sort arrow)                       |
| `--dt-shadow`                                             | 18% black (freeze shadow, cards)                                  |

---

## Critical notes

> [!IMPORTANT]
> **Svelte async mode is enabled** (`vite.config.ts` → `experimental.async: true`). DOM updates from remote queries may apply after `tick()`; attachment cleanup also runs after the DOM node is removed. If you need "do something when an element leaves the DOM", use `MutationObserver`. That is why focus lost from a deleted row is restored to the grid via `MutationObserver`. Because rows are recycled, the observer also watches `data-row-id` changes so focus does not stay on another record's Delete button when the next record takes the deleted row's slot.

> [!IMPORTANT]
> **SvelteKit 3:** Flags such as `dev` and `browser` come from **`$app/env`**, not `$app/environment`.

> [!WARNING]
> **Virtual scrolling and row height:** Rows render at a fixed height (`dataRowHeight`); overflowing cell content is clipped. Variable-height rows and multi-line cell text are not supported. Long text truncates with `…`, with the full value in `title`.

> [!WARNING]
> **Footer aggregations and range summaries cover the loaded page only.** Compute totals across all records on the server.

- **Table data is `$state.raw`:** query results are read-only and replaced as a whole; rows are not proxied. Unchanged rows keep the same object reference on refresh and are not recreated. (Deep `$state` wrapped rows in new proxies on every assignment, making `===` always false and triggering Svelte's `state_proxy_equality_mismatch` warning.) Do not mutate row objects in place; use a new query result or `list.updatesWith`.
- **Selection is tracked by `id`:** Rows must have a unique `id` (`Row = { id: string | number }`).
- **`persist` keys must be unique across the app.** Two tables sharing a key overwrite each other's settings.
- **`freezeLeft` / `freezeRight` count visible columns.** For example, the select column is hidden when `selection` is off, shifting the count by one.
- **Pagination and sorting are locked while a request is in flight.** Both the UI is disabled and `ListState` ignores calls.
- **Pagination controls hide when there are few records.** Page buttons appear only when there are multiple pages, and the per-page selector appears only when the record count exceeds the smallest option (30) (otherwise every option yields the same result). The range text (`1–12 / 12 records`) always stays.
- **Batch operation limit:** Paste and bulk delete schemas accept at most 1,000 items per request.
- **Breaking change (alpha.171):** `RangeInfo` now contains `ranges: CellRange[]`; `KeyContext.range` was renamed to `ranges`.
- **Breaking change (alpha.208):** `bind:range` was removed; read the range summary via `onRangeChange(info)`.
- **Breaking change (alpha.209):** `bind:selected` and `list.selected` were removed. `selected` is initial selection only; mutate via `table.helpers` (`getSelected`, `setSelected`, `deselect`, `clearSelection`), observe via `onSelectionChange`. `createRowDelete` takes the table: `{ list, table: () => table, … }`.

---

## Recipes and tips

**Delete selected rows with Delete** (`onKeyDown`): built-in via `rowDelete.onKeyDown` (see [Row deletion](#row-deletion-createrowdelete)). Combined with another key:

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

**Context menu** (`contextMenu` snippet + `dt.MenuItem`)

```svelte
<dt.DataTable …>
	{#snippet contextMenu(row)}
		<dt.MenuItem label={t('update')} onclick={() => drawer.show('update', row.id)} />
		<dt.MenuItem label={t('dt_copy')} onclick={() => table?.helpers.copy()} />
		<dt.MenuItem label={t('delete')} danger onclick={() => rowDelete.remove(rowDelete.targetsOf(row.id))} />
	{/snippet}
</dt.DataTable>
```

The table opens and manages the menu: it opens at the pointer (clamped to stay inside the viewport), focuses the first item, and navigates with ↑ ↓ Home End. Closes on Esc, outside click, or table scroll, returning focus to the table. From the keyboard, the ContextMenu key or Shift+F10 opens it on the active cell. Clicking a `MenuItem` returns focus to the table, runs the handler, and closes the menu (if the handler opens a confirmation dialog, focus returns to the table when it closes). Props: `label`, `onclick`, `danger`, `disabled`. Colors come from the table's `--dt-*` variables.

**Notify on empty search results** (`onLoad`)

```ts
const onTableLoad = ({ reason, totalItems }: dt.LoadEvent<Item>) => {
	if (reason === 'query' && totalItems === 0) toaster.add({ type: 'info', title: t('dt_no_data') });
};
```

**Display visible rows** (`onVisibleRowsChange` + `statusbar`)

```svelte
<script lang="ts">
	let visibleRows = $state<dt.VisibleRows>();
</script>

<dt.DataTable onVisibleRowsChange={(rows) => (visibleRows = rows)} …>
	{#snippet statusbar()}
		{#if visibleRows && visibleRows.total > 0}
			<p>Visible rows: {visibleRows.first + 1}–{visibleRows.last + 1} / {visibleRows.total}</p>
		{/if}
	{/snippet}
</dt.DataTable>
```

> [!NOTE]
> The table displays **a single page** at a time; `list.paginate` replaces the page rather than appending. Infinite scrolling (**appending** the next page near the bottom) requires accumulating pages and is not currently supported. `onVisibleRowsChange` provides the signal needed for it when `last` approaches `total`.

**Conditional row styling** (`rowClass`)

```ts
rowClass={(row) => (isOverdue(row) ? 'text-danger-text' : undefined)}
```

> [!TIP]
> `rowClass` adds classes to cells. If you want to set a background color, note that hover, selected row, and range highlight colors use `!important`; text color or font weight is safer.

**Other tips:**

- **Per-column alignment:** `align`, `alignHeader`, `alignFooter`. Numeric and date columns are already right-aligned, and their headers align to the same edge.
- **Wide tables:** Freeze the ID or name column on the left (`freezeLeft`) and let users toggle others via the "Columns" menu.
- **Make a field editable only on certain rows:** `editable: (row) => …` is enough; no custom `dataRow` snippet needed.

---

## Testing

```bash
npm run test:e2e
```

- Reuses a running dev server (`.env.development` PORT, default 5173), or starts one if not running. **PocketBase must be running** (`npm run pb`).
- `auth.setup.ts` clicks "Sign in" once (demo credentials are prefilled in the form) and saves the session to `tests/e2e/.auth`, which is gitignored.
- **Real data is never deleted:** Delete, edit, paste, and footer tests create their own `seed-e2e-…` records via the "Create" form and delete them at the end. If interrupted, those records can be found by searching `seed-e2e-` in `text_optional` and removed.
- Do not use `networkidle`: the notification SSE connection stays open permanently.
- **Test data:** Table tests rely on a large list (pagination, scrolling, Ctrl+End). If `demo_crud` has fewer than 1,000 records, `auth.setup.ts` seeds 10,000 random records (Batch API; same generator as the in-app "Add 10,000 records" button: `src/lib/app/demo-data.ts`). On a fresh setup, the first run takes a few extra seconds.
- `datatable-demos.spec.ts`: opens every demo page, verifies the table renders, checks that the doc link points to the right section, checks the event log, default px widths, and that "Add 10,000 records" is visible only to developers.
- DataTable tests:
  - `datatable.spec.ts` (30): navigation, selection, range, multi-selection, copy/paste, editing and validation, focus preservation, events, footer, multi-sort, context menu (mouse and keyboard), row recycling (no nodes created while scrolling, content accurate), narrow column / narrow viewport layout.
  - `filter.spec.ts` (1): text, number range, and boolean filters combined; Clear.
  - `table-def.spec.ts` (2): column from definition is sortable, page-added column is not; column hidden via `override` can be shown from the menu.
  - `datatable-export.spec.ts` (8): button placement and `exportable={false}`; the downloaded file's ZIP is opened and its cells checked: all loaded rows and their order, hidden/actions/select columns, cell types (date and date-time with a different browser timezone), special texts, option labels (cell and file), disabled on an empty list, tooltip on a paginated list.
- Sort tests are independent of `defaultSort`: clicking a column sets it as the sole sort in the desired direction (`sortOnly`).
- `npm run check` also verifies compile-time guarantees in `utils/table.typetest.ts` (field missing from `Item`, `override` cannot grant permissions, invalid `defaultSort`…).

---

## Demos

In the app under **Data Table → Demos**, each feature is demonstrated on its own page ([`data-table/demos/`](<../../src/routes/(app)/app/data-table/demos/>)). All use Simple CRUD's remote functions (`demo_crud`); the "Doc" link in the header jumps to the corresponding section in this document. Shared shell: `DemoPage.svelte` (title and description, doc link, demo data button, optional toolbar and info area).

| Page                 | Demonstrates                                                                   |
| -------------------- | ------------------------------------------------------------------------------ |
| Basic Usage          | List + hand-written columns: `<dt.DataTable {list} {columns} />`               |
| Columns              | Types, fixed px width, alignment, hidden and non-resizable columns             |
| Flexible Width       | `minmax(Npx,Xfr)` pattern                                                      |
| Sorting & Pagination | Header click, Ctrl multi-sort, bottom-bar pagination; `list.sort`              |
| Filters              | `FilterBar` + `TABLE.filters`                                                  |
| Selection            | Row selection (`onSelectionChange`) and cell range summary (`onRangeChange`)   |
| Keyboard & Copy      | Navigation, Ctrl+C, `onActiveCellChange`, `onCopy` (read-only)                 |
| Cell Editing         | `createCellEdit`, validation, per-row editability (`override.editable`), paste |
| Row Actions          | Actions column, context menu, `createRowDelete`, `onRowActivate`               |
| Footer               | `sum` / `avg` / `min` / `max` / `count` and custom function                    |
| Appearance           | `freezeLeft/Right`, `borders`, `density`, `rowClass`, `--dt-*` variables       |
| Snippets             | `headerRow` / `dataRow` / `footerRow`, `statusbar` + `onVisibleRowsChange`     |
| Events               | All events in a live log                                                       |
| External Access      | `bind:this` → `helpers`, `states`                                              |

- **`persist` on every table:** Every DataTable in the app has a unique `persist` key (`data-table-crud-simple`, `dt-demo-*`, `acl-*`).
- **Demo data:** "Add 10,000 records" in the header seeds random records into `demo_crud` (`src/lib/remotes/demo.remote.ts`, `seedDemoRecords`; chunks of 50 via Batch API). The `demo.seed` resource (feature) is granted to no one: only developer and system roles (full access) see and run it; the server enforces `requirePermission('demo.seed')`.

---

## Limits and deliberate choices

| Topic                                               | Status | Reason / alternative                                                                                                               |
| --------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Reordering columns by drag-and-drop                 | No     | Order metadata can be added to `#ui` when needed.                                                                                  |
| Persisting user settings in PocketBase              | No     | `persist` (`localStorage`) for now. If added, not `bind:`: initial prop + `onLayoutChange`.                                        |
| Inline editing of list / JSON columns               | No     | Use the drawer form.                                                                                                               |
| Clearing a cell with Delete                         | No     | Start empty with Backspace, then Enter. Delete is left to the page via `onKeyDown`.                                                |
| Post-copy marching ants (Excel's dashed border)     | No     | The table shows its own "Copied" notice.                                                                                           |
| Exporting every record of a paginated list          | No     | Only the page in the browser is exported (no requests); the page size can be increased. If needed, a file generated on the server. |
| Deselecting a cell via Ctrl+click                   | No     | Deliberate: matches classic Excel behavior; deselecting would require splitting ranges.                                            |
| Variable row height / expandable rows               | No     | Virtual scrolling assumes fixed row height.                                                                                        |
| OR logic, relation, and list (multi-select) filters | No     | Filters combine with AND; types: text, number, date, datetime, bool, select.                                                       |
| Spaces in `defaultSort` (`'-a, b'`)                 | No     | Compile-time validation expects no spaces: `'-a,b'`.                                                                               |
