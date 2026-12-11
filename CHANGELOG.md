[🇹🇷 Türkçe](CHANGELOG.tr.md)

# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/). Releases are published via git tags (`v0.2.0`).

The detailed history of pre-`0.2.0` development releases (`0.2.0-alpha.N`) lives in git: `git show 7348b07:CHANGELOG.md`.

## [Unreleased]

Preparation for the first public release (`0.2.0`).

### Added

- **Page structure:** every page consists of three files: `page.shared.ts` (schemas), `page.remote.ts` (server, SvelteKit remote functions: `query`, `form`, `command`), and `+page.svelte` (UI).
- **Route groups:** every route lives in a group: `(site)` landing, `(auth)` login and logout, `(app)` the application, `(public)` public endpoints without UI (`/app-logo`). URLs are unchanged.
- **Validation:** field rules defined in one place (Valibot schema); three layers—client, server, and PocketBase. Errors appear under the relevant field in the active language.
- **Form inputs:** components matching PocketBase field types (Text, Textarea, Email, Url, Number, Date, Datetime, Bool, Select, Relation, File). The form's submit button shows a spinner and is disabled while saving (`form.pending`; `loading` on the base `Button`).
- **Data table (DataTable):** virtual scrolling, multi-column sorting, filters, pagination, column resizing, hiding and freezing, row selection, keyboard navigation, copy/paste, inline cell editing, context menu, and footer aggregations; user preferences persisted in the browser.
- **Permission system:** resources (menu), actions, and role/user-based permissions; menus, buttons, and pages are filtered by permission, and the server verifies every request. PocketBase rules compare the role level (`level`, e.g. admin and above `>= 300`) instead of listing role names. Management screens are built into the app.
- **Users and roles:** screens to manage users (create, assign roles, sign-in switch, set password) and roles. A level ceiling lives in the PocketBase rules: nobody can manage a user or role above their own level or grant a higher role; extra rules prevent locking yourself out. A role's level must be within its type range (admin 300–399…); users and roles are edited only in the drawer, roles are chosen with the record picker (Relation); a user's first and last name are required and the display name (label) is built from them.
- **Notification sender:** `from_label` is written by a PocketBase hook from the sender (`from`) (client values are ignored, also for records created in the admin panel; the sender's email if they have no name); an API rule ensures the sender is the signed-in user.
- **Demo user:** cannot update the application settings or remove all notifications; limited to 5 deletions, 5 sent notifications and 5 form submissions per day (counter kept in the browser).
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
- **Documentation:** Turkish and English technical docs (`docs/tr`, `docs/en`), getting started and deployment guides; in-app **Docs** links matching the selected language and **Code** links pointing to each page's source.
