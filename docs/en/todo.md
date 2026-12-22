# To-Do

Deferred work and open items. Once an item is completed, it is removed from here (its history stays in `CHANGELOG.md` and git). When adding a new item, note **why** it was deferred and **where** changes will be needed.

## Decisions

- **Demo and deployable starter:** this application serves both as a live demo and as a starter template for direct deployments. Decisions must work for both.
- **`.env.*` files stay in git:** they contain no secrets (port, URL, timezone); rule: never put secrets in these files.
- **SSR enabled only on the landing page** (alpha.290, login alpha.335): login (`(auth)`) and the app (`(app)`) render in the browser (`ssr = false`).
- Audit (2026-12-03) Phases 1–4 completed (alpha.285–289); details in the pre-0.2.0 CHANGELOG (`git show 7348b07:CHANGELOG.md`).
- **Versioning:** the first stable release is `0.2.0`; development versions are alphas of the next patch (`0.2.x-alpha.N`). Releases are published via git tags (`v0.2.0`); breaking changes get an upgrade note in CHANGELOG.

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
  - Limitation: users can read their own roles, so role changes arrive live; but if their only active role is deactivated, the read rule closes too and the event does not arrive (caught on tab focus).
  - Test: two browser sessions; superuser adds a `deny` for the target, and on the target's open page the menu link disappears and the page switches to 403 without reloading.

### Other

- **No `getAcl()` cache:** every protected remote call makes 4 reads to PocketBase (shared only within the same request via `server/acl.ts` `WeakMap`). If needed, add a short-lived (e.g. 30 s) per-user cache invalidated on writes from the permissions screen.

## Forms and inputs

- **Form `markClean` effect:** replace the `$effect` (`Form.svelte`) that resets the form to clean after save with an `onsave` event. Current behavior causes no issues; deferred.

## DataTable

- **Occasionally flaky test (under load):** `form-inputs.spec.ts` "all fields are saved…": searching with a text filter in Simple CRUD occasionally returns an unfiltered list (30 rows instead of 1). Seen twice on 2026-11-28; not seen in nine full runs on 2026-12-03. Could be search firing before the filter is applied or a new query displaying the previous query's result; investigate if it recurs.

## Design

- **Color system, optional follow-ups** (as needed; system documented in [d02_layout.md — Color system](./d02_layout.md#color-system)): `forced-colors` (elements conveying meaning by background alone: Bool, selected item, badge), JS-free system theme (`color-scheme: light dark` + tri-state theme button + two `<meta theme-color media>`), fine-tuning values, `--neutral-h`.
