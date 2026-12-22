# Core Concept

> **Document date:** 2026-10-27 · **Version:** `v0.2.0-alpha.155` · **Commit:** `aaf12af`
>
> This document describes the project as of this date. To see subsequent changes:
>
> ```bash
> git log --oneline aaf12af..HEAD -- 'src/routes/(app)/app/grapes/crud' src/lib/app/schemas src/lib/components/ui/form_inputs
> git diff aaf12af..HEAD -- 'src/routes/(app)/app/grapes/crud/simple'
> ```
>
> Detailed history: [`CHANGELOG.md`](../../CHANGELOG.md) · Table: [`d01_datatable.md`](./d01_datatable.md) · Layout and menu: [`d02_layout.md`](./d02_layout.md)

> [!NOTE]
> **Update note (2026-11-27, `v0.2.0-alpha.213`):** Since this document was written, the following changed in Simple CRUD:
>
> - The list schema and table columns come from the table definition in `page.shared.ts` (`defineTable` → `TABLE.listParamsSchema`, `TABLE.columnsFor`); see the DataTable document.
> - Client-supplied parameters are not spread into PocketBase: the list schema only accepts page, page size, sort, and filter; `oneParamsSchema` only accepts `id` and `timestamp`. If `expand` / `fields` are needed, they are hardcoded on the server.
> - Saving is handled by `formInput.createFormSave` (`v0.2.0-alpha.204`); see [Submission flow (`createFormSave`)](#submission-flow-createformsave). In the Number wrapper, invalid text errors are shown on blur rather than while typing.
> - Filter values are always passed via `pb.filter` placeholders (`pb.filter('field ~ {:x}', { x })`), never interpolated into strings. The collections searchable by the record picker (`relations.remote.ts`) are restricted to `RELATION_COLLECTIONS`; the target collection of a new relation field must be added there.

This document explains the **CRUD page architecture** in the project. The architecture connects SvelteKit **remote functions** (`query`, `form`, `command`) to **PocketBase** collections with end-to-end type safety and validation.

Every page consists of three files:

| File             | Where it runs   | Responsibility                                                          |
| ---------------- | --------------- | ----------------------------------------------------------------------- |
| `page.shared.ts` | Client + server | **Single source of truth** for fields: valibot schemas, rules, metadata |
| `page.remote.ts` | Server          | `query` / `form` / `command` endpoints, PocketBase calls                |
| `+page.svelte`   | Client          | Page, table, drawer, and forms                                          |

Example implementation: [`src/routes/(app)/app/data-table/crud/simple/`](<../../src/routes/(app)/app/data-table/crud/simple/>) (`grapes/crud/simple` up to alpha.295; the git commands above use the old path)

---

## Table of Contents

- [Core principles](#core-principles)
- [Navigation rule and route groups](#navigation-rule-and-route-groups)
- [Overall flow](#overall-flow)
- [page.shared.ts: schemas](#pagesharedts-schemas)
- [Input builders](#input-builders)
- [File field and shadow fields](#file-field-and-shadow-fields)
- [page.remote.ts: server](#pageremotets-server)
- [+page.svelte: page](#pagesvelte-page)
- [Form wrappers (form_inputs)](#form-wrappers-form_inputs)
- [Validation layers and error messages](#validation-layers-and-error-messages)
- [Adding a new CRUD page](#adding-a-new-crud-page)
- [Adding a new input type](#adding-a-new-input-type)
- [Rules and pitfalls](#rules-and-pitfalls)
- [File map](#file-map)

---

## Core principles

1. **The schema is the single source of truth.** A field's requiredness, length limits, options, whether it is `multiple`, its related collection, or file constraints are written only in `page.shared.ts`. Both client and server use the same schema.
2. **Only presentation is written in the page.** In `+page.svelte`, an input receives presentation props such as `label`, `text`, `placeholder`, `class`, plus `field` / `value`. Rules are read from the schema's metadata.
3. **Option names match PocketBase.** `required`, `min`, `max`, `onlyInt`, `maxSelect`, `maxSize`, `mimeTypes`, etc. Whatever you see in the PocketBase admin panel, you write the exact same name in the schema.
4. **"Required" follows PocketBase semantics.**

   | Field type                            | When `required: true`     |
   | ------------------------------------- | ------------------------- |
   | Text, email, url, date, single select | Cannot be empty           |
   | Number                                | Cannot be 0               |
   | Bool                                  | Must be `true`            |
   | Multi-select, multi-file              | Must have at least 1 item |

   For empty values (`''`, `0`, `[]`), other checks (`min`, `max`, etc.) are skipped; emptiness is checked solely by `required`.

5. **Validation has three layers.** First client-side preflight, then server-side valibot, and finally PocketBase. Errors from all three layers are displayed translated under the corresponding input.
6. **Every request is a remote function, except login and logout.** Details: [Navigation rule and route groups](#navigation-rule-and-route-groups).

---

## Navigation rule and route groups

| Task            | How it works                                                                                                                                                                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login, logout   | Not remote functions. Login: form action, submitted with `enhance` (`{@attach fromAction(enhance, …)}`); errors (`fail`) render in the form, and success uses `location.assign` instead of `goto` (full page reload). Logout: plain form POST (`/logout`), server redirects with 303 to login. |
| Everything else | Remote functions (`query`, `form`, `command`) and client-side navigation (no full page reload).                                                                                                                                                                                                |
| Access control  | Each group's `+layout.server.ts`. Real permission checks still run in every remote function (`requirePermission`).                                                                                                                                                                             |

**Why login and logout are full page reloads:** the browser's query cache (permissions, menu, notifications…) is tied to the session. If the user changes without a reload, the previous user's data stays in memory: signing out of demo and signing in as developer kept buttons rendered for demo until a full reload. A full reload clears memory so you don't have to refresh every query individually.

**Why the login page also uses `ssr = false`:** after logout, the login page performs a full load; with SSR enabled, there was a brief flash between the server-rendered HTML and the client render. The login page does not need SSR for search engines or JS-free usage. Language and theme are still written to `<html>` on the server (`hooks.server.ts`), so the first paint uses the right language and theme. The trade-off is that login requires JS. With `ssr = false`, a plain form submission without `use:enhance` loses `fail()` data on the page (the error message disappears), which is why `use:enhance` is required.

**Route groups** (omitted from URLs; every route belongs to a group):

| Group      | Contents                                                                                                                                                                       | Guard and rendering                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `(site)`   | Landing page (`/`)                                                                                                                                                             | Public, SSR; content adapts to session ("Open the app" / "Try the demo")                                             |
| `(auth)`   | `login` (form action, [`+page.server.ts`](<../../src/routes/(auth)/login/+page.server.ts>)), `logout` ([`+server.ts`](<../../src/routes/(auth)/logout/+server.ts>), POST only) | Redirects to `/app` if authenticated (the logout endpoint bypasses the layout). Client-rendered only (`ssr = false`) |
| `(app)`    | Application (`/app/…`)                                                                                                                                                         | Redirects to `/login` if unauthenticated; client-rendered only (`ssr = false`)                                       |
| `(public)` | Headless public endpoints (`/app-logo`)                                                                                                                                        | Public; sets its own cache header                                                                                    |

**Session** ([`hooks.server.ts`](../../src/hooks.server.ts)): on every request, the token in the cookie (named `SESSION_COOKIE`, default `slc_sess`; httpOnly) is refreshed against PocketBase (`authRefresh`; background requests excluded, [`server/authRefresh.ts`](../../src/lib/server/authRefresh.ts)). `(public)` requests never read the cookie: they are session-unaware (`locals.user` is empty, the PocketBase client is anonymous), and their responses can be publicly cached. If PocketBase rejects the token (401/403/404: invalid token, deleted or disabled account), the session is cleared. On transient errors (PocketBase down or restarting, network, 5xx, 429 rate limit), the cookie is preserved and only that request is treated as unauthenticated—outages do not sign users out. An app page opened during an outage redirects to login; once PocketBase is back, refreshing the page is enough.

**Page gate** ([`hooks.server.ts`](../../src/hooks.server.ts)): page requests (excluding `__data.json` data and remote requests) are redirected on the server before rendering:

| Request                  | Session | Result         |
| ------------------------ | ------- | -------------- |
| `(app)` page             | none    | 302 → `/login` |
| `(auth)` page (GET only) | active  | 302 → `/app`   |

If redirection lived only in the layout `load` (`ssr = false`), the server would first send the empty shell and redirect only after JS loaded and made the data request, flashing the page briefly on Back/Forward. Data and remote requests handle their own redirects (layout `load` functions, `requireUser` / `requirePermission`); client-side navigations go through them. `(auth)` checks GET only so logout (`POST /logout`) and login form submissions are not redirected.

**Do not place `+server.ts` under `(app)`:** the gate redirects every unauthenticated request whose route id starts with `/(app)` to `/login`; an API endpoint would be caught by the same rule (an unauthenticated client would receive 302 instead of JSON). Likewise, a GET endpoint under `(auth)` would redirect an authenticated client to `/app`. Place public endpoints under `(public)` (sessions are not read there); authenticated work belongs in remote functions.

**Back/Forward button after login and logout:** on Back/Forward, the browser may restore a page from the back/forward cache (bfcache) or the HTTP cache (back/forward navigation can even serve stale entries) without asking the server, bypassing the gate and layout guards and showing a stale page (e.g., the app after logout, or "Open the app" on the landing page). Three safeguards:

- The gate (above): incoming page requests are redirected on the server based on session state.
- [`hooks.server.ts`](../../src/hooks.server.ts) adds `cache-control: no-store` to all responses outside `(public)` (including not-found routes), so the browser does not cache the page and asks the server every time. It leaves remote responses untouched: SvelteKit sets `private, no-store` on them itself. The header is not set via `setHeaders` in `load`: on `ssr = false` pages, `load` does not run during the document request.
- Any page still restored from cache ([root `+layout.svelte`](../../src/routes/+layout.svelte), `persisted` on `pageshow`) triggers a full reload.

Tests: [`user-menu.spec.ts`](../../tests/e2e/user-menu.spec.ts) (back after logout, back after login, back-forward sequence, landing page). Playwright's browser disables bfcache, so the `pageshow` fallback is tested with a synthetic event.

---

## Overall flow

```mermaid
flowchart LR
    S["page.shared.ts<br/>valibot schemas + metadata"]
    P["+page.svelte<br/>Form + form_inputs"]
    R["page.remote.ts<br/>query / form / command"]
    PB[("PocketBase")]

    S -- "preflight(schema)<br/>metadata (required, max, values…)" --> P
    S -- "form(schema, …)<br/>server validation" --> R
    P -- "submit (FormData)" --> R
    R -- "toPbPayload()" --> PB
    PB -- "400 field errors" --> R
    R -- "throwFormError() → invalid()" --> P
```

Steps of a save operation:

```mermaid
sequenceDiagram
    participant U as User
    participant C as +page.svelte (client)
    participant S as page.remote.ts (server)
    participant DB as PocketBase

    U->>C: Changes field
    C->>C: useFormField → write() + validate({ preflightOnly })
    Note over C: If invalid, error appears immediately under the input
    U->>C: Save
    C->>C: preflight(schema) — if invalid, no request is sent
    C->>S: form submit
    S->>S: valibot schema (same schema)
    S->>DB: create / update (toPbPayload)
    alt PocketBase validation error (400)
        DB-->>S: data.data = { field: { code, message } }
        S-->>C: invalid({ message, path: [field] })
        Note over C: Error appears under the relevant field
    else Success
        DB-->>S: record
        S-->>C: result + requested(getList).refreshAll()
        C->>C: drawer closes, toast
    end
```

---

## page.shared.ts: schemas

All schemas for the page are defined here. Form schemas are built by spreading input builders (`...input.X(...)`):

```ts
import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { Collections } from '#lib/types/pocketbase-types.js';

export const createFormSchema = v.object({
	...input.Text('text_required'),
	...input.Text('text_optional', { required: false, max: 100 }),
	...input.Select('select_optional_multiple', { required: false, multiple: true, values: Object.values(DemoCrudSelectOptionalMultipleOptions) }),
	...input.Relation('relation_optional_single', { collection: Collections.DemoRelationInputSingle, required: false }),
	...input.File('file_optional_multiple', { required: false, multiple: true, maxSelect: 5, maxSize: 5 * 1024 * 1024, mimeTypes: ['image/png', 'image/jpeg'] }),
	...input.Bool('bool_optional'),
	...input.Number('number_optional', { required: false, min: 0, max: 100, onlyInt: true })
	// ...
});

// update = create + id
export const updateFormSchema = v.object({
	...input.Hidden('id'),
	...createFormSchema.entries
});

export const deleteParamsSchema = v.object({
	...input.Hidden('id')
});
```

Builders return an object: `{ [key]: schema }`. Some builders like `File` return multiple keys (see [shadow fields](#file-field-and-shadow-fields)). That is why they are always spread into the schema with `...`.

The same file also contains parameter schemas for list and single-record queries: the list schema derives from the table definition (`TABLE.listParamsSchema`, see the DataTable document), while `oneParamsSchema` accepts only `id` and `timestamp`.

---

## Input builders

Location: [`src/lib/app/schemas/inputs/`](../../src/lib/app/schemas/inputs/)

Each builder corresponds to a PocketBase field type. By default `required: true`; `Bool` is the only exception.

| Builder    | PocketBase field     | Options                                                                      | Reflection in UI                            |
| ---------- | -------------------- | ---------------------------------------------------------------------------- | ------------------------------------------- |
| `Text`     | Plain text           | `required`, `min`, `max` (default 255)                                       | `minlength`, `maxlength`                    |
| `Textarea` | Rich editor          | `required`, `maxSize` (**bytes**, default 1024)                              | —                                           |
| `Email`    | Email                | `required`, `exceptDomains`, `onlyDomains`                                   | —                                           |
| `Url`      | URL                  | `required`, `exceptDomains`, `onlyDomains`                                   | —                                           |
| `Number`   | Number               | `required`, `min`, `max`, `onlyInt`, `decimals`*                             | `min`, `max`, `step`                        |
| `Date`     | DateTime (date only) | `required`, `min`, `max` (`'YYYY-MM-DD'`)                                    | `min`, `max`                                |
| `Datetime` | DateTime             | `required`, `min`, `max` (`'YYYY-MM-DDTHH:mm'`)                              | `min`, `max`                                |
| `Bool`     | Bool                 | `required` (default **false**)                                               | required asterisk                           |
| `Select`   | Select               | `required`, `multiple`, `values`, `maxSelect`                                | option list, `multiple`                     |
| `Relation` | Relation             | `collection`, `required`, `multiple`, `minSelect`, `maxSelect`               | collection, `multiple`                      |
| `File`     | File                 | `required`, `multiple`, `maxSelect`, `maxSize` (bytes per file), `mimeTypes` | `accept`, `maxSize`, `maxCount`, `multiple` |
| `Hidden`   | —                    | `required`, `type: 'id' \| 'text'`                                           | —                                           |

\* `decimals` does not exist in PocketBase; it limits the maximum number of decimal places and sets the UI `step` value (`decimals: 2` → `0.01`).

**Date, Datetime, Url:** a date that cannot be parsed (`2025-02-31`) is an error, not an empty value. Url accepts only `http://` and `https://` addresses (`javascript:`, `data:`, `ftp:` are rejected).

**Invalid text in Number:** For invalid or incomplete text (`123.`, `-`, `1-2`) in a `type="number"` input, the browser reports an empty value. The wrapper does not silently submit 0: a hidden input sends `NaN`, and the schema reports "please enter a valid number". This error is not shown while typing (the next keystroke may make the text valid); it is shown on blur or submit, and clears immediately once the text becomes valid. The decimal separator is handled by the browser (both dot and comma are accepted).

All builders also accept a `message` option, which overrides the "required" error message.

### Metadata (`InputMeta`)

Each builder attaches metadata to the schema via `inputMeta({...})`. Metadata is stored in the `{ slc: InputMeta }` format:

```ts
// src/lib/app/schemas/inputs/meta.ts
export type InputMeta = {
	required: boolean;
	multiple?: boolean;
	min?: number;
	max?: number;
	onlyInt?: boolean;
	decimals?: number;
	minDate?: string;
	maxDate?: string;
	exceptDomains?: string[];
	onlyDomains?: string[];
	minSelect?: number;
	maxSelect?: number;
	maxSize?: number;
	mimeTypes?: string[];
	values?: string[]; // select values
	collection?: string; // relation
};
```

Form wrappers read this metadata to automatically configure the required asterisk, `maxlength`, `min`/`max`, select options, relation collection, and `multiple`. There is no need to repeat these in the page.

### Builder authoring pattern

Builders follow the same pattern: a default value via `v.optional(...)`, then rules via `v.check`, and metadata at the end:

```ts
const _Text = ({ required = true, min = 0, max = 255, message = errorKeys.required }: TextOptions = {}) =>
	v.pipe(
		v.optional(base.text, ''),
		v.check((input) => !required || input !== '', message),
		v.check((input) => input === '' || input.length >= min, errorKeys.minLength),
		v.maxLength(max, errorKeys.maxLength),
		inputMeta({ required, min, max })
	);

export function Text<Key extends string>(key: Key, options: TextOptions = {}) {
	return { [`${key}`]: _Text(options) } as { [P in Key]: ReturnType<typeof _Text> };
}
```

Error messages are **translation keys**, not literal strings (`errorKeys.maxLength` → `'err_max_length'`). See [error messages](#validation-layers-and-error-messages).

`base.ts` contains format checks (allowed characters, email and url format, date parsing). Text (`text`) accepts letters of every language, digits, punctuation and symbols; control characters and invisible format characters are rejected. Length and size limits are specified in builders.

---

## File field and shadow fields

In PocketBase, adding and removing files uses field-name modifiers: `field+` appends, `field-` deletes. To support this in forms, the `File` builder generates **three keys**:

```ts
...input.File('documents', { multiple: true, maxSelect: 3, maxSize: 1024 * 1024, mimeTypes: ['application/pdf'] })
// → documents, documents_Plus, documents_Minus
```

| Key               | Content                                             | Validated constraints                           | Sent to PocketBase                     |
| ----------------- | --------------------------------------------------- | ----------------------------------------------- | -------------------------------------- |
| `documents`       | Remaining saved filenames **plus** newly added ones | `required`, total count (`maxSelect`)           | **not sent** (transform → `undefined`) |
| `documents_Plus`  | Newly selected `File` objects                       | per-file `maxSize`, `mimeTypes`, new file count | `documents+`                           |
| `documents_Minus` | Saved filenames to be deleted                       | —                                               | `documents-`                           |

Key points:

- **The main field is for validation only.** It carries both remaining and new filenames together so total count and requiredness can be validated. Because this list comes from the client, PocketBase performs the authoritative check on the server.
- **Errors appear in one place.** `_Plus` and `_Minus` errors (e.g., `documents_Plus.1: err_mime_type`) are displayed under the main field (`useFormField` → `shadowSuffixes`).
- **Replacement in single-file fields.** Selecting a new file marks the saved file for deletion (`_Minus`) and sends the new file via `_Plus`. In the list, the old file appears struck through with an "Undo" action.
- **Saved and new files are tracked separately.** Inside the component, saved files are stored with a `saved:` prefix and new files with a `new:` prefix. A new file with the same name does not overwrite the saved one.
- **Empty files are ignored.** The empty `File` (name `''`, size 0) submitted by an unselected file input is stripped out.

On the server, these keys are converted to PocketBase format by `toPbPayload` (`_Plus` → `+`, `_Minus` → `-`).

---

## page.remote.ts: server

```ts
import { getRequestEvent, query, form, command, requested } from '$app/server';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { toPbPayload } from '#lib/utils/transform-params-helper.js';
import { requirePermission } from '#lib/server/acl.js';
import { listParamsSchema, oneParamsSchema, createFormSchema, updateFormSchema, deleteParamsSchema } from './page.shared';

const RESOURCE = 'data_table.crud.simple'; // permission resource key (Settings → Access Control → Resources)

export const getList = query(listParamsSchema, async (params) => {
	/* ... */
});
export const getOne = query(oneParamsSchema, async (params) => {
	/* ... */
});

export const createForm = form(createFormSchema, async (params) => {
	await requirePermission(RESOURCE, 'create'); // 🔒
	const { locals } = getRequestEvent();

	const createdResult = await ResultAsync.fromPromise(locals.pb.collection(Collections.DemoCrud).create(toPbPayload(params)), mapUnknownToError);
	if (createdResult.isErr()) {
		throwFormError(createdResult.error, params);
	}

	await requested(getList, 1).refreshAll();
	return createdResult.value;
});

export const updateForm = form(updateFormSchema, async (params) => {
	// ... update(params.id, toPbPayload(params, ['id'])) ...
});

export const deleteRecord = command(deleteParamsSchema, async (params) => {
	// ... delete(params.id); error → throwError ...
});
```

### Helpers

| Helper                           | Location                                                                             | Responsibility                                                                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toPbPayload(params, omit?)`     | [`utils/transform-params-helper.ts`](../../src/lib/utils/transform-params-helper.ts) | Removes keys listed in `omit` (e.g., `'id'`), drops `undefined` values, converts `_Plus` / `_Minus` → `+` / `-`.                                                                                           |
| `throwFormError(err, params)`    | [`server/error.ts`](../../src/lib/server/error.ts)                                   | Maps PocketBase **400** field errors to the corresponding field via `invalid()`. Falls back to `throwError` for other errors.                                                                              |
| `throwError(err)`                | [`server/error.ts`](../../src/lib/server/error.ts)                                   | Throws a SvelteKit `error()`; displayed as a toast on the client.                                                                                                                                          |
| `requireUser()`                  | [`server/acl.ts`](../../src/lib/server/acl.ts)                                       | Session-only check 🔒 (no maintenance or permission check): endpoints not tied to a resource                                                                                                               |
| `requirePermission(key, action)` | [`server/acl.ts`](../../src/lib/server/acl.ts)                                       | Session + permission check 🔒: 403 if unauthorized, 503 during maintenance. Used instead of `requireUser` in remote functions of menu pages (see [d02 Permission system](./d02_layout.md#enforcement-3c)). |

`throwFormError` routes errors as follows:

| PocketBase response                 | Result                                             |
| ----------------------------------- | -------------------------------------------------- |
| 400, field exists in form           | Displayed under the corresponding field            |
| 400, `field+` / `+field` / `field-` | Displayed under the main `field` (file fields)     |
| 400, field not in form              | Written at form level: `field: message`            |
| 400, no field errors                | PocketBase's general message written at form level |
| 403, 404, 500, and others           | `throwError` → toast                               |

### When to use `form` vs `command`?

- **`form`**: When there are user-filled fields (create, update). Validation, field errors, and `enhance` come from here.
- **`command`**: Fieldless, single-parameter operations (delete, mark as read, etc.). Called on the client with `await deleteRecords({ ids }).updates(query)`. For table pages, built-in helpers exist for deletion and cell editing: `dt.createRowDelete`, `dt.createCellEdit` (see [DataTable](./d01_datatable.md)).

To refresh the list, use `requested(getList, 1).refreshAll()` on the server and `.updates(query)` on the client.

---

## +page.svelte: page

### Form and form instance

```svelte
{#if drawerCommand.cmd === 'create'}
	<!-- .for(): drawer gets a clean form instance on every open; instance (values, errors) is cleared on close -->
	{const form = $derived(createForm.for('create'))}
	<DrawerFormContent.Content.Form
		enctype="multipart/form-data"
		schema={createFormSchema}
		{form}
		OnIsChange={(v) => (drawerFormIsChanged = v)}
		{...form.preflight(createFormSchema).enhance(save)}
	>
		{#snippet inputs()}
			{@render recordInputs(form.fields, {})}
		{/snippet}
		{#snippet buttons()}
			<formInput.Button type="submit" label={t('create')} disabled={Boolean(form.pending)} />
		{/snippet}
	</DrawerFormContent.Content.Form>
{:else if drawerCommand.cmd === 'update' && drawerCommand.id}
	{const form = $derived(updateForm.for(drawerCommand.id))}
	<!-- ... same structure; inside inputs: -->
	<!-- <formInput.Hidden field={form.fields.id} value={dbData.id} /> -->
	<!-- {@render recordInputs(form.fields, dbData)} -->
{/if}
```

- **`schema`**: The form context receives the schema so wrappers can read metadata.
- **`preflight(schema)`**: Validates on the client before submission. If invalid, no request is sent.
- **`enctype="multipart/form-data"`**: Required for forms that include file fields.
- **`OnIsChange`**: Reports whether the form has unsaved changes. If there are unsaved changes, closing the drawer asks for confirmation.

### Why is `form.for(key)` required?

`createForm` and `updateForm` are **module-level singletons** in `page.remote.ts`. Entered values, errors, and submission state are stored on those objects. Even after the drawer closes and the form unmounts from the DOM, this state persists and old errors would reappear on the next open.

`form.for(key)` creates a separate instance per key. The instance is disposed when the component using it unmounts from the DOM. As a result:

- The create drawer opens empty and error-free every time.
- Each record has its own update instance; an error on one record never leaks to another.

> **Rule:** Use `form.for(...)` for forms that mount and unmount inside drawers, modals, or lists. It is not needed for a single permanent form on a page.

### Shared input list

Create and update share the same fields. Fields are written once in a snippet:

```svelte
<!-- shared inputs for create and update forms; rules come from the page.shared.ts schema -->
{#snippet recordInputs(fields: typeof createForm.fields, data: Partial<RecordType>)}
	<formInput.Text label="text_required" field={fields.text_required} value={data.text_required} />
	<formInput.Select label="select_optional_multiple" field={fields.select_optional_multiple} value={data.select_optional_multiple} />
	<formInput.Relation label="relation_optional_single" field={fields.relation_optional_single} value={data.relation_optional_single} />
	<formInput.File label="file_optional_multiple" field={fields.file_optional_multiple} value={data.file_optional_multiple} />
	<formInput.Bool label="bool_optional" text="Do Not Disturb" field={fields.bool_optional} value={data.bool_optional} />
	<!-- ... -->
{/snippet}
```

Notice there are no `multiple`, options, `collection`, or `accept` props; they all come from the schema.

### Submission flow (`createFormSave`)

Saving is not written in the page; [`form_inputs/form-save.ts`](../../src/lib/components/ui/form_inputs/form-save.ts) handles it. The returned function is passed directly to `enhance`:

```ts
// Table form in a drawer: refreshes the list, closes the drawer cleanly without confirmation on save
const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
// Persistent form on a page (settings): no drawer, queries to refresh are given explicitly
const save = formInput.createFormSave({ updates: () => [getSettings()], onSuccess: toaster.success, onError: toaster.error });
```

| State                     | Result                                                          |
| ------------------------- | --------------------------------------------------------------- |
| Validation failed         | Field errors under inputs; also `onError(null, 'invalid_data')` |
| Success                   | `drawer?.closeClean()`, `onSuccess('toast_saved_title', …)`     |
| Server error (403, 500 …) | `onError(error)` → toast                                        |

Queries to refresh are provided via `list` (→ `list.updates`) or `updates` (invoked at submission time); `submit().updates(...)` is handled inside the helper. When a custom flow is needed, `enhance(async ({ submit }) => …)` is written directly.

Tests: drawer forms in [`form-inputs.spec.ts`](../../tests/e2e/form-inputs.spec.ts), persistent page form (clean state after save, Reset, persistence) in [`app-settings.spec.ts`](../../tests/e2e/app-settings.spec.ts).

> [!NOTE]
> The server `form` function must return a value on success; see [Rules and pitfalls](#rules-and-pitfalls). This dependency would go away if the Form component owned submission (`onsave` prop, `enhance` inside Form); deferred for now.

---

## Form wrappers (form_inputs)

Location: [`src/lib/components/ui/form_inputs/`](../../src/lib/components/ui/form_inputs/)

There are two layers:

| Layer                | Location                     | Responsibility                                                                                 |
| -------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| **Input components** | `components/ui/inputs/`      | Pure UI: appearance, interaction, `onValueChange`. Form-agnostic.                              |
| **Form wrappers**    | `components/ui/form_inputs/` | Connects the input to a remote form `field`; label, requiredness, and error display (`Field`). |

### `useFormField`

The `useFormField` helper in [`form-field.svelte.ts`](../../src/lib/components/ui/form_inputs/form-field.svelte.ts) handles the common logic for all wrappers:

```ts
const formField = useFormField(() => ({
	name: attributes.name, // field.as(...).name
	issues: field.issues(),
	label: componentLabel,
	shadowSuffixes: ['_Plus', '_Minus'] // File only
}));

formField.key; // schema key ('n:', 'b:' prefix and '[]' stripped)
formField.meta; // InputMeta
formField.required; // meta.required
formField.label; // given label or field name
formField.issues; // translated errors (+ shadow field errors)
formField.write(value, initial); // writes the value to the form and the form context (for isChanged tracking)
formField.validate(initial); // preflight validation (skipped for the initial value)
```

A simple wrapper (Text):

```svelte
<script lang="ts">
	let { label: componentLabel, field, onValueChange: userOnValueChange, ...restProps }: Props = $props();

	let attributes = $derived(field.as('text'));
	const formField = useFormField(() => ({ name: attributes.name, issues: field.issues(), label: componentLabel }));

	const onValueChange = (args: TextValueChangeArgs) => {
		formField.write(args.value, args.initial);
		userOnValueChange?.(args);
		formField.validate(args.initial);
	};
</script>

<Field issues={formField.issues} required={formField.required} label={formField.label} {id}>
	<Text {id} name={attributes.name} minlength={formField.meta.min || undefined} maxlength={formField.meta.max} {onValueChange} {...restProps} />
</Field>
```

### The initial value is not a user change

The error of an empty required field appears once the user changes that field or submits the form, not when the form opens or is reset. While the form is mounted, SvelteKit treats every field written with `field.set()` as changed by the user. Wrappers therefore do not call `field.set()`; they use `formField.write(value, initial)`, which writes the initial value through the form root (`form.fields.set({...})`) and leaves the field unmarked. `formField.validate(initial)` likewise does nothing for an initial value; it validates only if the form has already been submitted or the field has an error (so a re-created field does not keep a stale one).

### Record refresh (`record`)

If an input's `value` changes from outside while the form is open, the input treats it as an edit: the form becomes "changed" and a required field that was cleared shows an error. That is right when code deliberately changes a field (`data.x = …`). It is wrong when the record was read again from the server. For that case, give the Form the record through the `record` prop and let the inputs read their values from the snippet's `record` argument:

```svelte
<Form {schema} {form} record={item} onStaleRecord={(stale) => (outdated = stale)} {...form.preflight(schema).enhance(save)}>
	{#snippet inputs({ record } = {})}
		<formInput.Text field={form.fields.text} value={record?.text} />
	{/snippet}
</Form>
```

- When `record` becomes **a different object** (the record was read again), the inputs are rebuilt and the new values count as initial values: no errors and no "changed" state.
- If the user has unsaved changes, what they typed is not erased. The new record is applied once no changes remain (Reset, undo, save); until then `onStaleRecord(true)` is reported (e.g. for a "This record changed elsewhere" notice).
- Changing a field of the same object in code (`record.x = …`) is an edit: it counts as a change.
- Scenarios: Development → Components → Drawer Form.

### Priority: prop > metadata

Attributes derived from metadata (`maxlength`, `min`, `options`, `collection`, `accept` …) are passed **before** `{...restProps}`. This allows an explicit prop on the page to override the schema metadata.

### `onValueChange` is destructured separately

The user-provided `onValueChange` is destructured out of `restProps` as `userOnValueChange`. Otherwise the spread would overwrite the wrapper's own handler and disconnect the field from the form (`formField.write` would stop running).

### Wrappers with `multiple` (Select, Relation, File)

- The generic type is inferred from `field`: `generics="T extends string | string[] = string"`. `multiple` is not passed on the page.
- `multiple` is read from metadata at runtime.
- The schema key is resolved without knowing `multiple`: the names from `field.as('select')` and `field.as('select multiple')` differ only by `[]`.

---

## Validation layers and error messages

| Layer                | When                                                                  | Where it appears                     |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------ |
| **Client preflight** | On field change and before submit (`preflight`)                       | Under the input, immediately         |
| **Server (valibot)** | When the form reaches the server; even if the client is bypassed      | Under the input                      |
| **PocketBase**       | During persistence (uniqueness, relation existence, total file count) | Under the input via `throwFormError` |

### Translation keys

Messages are not translated on the server: so that a message already on screen switches to the new language without asking the server again, a **key** is sent as the message and translated on the client:

```ts
// schema
v.maxLength(max, errorKeys.maxLength); // 'err_max_length'

// translation (src/lib/app/localization/translations/en.ts)
err_max_length: ('Please enter at most {max} characters.',
	// client (useFormField)
	t(issue.message, metaParams(meta), issue.message));
// → "Please enter at most 100 characters."
```

- Placeholders such as `{min}`, `{max}`, `{maxSelect}` are filled from the field's **metadata**.
- `{maxSizeText}` is added automatically: a human-readable form of `maxSize` ("1 MB").
- `t(key, params, fallback)`: If the key is not found, `fallback` is displayed. This lets non-key messages (such as format errors in `base.ts` or PocketBase's own messages) render as-is.

PocketBase error codes are mapped to keys on the server (`throwFormError`):

| PocketBase code                  | Key                  |
| -------------------------------- | -------------------- |
| `validation_required`            | `err_required`       |
| `validation_not_unique`          | `err_not_unique`     |
| `validation_min_text_constraint` | `err_min_length`     |
| `validation_max_text_constraint` | `err_max_length`     |
| others                           | PocketBase's message |

Errors that do not belong to a specific field are displayed in a red box below the inputs inside the `Form` component.

---

## Adding a new CRUD page

1. **Create the collection in PocketBase** and update types (`src/lib/types/pocketbase-types.ts`).
2. **`page.shared.ts`** — define fields with the same options as in PocketBase:
   ```ts
   export const createFormSchema = v.object({
   	...input.Text('title', { max: 120 }),
   	...input.Number('price', { min: 0, decimals: 2 }),
   	...input.Select('status', { values: ['draft', 'published'] }),
   	...input.File('cover', { required: false, maxSize: 2 * 1024 * 1024, mimeTypes: ['image/png', 'image/jpeg'] })
   });
   export const updateFormSchema = v.object({ ...input.Hidden('id'), ...createFormSchema.entries });
   export const deleteParamsSchema = v.object({ ...input.Hidden('id') });
   ```
3. **`page.remote.ts`** — `getList`, `getOne`, `createForm`, `updateForm`, `deleteRecord`. Call `requirePermission('<resource key>', '<action>')` in each (or `requireUser()` if only a session is required; see [d02](./d02_layout.md#enforcement-3c)), use `toPbPayload` for PocketBase calls, and handle errors with `throwFormError` (form) or `throwError` (query/command). Do not spread client parameters into PocketBase (no `...params.options`); pass filter values using `pb.filter` placeholders.
4. **`+page.svelte`**:
   - One `formInput.X` per field in the `recordInputs` snippet (only `label`, `field`, `value`).
   - `createForm.for('create')` and `updateForm.for(id)` inside the drawer.
   - `const save = formInput.createFormSave({ list, drawer, onSuccess, onError })` and `preflight(schema).enhance(save)`.
5. **Verify:** For each constraint, the client error, the server error when bypassing the client, and the PocketBase error should each appear properly.

---

## Adding a new input type

1. **Input component** — `components/ui/inputs/X.svelte`: pure UI, `value` + `onValueChange({ value, beforeValue, initial })`. Prop types live in `inputs/type.d.ts`.
2. **Builder** — `app/schemas/inputs/x.ts`: PocketBase options, `v.optional` + `v.check` + `inputMeta(...)`. Add any new fields to `InputMeta` and new keys to `errorKeys` if needed; export from `inputs/index.ts`.
3. **Translations** — add new `err_*` keys to `tr.ts` and `en.ts`.
4. **Wrapper** — `components/ui/form_inputs/X.svelte`: wire up with `useFormField`, place metadata attributes before the spread; export from `form_inputs/index.ts`.

---

## Rules and pitfalls

- **Use `v.optional`, not `v.fallback`, for arrays.** `fallback` silently converts invalid values to the default without raising an error; for example, an invalid select value would silently become `[]` and wipe out the record's data.
- **Bool fields must be optional in the schema** (`v.optional(v.boolean(), false)`). An unchecked checkbox submits no value at all; SvelteKit requires this.
- **Also use `v.optional(x, '')` for required fields.** If the key is omitted entirely, valibot returns `err_required` instead of "Invalid type".
- **A builder function can shadow a global name.** Inside the `Number` builder, `Number.isInteger` calls the module's builder instead of the global; use alternatives like `Math.trunc(x) === x`. (The same applies to `Date`.)
- **Remote form field names carry prefixes.** Number fields start with `n:`, bool fields with `b:`, and arrays end with `[]`. Use `useFormField().key` (or `fieldKeyFromName`) to get the schema key.
- **Date values are stored as UTC strings in PocketBase; input and display depend on the field type:**
  - **`Datetime` is an exact instant.** Input values are interpreted in the application timezone (`config.timezone`, e.g. `Europe/Istanbul`) and converted to UTC (`parseDatetimeInputToIso`); on display they are converted back (`formatDatetimeIsoToInput`). The browser's timezone is not used: users in different timezones see the same instant. Conversion (including DST transitions): `src/lib/utils/timezone.ts`.
  - **`Date` is a calendar day.** Stored as UTC midnight (`parseDateInputToIso`: `'2026-05-27'` → `'2026-05-27 00:00:00.000Z'`) and displayed without conversion; the day never shifts in any timezone. In the PocketBase admin panel this value may appear in local time (e.g. 03:00); the stored record is correct.
  - **`min` / `max`** are given in input format (`'YYYY-MM-DD'`, `'YYYY-MM-DDTHH:mm'`). For `Datetime` they are in the application timezone; comparison is performed on UTC ISO strings.
- **`Textarea` limit is in bytes.** Turkish characters take 2 bytes; checking by character count produces wrong results.
- **Use `form.for(key)` for forms that open and close.** Otherwise old values and errors appear on the next open.
- **Server `form` functions used with `formInput.Form` must return a value on success** (e.g., the saved record: `return result.value`). The form resets to a "clean" state when `form.result` changes (`Form.svelte`, `markClean` effect). If the function returns nothing, `form.result` stays `undefined`: on persistent page forms (e.g., settings), "Reset" / "Update" stay enabled after saving, and nothing warns you. Drawer forms are unaffected because they close after saving.
- **Dialog animation is CSS-only; JS never waits for closing.** `dialog.close()` is called immediately and the result resolves right away. The animation runs in the browser via `transition` + `display`/`overlay` (`allow-discrete`) + `@starting-style` ([`mobile-nav.svelte`](../../src/lib/components/layouts/app/mobile-nav.svelte), [`confirm.svelte`](../../src/lib/components/ui/confirm/confirm.svelte), [`base/dialog`](../../src/lib/components/base/dialog/dialog.svelte)). Only unmounting the content or component is deferred until the closing transition finishes (`afterDialogTransitions`). Never use "wait for animation, then close" (`await sleep(…)`): in drawers, a search triggered during that delay left the table stuck on stale data. Drawers only animate on open; because the page unmounts drawer content on close, a closing animation would slide an empty panel.

---

## File map

```text
src/
├── lib/
│   ├── app/
│   │   ├── localization/
│   │   │   ├── localization.svelte.ts      # t(key, params, fallback)
│   │   │   └── translations/{tr,en}.ts     # err_* keys
│   │   └── schemas/
│   │       ├── base.ts                     # format checks (characters, email, url, date)
│   │       └── inputs/
│   │           ├── meta.ts                 # InputMeta, inputMeta(), errorKeys, domainAllowed
│   │           ├── text.ts  textarea.ts  email.ts  url.ts
│   │           ├── number.ts  date.ts  datetime.ts  bool.ts
│   │           ├── select.ts  relation.ts  file.ts  hidden.ts
│   │           └── index.ts
│   ├── components/ui/
│   │   ├── inputs/                         # pure UI input components
│   │   └── form_inputs/
│   │       ├── Form.svelte                 # form + context + form-level errors
│   │       ├── Field.svelte                # label, required asterisk, errors
│   │       ├── context.svelte.ts           # schema, initialData/currentData, isChanged
│   │       ├── form-field.svelte.ts        # useFormField
│   │       └── Text.svelte  Select.svelte  File.svelte  ...
│   ├── server/error.ts                     # throwError, throwFormError
│   └── utils/
│       ├── transform-params-helper.ts      # toPbPayload
│       └── input-helper.ts                 # date conversions, formatBytes
└── routes/(app)/app/data-table/crud/simple/
    ├── page.shared.ts
    ├── page.remote.ts
    └── +page.svelte
```
