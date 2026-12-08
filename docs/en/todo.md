# To-Do

Deferred work and open items. Once an item is completed, it is removed from here (its history stays in `CHANGELOG.md` and git). When adding a new item, note **why** it was deferred and **where** changes will be needed.

## Decisions

- **Demo and deployable starter:** this application serves both as a live demo and as a starter template for direct deployments. Decisions must work for both.
- **PocketBase port open in production:** kept open for the demo. The admin panel is protected by Cloudflare Access (one-time code to registered email). The app talks to PocketBase over the internal network (`s_pocketbase`); the browser never contacts PocketBase directly (files go through the server, e.g. `/app-logo`).
- **`.env.*` files stay in git:** they contain no secrets (port, URL, timezone); rule: never put secrets in these files.
- **SSR disabled only in the app (`(app)`)** (alpha.290): landing and login pages are server-rendered.
- Audit (2026-12-03) Phases 1–4 completed (alpha.285–289); details in `CHANGELOG.md`.

## Branding and private app

Deferred (2026-12-04); core infrastructure will mature first.

- **Domains (2026-12-08 decision):** public app `slc.web.tr` (`.env.production` `ORIGIN`); `sveltekitpocketbase.tr` → 301 `slc.web.tr` (Cloudflare redirect rule, preserving path and query; no app code); `slcwork.tr` private business app. Still a proposal: product name "SLC Web Applications", `slc.tr` umbrella brand.
- **Versioning:** currently `0.2.0-alpha.x`; first stable release must be `0.2.0` (`0.1.0` would go backwards in semver). Releases are published via git tags (`v0.2.0`); add an "Upgrade notes" section to CHANGELOG.
- **Private repo model (user decision):** the private repo (e.g. `slc-work`) contains the full public repo; public files are never edited directly, and updates are pulled from the `upstream` remote via `.update/update.sh vX.Y.Z` (merge `-X theirs` + overlay/patch + check/build + commit; details in `.update/README.md`). Everything belonging to business logic lives in dedicated folders:
  - `src/routes/(app)/app/slc-work/`
  - `src/lib/slc-work/`
  - PocketBase migrations: new files (timestamps do not collide), collection prefix (e.g. `work_`).
  - `git subtree` was evaluated and rejected: it places public code in a subfolder (`--prefix`) rather than the root, whereas SvelteKit requires `package.json`, `src/routes`, and migrations at the root with `slc-work` folders inside the public tree. Pushing upstream (`subtree push`) is not needed either (public files are untouched). Upstream remote + merge achieves the same thing more simply.
- **Public files that differ in the private repo (2026-12-07: private repo `slcwork.tr` opened; `.update/` lives only there, tracked normally in git; not in the public repo):** defined declaratively rather than manually via `.update/overlay/` (whole files: images, compose) and `.update/patches/` (key-based: `.env*`, JSON/webmanifest, TS objects; including translation files), re-applied on top of upstream after every update. Replaced the earlier `merge=ours`/`rerere` plan. See `.update/README.md` → "Which files?" for the list of managed files.
- **Goal (user decision):** the private app is solely for the user's own business — a way to test the public starter's tools in real work. Dashboard cards (`features.ts`) and the landing page are not customized in the private repo; no extra registration points are **needed**. Small differences like translation files, env, and manifest are handled via `.update/patches`. Because the menu is data-driven (`acl_resources`), business module menus are added via migrations or the permissions UI; untranslated labels are fine.
- **Only remaining item in the public repo:** ~~a short "Set up and update your own app" doc~~ → none: documentation lives in the private repo's `.update/README.md` (initial setup, updates, overlay/patch, `slc-work` folders).
- **Coolify (slcwork.tr, live since 2026-12-07):** separate project, GitHub App for the private repo, separate PocketBase volume, Cloudflare Access (pb.slcwork.tr). Environment variables come solely from `.env.production` (compose `env_file`); do not define variables in Coolify, as an empty Coolify variable overrides the file (e.g., empty `BODY_SIZE_LIMIT` → every POST returns 413). To do: backups (S3) for real data. Pushing to `main` deploys the private repo as well: never push without testing the merge locally.

## Permissions

### "Remove all" in notifications: open questions

- **Current state:** the button appears with `app.notifications.remove_all` permission and the server checks the same permission; uses the browser's `confirm()` dialog and hides visible notifications only for that user (`remove_by+`; records are not deleted).
- **Open questions:** undo ("Removed" view or a brief "Undo" toast); replacing `confirm()` with the app's confirmation dialog (`confirm`, `danger`); whether admins should be able to permanently delete broadcast announcements (empty `to`, PocketBase `deleteRule`); whether unread notifications should also be removed.
- **Where to touch:** `src/lib/remotes/notifications.remote.ts` (`removeAllNotifications`), `Notifications.svelte`, `sys_notification` rules.

### Real-time propagation of permission changes to open sessions (Phase 4c)

- **Status:** security is always up to date (`requirePermission` reads on every request); only the UI (menu, buttons, page guard) keeps the previous permissions until page reload.
- **Plan (discussed 2026-11-28, deferred):**
  - Server: `accessChanges` live query (`query.live`), subscribed under the user's own PocketBase session to `acl_permissions`, `acl_resources`, `acl_actions`, `acl_roles`, and their own `sys_users` record. PocketBase filters events by view rules, so regular users only receive their own, their roles', and Everyone's rows. Debounce events ~300 ms into a single signal.
  - Client: single listener in `app-layout`; triggers `getMyAccess().refresh()` on signal (safe because `.current` is read synchronously). Also refresh once on tab focus.
  - Same rules as the notification stream: close stream on unmount, reconnect every 240 s, exclude the background call from session refresh (`authRefresh.ts`).
  - If access to the current page is revoked, immediately show the 403 view + "Your permissions have been updated" toast.
  - Limitation: because regular users cannot read roles, deactivating a role will not arrive live (caught on tab focus).
  - Test: two browser sessions; superuser adds a `deny` for the target, and on the target's open page the menu link disappears and the page switches to 403 without reloading.

### Other

- **No `getAcl()` cache:** every protected remote call makes 4 reads to PocketBase (shared only within the same request via `server/acl.ts` `WeakMap`). If needed, add a short-lived (e.g. 30 s) per-user cache invalidated on writes from the permissions screen.

## Forms and inputs

- **Form `markClean` effect:** replace the `$effect` (`Form.svelte`) that resets the form to clean after save with an `onsave` event. Current behavior causes no issues; deferred.

## DataTable

- **Occasionally flaky test (under load):** `form-inputs.spec.ts` "all fields are saved…": searching with a text filter in Simple CRUD occasionally returns an unfiltered list (30 rows instead of 1). Seen twice on 2026-11-28; not seen in nine full runs on 2026-12-03. Could be search firing before the filter is applied or a new query displaying the previous query's result; investigate if it recurs.

## Design

- **Color system, optional follow-ups** (as needed; system documented in [d02_layout.md — Color system](./d02_layout.md#color-system)): `forced-colors` (elements conveying meaning by background alone: Bool, selected item, badge), JS-free system theme (`color-scheme: light dark` + tri-state theme button + two `<meta theme-color media>`), fine-tuning values, `--neutral-h`.
