[🇹🇷 Türkçe](CHANGELOG.tr.md)

# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/). Releases are published via git tags (`v0.2.0`).

The detailed history of pre-`0.2.0` development releases (`0.2.0-alpha.N`) lives in git: `git show 7348b07:CHANGELOG.md`.

## [Unreleased]

## [0.2.5] - 2026-12-23

### Changed

- **The live demo is reset every hour** (previously every night): the demo account is shared, so records, files and notifications left by visitors stay for an hour at most (`.env.production` → `DEMO_RESET_CRON=0 * * * *`). Delete the line in your own setup.
- **The demo note on the login page** also says that data on the live demo is reset every hour.

### Fixed

- **DataTable:** if rows shifted while a new list was loading (e.g. someone else added or deleted a record at that moment), the rows on screen could drift apart from the data held by the table: Enter did not open the editor, and the table saw a different record in the active cell than the one on screen. The displayed data is now derived directly from the query. Test: acl-admin.
- **Tests:** the `Ctrl+V` paste test no longer fails when the save response arrives quickly: the save request is held until the selected range has been checked (datatable).

### Security

- **PocketBase 0.43.3** (from 0.43.1): 0.43.2 closes a vulnerability that in some situations allowed a file of another record to be deleted or overwritten; 0.43.3 fixes creating records with multiple files, which broke in that release ([announcement](https://ganigeorgiev.com/pocketbase/discussions/8384)). **Upgrade:** rebuild the PocketBase image (`npm run pb` in development); doing so as soon as possible is recommended.

## [0.2.4] - 2026-12-22

### Changed

- **Syntax deprecated by Svelte removed** (`npm run check`: 86 warnings → 0). `{@const x = …}` → `{const x = $derived(…)}`, `class:name={condition}` → `class={[…, condition && 'name']}`, and `use:enhance` → `{@attach fromAction(enhance, …)}` in the login form. Behavior and appearance are unchanged.
- **Migrations consolidated into the setup files.** The four additional migrations of 0.2.3 (`1797…`) were folded into the `_initial_` files and deleted; a clean install ends up the same as with 0.2.3. **Upgrade:** installs that have already run 0.2.3 need to do nothing. **If you are on 0.2.2 or older, update to 0.2.3 first and start PocketBase once, then move to this version:** if you skip that step, the permission rule fixes, the notification and file limits and the Drawer Form menu entry of 0.2.3 are never applied to your database (`_initial_` files do not run again on an existing database).

### Fixed

- **Tests:** the test for the Resources page's own record also passes in repositories that add many resources: if the row is off screen, the table is scrolled to it (acl-resources).

## [0.2.3] - 2026-12-22

### Added

- **Data table: option labels.** If a column's `options` are `{ value, label }`, the table cell, the record view (`RecordView`) and Excel export show the label instead of the value (each element of a multiple selection), the same as the editor's dropdown. The shared rule is in `utils/value.ts` (`optionLabel`); a column with `exportValue` writes what it returns. Columns with plain-text options (`options: ['a', 'b']`) are unchanged. The Columns demo labels its operating system and language columns. Test (datatable-export).
- **Form: record refresh (`record`).** When `formInput.Form` receives the record through the `record` prop and the inputs read their values from the snippet's `record` argument, the inputs are rebuilt when the record becomes a different object (read again) and the new values count as initial values: no "This field is required." and no "changed" state. If the user has unsaved changes, what they typed is not erased; the new record is applied once no changes remain (`onStaleRecord`). Changing a field in code still counts as a change. Forms without `record` are unchanged. Docs: d00 [Record refresh](docs/en/d00_core.md#record-refresh-record).
- **Data table: Export to Excel.** A new button in the bottom bar, between the columns and settings buttons, downloads the table's loaded rows and visible columns as `.xlsx`. The file is built in the browser (no server request, no new dependency); numbers, booleans, dates and date-times (in the app's timezone) are real Excel types, and the header is bold, frozen and filtered. On a paginated list only the open page is exported, and the button's tooltip says so. **The button appears in existing tables automatically**; turn it off with `exportable={false}`. The file and sheet name come from the page's menu name (`basit-crud-2026-12-18.xlsx`) or `exportable={{ fileName, sheetName }}`; use `table.helpers.exportXlsx()` for the page's own button and `exportValue` for a column drawn with a snippet. The table's "Copied" notice is now general and also shows export errors. **Upgrade:** the table context's `copyNotice` field is now `notice` (`{ id, title, text, tone }`, `tone: 'warning'` instead of `warning`); `inferType`, formerly exported by `Value.svelte`, now lives in `datatable/utils/value.ts` (with `kindOf` and `isEmpty`). Docs: d01 [Export to Excel](docs/en/d01_datatable.md#export-to-excel-xlsx). Test (datatable-export).
- **Drawer Form test page** (Development → Components → Drawer Form): every form input (Text, Email, Url, Password, Number, Textarea, Date, Datetime, Bool, Select single/multiple, Relation single/multiple, File single/multiple) in a drawer, with eight opening scenarios and two schemas (all optional, all required): opens empty/filled; after opening the data object changes or is cleared; the fields change or are cleared one by one. The form receives the record through `record`: a new data object counts as new initial values (no errors, no change expected), while changing a field in code counts as a change (a cleared field shows an error in the required schema). A status line at the top of the drawer compares the visible error count and the changed state with each scenario's expectation; data that arrives after the form was touched is shown as a "pending record"; there are also buttons to change the data by hand. The form is validated but nothing is written anywhere; relation options are read from the demo collections. The menu resource is in a new migration (`1797587716_dev_drawer_form.js`; existing installs get it when PocketBase restarts). Test (drawer-form).

### Changed

- **Dependencies:** SvelteKit 3.6, Svelte 5.63, Vite 8.4.5, Playwright 1.66.1 and development tools. `npm run check` warns about older Svelte syntax (`{@const}`, `class:`, `use:`); these are not errors. **Upgrade:** run `npx playwright install chromium` before the tests.

### Removed

- **`Head` component** (`#lib/components/templates`): replaced by `TabTitle`. It sets the tab title ("Page - App"); without a title it uses the menu name (the menu, breadcrumb, page title, tab and Excel file name share one name). `Page.Header.Title` now uses it; the seven pages that draw their own title use `<TabTitle title={…} />` instead of `<Head><title>…</title></Head>`. The Simple CRUD tab reads "Simple CRUD - <app name>" (menu name in the active language) instead of "create-read-update-delete - SLC Web Applications". **Upgrade:** `<Head title="…" />` → `<TabTitle title="…" />`, `<Head><title>{x} - {appName()}</title></Head>` → `<TabTitle title={x} />`. Docs: d02 Tab title.

### Fixed

- **Permissions: permissions granted to roles with level 1–299 were not applied.** The permissions screen showed "allowed" but the user got a 403: the `acl_roles` read rule did not let these users read even their own roles. For the same reason, demo roles with level 1–99 were not treated as demo (sending notifications was open, no daily limit). The rule now lets every active user read their own roles as well. **Upgrade:** the new migration `1797897600_acl_roles_own_role.js` is applied when PocketBase restarts. Permissions already granted to these roles take effect at that moment: review the role rows on the Permissions screen. If you changed the `acl_roles` list/view rule by hand, the migration overwrites it; add your conditions again. Test (acl-admin).
- **Data table: a value could be written to the wrong record if the list refreshed while editing.** The editor kept the row's position; when the response to the previous save reordered the rows, the typed value went to whichever record had moved into that position. It now keeps the record's id: when the row moves, the editor, the typed text and the caret move with it; if the record is no longer in the list, editing is cancelled. Test (datatable).
- **Permissions: the level ceiling also applies on the permissions screen.** An admin cannot change the permissions of a role or user above their own level (e.g. cannot block a Super Admin); the screen opens read-only for that subject, and the server and PocketBase reject the change. Test (acl-admin).
- **The Resources page cannot lock itself out:** the `settings.acl.resources` record cannot be deleted or deactivated, and its address and basic actions cannot change. Previously the page closed for every role and could only be restored from the PocketBase dashboard. Test (acl-resources).
- **Application settings:** any active role (including demo) could update `sys_settings` through the PocketBase API; now only admin and above can. Test (app-settings).
- **Notifications:** no more than 10 people could remove a notification and no more than 100 could mark it as read; the limit was raised. Test (notifications-acl).
- **Text fields** accept letters of every language and all punctuation and symbols ("Kâzım", "Sales & Marketing"); only control and invisible characters are rejected. The minimum of 3 characters on Text (Required) is now also checked in the client. Test (form-inputs).
- **Data table:** deleting the last record on the last page no longer leaves an empty page; the table moves to the last valid page. Test (datatable).
- **Upgrade (for the rules above):** the new migration `1797926400_permission_ceiling_and_limits.js` is applied when PocketBase restarts. It overwrites the `acl_permissions` write rules and the `sys_settings` update rule; if you changed them by hand, add your conditions again. The role or user of a permission row can no longer be changed through the API (delete and create it again). If permission to update the settings was granted to a role below 300, that role can no longer save.
- **Tooltip and toast: error when a menu closes with Esc.** When a menu closed with Esc returned focus to its button, the tooltip could not open (`InvalidStateError`) and any toast on screen disappeared. The tooltip now opens after the browser's popover operation has finished, and the toast container retries if it cannot open at that moment. Test (tooltip).
- **Permissions: the menu and permissions stayed stale after saving.** After changing a resource, permission or role, the menu and buttons were drawn with the old permissions until the page was reloaded; they now update in the same response. If you have your own permission screen, call `invalidateAcl()` (`#lib/server/acl.js`) before `getMyAccess().refresh()`. Test (acl-resources).
- **Permissions: the permissions of an action removed from a resource** are now deleted; previously they stayed in the database and silently took effect again when the action was added back. **Upgrade:** rows of actions removed earlier are not cleaned up; if you add such an action back, check the Permissions screen. Test (acl-resources).
- **Permissions: a role or user with a long name could not be granted permissions** (400 when the role, resource and action names together exceeded 200 characters); the permission row's label is now cut. Test (acl-resources).
- **Date and date-time fields:** a value that cannot be parsed (February 31) is an error; previously it counted as empty and silently erased the record's date in an optional field. Test (form-inputs).
- **The URL field** accepts only `http://` and `https://` addresses; `javascript:` and `data:` passed the schema and also bypassed `onlyDomains` (the PocketBase URL field already rejects them). **Upgrade:** if an `input.Url` field of yours holds addresses such as `ftp:`, saving is now rejected; use `input.Text`. Test (form-inputs).
- **Data table: cell editing errors** appear in the selected language. Resources and Actions showed the text `err_required`, and Simple CRUD showed Turkish text in every language. A message in an `edit` schema can be a translation key (`errorKeys`). Simple CRUD's text cells follow the same rules as the form (allowed characters, at most 255). Test (datatable).
- **`PB_BACKEND_URL` and `SESSION_COOKIE` are read at runtime.** They were baked into the build: `npm run slc:production:docker` connected to PocketBase on the wrong port, and changing a value required rebuilding the image. **Upgrade:** if you have your own compose file or server setup, pass `PB_BACKEND_URL` to the app's container as an environment variable; otherwise the app does not start. If you changed `SESSION_COOKIE`, pass it too; otherwise the cookie name becomes `slc_sess` and users have to sign in again. Nothing is needed for the compose files in this repository.
- **Permissions screen:** when the subject was switched during quick edits, a queued change briefly appeared in the new subject's table (it was written to the right subject). Test (acl-admin).
- **Number field:** the `decimals` limit did not apply to very small numbers such as `0.0000001`. Test (form-inputs).
- **Form: Reset could leave the fields empty on a slow device** (with Svelte 5.63). It now always returns to the record's values. Test (form-inputs).
- **Error page** (`+error.svelte`): now has a tab title and a link to the home page. Test (navigation).
- **Users:** the ban on changing your own roles could be bypassed by sending a repeated role id (a role could only be dropped, not gained).
- **Small fixes:** the pending indicator of a notification no longer clears early on back-to-back actions; the old stream of a reconnecting tab closes at once; an interrupted touch ends dragging in the split pane; "Next" is disabled in the simple pagination when there are no records; `min`/`max` in the table footer no longer fails on very long lists.
- **Roles and Resources:** a record opened from a link (`#cmd=update&id=…`) briefly showed "Page not found!" while the list was loading; it now shows the loading indicator. Test (acl-resources).
- **`DrawerFormContent.Content`** is now `<div data-slc-drawer-content>` instead of `<main>`, so the page keeps a single `<main>`. **Upgrade:** if a test or CSS of yours finds the drawer content with the `main` selector, use `[data-slc-drawer-content]`. Test (acl-resources, loading-states).
- **Tooltip:** a tooltip removed by a condition (`{@attach condition && tooltip(…)}`) no longer stays stuck on screen when its element remains on the page. Test (tooltip).
- **Helpers:** `dayRangeUtc` returns `undefined` for a value with a time (not a range with a missing end); `formatBytes` no longer returns broken text for negative, below-one and very large values; `chunkArray` throws on an invalid size (0 caused an infinite loop); a header longer than 32,767 characters is clipped in the Excel export. Test (utils, timezone).
- **Demos:** the row rule check in Simple CRUD (`assertEditable`) sends one request per 50 records instead of one per record; the type options on the Notifications page update when the language changes.
- **Demo file fields are limited.** Simple CRUD and Drawer Form accept only PNG, JPEG, WebP and PDF, up to 1 MB per file; there was no limit, and the demo account could even upload HTML. The rule applies in the form, on the server and in PocketBase (`src/lib/app/demo-data.ts` → `DEMO_FILE`). **Upgrade:** new migration `1797955200_demo_file_limits.js`, applied when PocketBase restarts; files already stored in `demo_crud` are left alone. Test (form-inputs).
- **Simple CRUD: artificial delay removed.** `getList` and `getOne` waited 300 ms on every request; every table demo that uses this list is faster.
- **Focus: after a delete it could land on the next record's "Delete" button.** When the delete finished quickly, the confirm dialog pulled focus back from the table as it was removed after its closing animation. `focustrap` now restores focus only if it is still inside the dialog or nowhere. Test (datatable).
- **Tests:** the menu search tests also pass in repositories that add pages containing "CRUD" or "İzin" (acl-ui, menu-search).

## [0.2.2] - 2026-12-16

### Added

- **Developer tools:** `npm run dev` shows a Vite DevTools button at the bottom left of the page, with Svelte tools inside (components, reactivity, routes). The first time, it asks for the one-time code printed in the terminal. For the button's icons, the CSP allows `api.iconify.design` in development only; nothing is added to the production build. To turn it off: `vite.config.ts` → `devtools` and `svelteDevtools()`.

### Fixed

- **Form inputs:** required fields that open empty (Number, Select, Relation; also File after a reset) no longer show "This field is required." before the user does anything. The error appears once the field changes or the form is submitted. An empty required Select no longer gets `aria-invalid` and a red border on open. **If you have your own form wrapper:** use `formField.write(value, initial)` instead of `formField.track()` + `field.set()`, and `formField.validate(initial)` instead of `formField.validate()` ([d00](docs/en/d00_core.md#useformfield)). Test (form-inputs).
- **Tests:** modules, pages, permissions and an application name (`app_name`) added by apps based on this repository no longer break the permission tests. Structural checks still cover every resource; "Everyone → allowed" and demo access are expected only for the resources in the initial migration (`tests/e2e/helpers/initial-acl.ts`). The `pageExists` test helper recognizes parameterized routes (`[id]`). Each value of a parameterized page may be its own resource (`/app/x/a`, `/app/x/b` for `/app/x/[table]`).
- **Tests:** the date cell tests no longer fail on a fresh install (e.g. CI) when the first row's randomly generated date is empty; they use the first row with a date (datatable).

## [0.2.1] - 2026-12-11

### Added

- **Security headers:** Content Security Policy (CSP; `vite.config.ts`, SvelteKit generates a per-request nonce, also used by the `app.html` theme script; resources only from your own origin, no framing by other sites), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS in production (`hooks.server.ts`). Adding external resources to the CSP: d05. Test (landing).

## [0.2.0] - 2026-12-11

First public release.

### Upgrade notes (from `0.2.0-alpha.N` installs)

Not needed for a fresh install.

- **Session cookie:** renamed from `sess` to `slc_sess` (configurable with `SESSION_COOKIE`). Users sign in again once.
- **Migrations:** consolidated into a single snapshot; development migrations were deleted. Nothing to do on an existing database: applied migrations do not run again and missing files cause no error. Keep any migrations of your own.
- **`.env.production`:** the new `DEMO_RESET_CRON` line is for the live demo; delete it in your own setup (otherwise `demo_crud` and notifications from demo-role users are reset every night).

### Added

- **Page structure:** every page consists of three files: `page.shared.ts` (schemas), `page.remote.ts` (server, SvelteKit remote functions: `query`, `form`, `command`), and `+page.svelte` (UI).
- **Route groups:** every route lives in a group: `(site)` landing, `(auth)` login and logout, `(app)` the application, `(public)` public endpoints without UI (`/app-logo`). URLs are unchanged.
- **Validation:** field rules defined in one place (Valibot schema); three layers—client, server, and PocketBase. Errors appear under the relevant field in the active language.
- **Form inputs:** components matching PocketBase field types (Text, Textarea, Email, Url, Number, Date, Datetime, Bool, Select, Relation, File). The form's submit button shows a spinner and is disabled while saving (`form.pending`; `loading` on the base `Button`).
- **Data table (DataTable):** virtual scrolling, multi-column sorting, filters, pagination, column resizing, hiding and freezing, row selection, keyboard navigation, copy/paste, inline cell editing, context menu, and footer aggregations; user preferences persisted in the browser.
- **Permission system:** resources (menu), actions, and role/user-based permissions; menus, buttons, and pages are filtered by permission, and the server verifies every request. PocketBase rules compare the role level (`level`, e.g. admin and above `>= 300`) instead of listing role names. Management screens are built into the app.
- **Users and roles:** screens to manage users (create, assign roles, sign-in switch, set password) and roles. A level ceiling lives in the PocketBase rules: nobody can manage a user or role above their own level or grant a higher role; extra rules prevent locking yourself out. A role's level must be within its type range (admin 300–399…); users and roles are edited only in the drawer, roles are chosen with the record picker (Relation); a user's first and last name are required and the display name (label) is built from them.
- **Notification sender:** `from_label` is written by a PocketBase hook from the sender (`from`) (client values are ignored, also for records created in the admin panel; the sender's email if they have no name); an API rule ensures the sender is the signed-in user.
- **Demo user:** cannot update the application settings or remove all notifications; limited to 5 deletions, 5 sent notifications and 5 form submissions per day (counter kept in the browser). Cannot write notification title and body text: only selects the type, while content is randomly generated by the server (lorem ipsum); custom title/body sending is disabled for the demo user on the server as well.
- **Nightly reset for live demo:** if `DEMO_RESET_CRON` is defined (`.env.production` in live demo, every night at 01:00 UTC), a PocketBase hook deletes notifications of demo role users and recreates `demo_crud` with 10,000 random records. Remove this line in your own setup.
- **Login and logout:** form actions instead of remote functions (login submits with enhance, the login page uses `ssr = false`; full page load on success; the login form always posts to `/login`, whatever path the address bar shows; a "Too many attempts" message when the PocketBase rate limit is hit); after signing in as another user, the menu and buttons are no longer drawn with the previous user's permissions. The session cookie name is set via `SESSION_COOKIE` (default `slc_sess`; previously a fixed `sess`, so users sign in once more after the change). The session is cleared only when PocketBase rejects the token; a PocketBase outage (down, restarting, 429) no longer logs users out.
- **Back/forward after login and logout:** pages (except `(public)`) are kept out of the browser cache (`no-store`), and a page restored from it is reloaded; after logout, app pages return to login and the landing page shows its logged-out state. Page requests are redirected on the server: a sessionless app page to login, a logged-in login page to the app (the empty shell never flashes).
- **Table deletions:** promise toast; "Deleting…" while the deletion runs, then the same toast turns into the success or error message (if the loading toast was closed, the result shows as a new toast).
- **New version notice:** after a release, open tabs show "A new version is available" (with a Reload button); the next page change is a full page load, so the tab does not keep running old code.
- **Menu:** database-driven; menu tree, breadcrumb, and page search (Ctrl+K).
- **Live notifications:** real-time notifications and read state powered by PocketBase's real-time stream and SvelteKit `query.live`.
- **Application settings:** app name, logo, default language and theme, maintenance mode.
- **UI:** Turkish and English, light/dark/system themes and high contrast, toast and tooltip, confirmation dialog, drawer (native `<dialog>`; animation is CSS-only and closing never waits: the confirmation dialog and dialogs animate on open and close, the drawer on open).
- **Security model:** the browser never connects to PocketBase directly; all requests pass through the SvelteKit server, using a dedicated PocketBase client per request. The visitor's IP (for PocketBase rate limiting) is resolved via the `ADDRESS_HEADER` setting (`CF-Connecting-IP` behind Cloudflare), not from client-supplied headers, and forwarded to PocketBase as a single value.
- **Tests:** end-to-end tests with Playwright (`npm run test:e2e`).
- **Deployment:** Docker images (`Dockerfile.app`, `Dockerfile.pb`) and Docker Compose files.
- **Share preview:** Open Graph and X card tags on the landing page (rendered on the server, absolute URLs) and a 1200×630 share image per language (`static/images/og`). `robots.txt` now allows the landing page (previously everything was disallowed, so X showed no card) and keeps the app and login disallowed. The old `description` in `app.html` was removed (the page rendered two); the landing page title is the app name + "SvelteKit + PocketBase starter".
- **Single snapshot migrations:** schema in `1757071360_initial_snapshot.js`, initial data in `_initial_` files; development-era migrations were deleted. A clean installation sets up the exact same schema and data as before. Databases set up with an earlier alpha release remain unaffected (already applied migrations will not re-run).
- **Dependencies:** PocketBase 0.43.1 (Docker images; PocketBase upgrades the database automatically on startup), SvelteKit 3.5, Svelte 5.60, Vite 8.4, Valibot 1.6, Playwright 1.66, @vitejs/devtools 0.9 and other minor updates; no `npm audit` findings.
- **Docker:** the PocketBase images download the binary for the build architecture (`TARGETARCH`: amd64 or arm64; Apple Silicon and ARM servers). `npm run slc:production:docker` (trying the production images locally) starts PocketBase on the `.env.local` port; before, the image's fixed 8097 clashed with 8098, so the health check never passed and the app did not start.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`): check, lint and build on every push and pull request; PocketBase started in Docker for the end-to-end tests and a check that the generated PocketBase types match the schema. Status badge in the README; up to 3 attempts if the PocketBase download times out. Tests do not depend on the system language: Chromium starts with a Turkish locale (number and date fields).
- **Security policy:** `SECURITY.md` (TR: `SECURITY.tr.md`): supported versions, private vulnerability reporting through GitHub, scope, and no load testing on the live demo.
- **Documentation:** Turkish and English technical docs (`docs/tr`, `docs/en`), getting started and deployment guides; in-app **Docs** links matching the selected language and **Code** links pointing to each page's source.

[Unreleased]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.5...HEAD
[0.2.5]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/selcukturan/sveltekitpocketbase.slc.tr/releases/tag/v0.2.0
