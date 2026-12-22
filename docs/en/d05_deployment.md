# Deployment: Server Setup

> Deploying the application to a server. What is described here is how the live demo ([slc.web.tr](https://slc.web.tr)) is deployed; it is a recommendation, not the only way. For local setup, see [`d04_getting_started.md`](./d04_getting_started.md).

## Table of Contents

- [Overview](#overview)
- [Preset accounts: first steps](#preset-accounts-first-steps)
- [Environment variables](#environment-variables)
- [Deploying with Docker Compose](#deploying-with-docker-compose)
- [How we do it: Coolify and Cloudflare](#how-we-do-it-coolify-and-cloudflare)
- [PocketBase admin panel](#pocketbase-admin-panel)
- [Rate limiting](#rate-limiting)
- [Security headers](#security-headers)
- [Updates and migrations](#updates-and-migrations)
- [Backups](#backups)
- [Pre-launch checklist](#pre-launch-checklist)

## Overview

The application consists of two Docker containers ([`docker-compose-production.yml`](../../docker-compose-production.yml)):

| Service        | Image                                    | Port   | Role                                                                 |
| -------------- | ---------------------------------------- | ------ | -------------------------------------------------------------------- |
| `s_app`        | [`Dockerfile.app`](../../Dockerfile.app) | `5554` | SvelteKit (Node.js) application; users connect only to this service. |
| `s_pocketbase` | [`Dockerfile.pb`](../../Dockerfile.pb)   | `8097` | PocketBase; migrations, hooks, and database (`pb_data` volume).      |

Request flow: **User → Cloudflare → Cloudflare Tunnel or a reverse proxy → `s_app` → `s_pocketbase`**. The browser never connects to PocketBase directly; the app reaches PocketBase over Docker's internal network (`http://s_pocketbase:8097`).

## Preset accounts: first steps

> [!WARNING]
> Migrations create two accounts whose **passwords are written in a public repository** so the setup can be tried right away:
>
> - PocketBase superuser: `demoadmin@slc.tr` (full access in PocketBase)
> - Demo user: `demo@slc.tr` (application login)
>
> The moment the server is exposed to the internet, these accounts are publicly known. **Immediately after deploying, before doing anything else:**
>
> 1. Sign in to the PocketBase admin panel (`/_/`) with the superuser, create your own superuser under system collections → **`_superusers`**, and delete `demoadmin@slc.tr` (or at least change its password).
> 2. In the **`sys_users`** collection, delete `demo@slc.tr` or change its password, and create your own users.
> 3. The login page prefills the demo account credentials (for the live demo). Remove this in your own app: the initial `email` and `password` values and the `login_demo_hint` note in [`src/routes/(auth)/login/+page.svelte`](<../../src/routes/(auth)/login/+page.svelte>).
> 4. Delete the `DEMO_RESET_CRON` line in `.env.production`: it resets live demo data every night (only the demo collection `demo_crud` and notifications of users in the demo role).
> 5. Demo permissions are permissive: **Everyone** is allowed all actions on most resources ([`1757107394_initial_acl.js`](../../.slc-production/pocketbase/pb_migrations/1757107394_initial_acl.js)). Configure your own rules under **Settings → Access Control → Permissions** in the app.

## Environment variables

The **single source of truth** for production settings is [`.env.production`](../../.env.production); the compose file loads it via `env_file`. The file is tracked in git, so **never put secrets in it** (today it contains no secrets: port, URL, timezone).

| Variable          | Value (example)            | Notes                                                                                                                                                                                               |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORIGIN`          | `https://slc.web.tr`       | **Replace with your own domain.** The app's external URL; forms will fail if this is wrong.                                                                                                         |
| `PORT`            | `5554`                     | Application port; must match `Dockerfile.app` and the compose file.                                                                                                                                 |
| `PB_PORT`         | `8097`                     | PocketBase port; must match `Dockerfile.pb` and the compose file.                                                                                                                                   |
| `PB_BACKEND_URL`  | `http://s_pocketbase:8097` | Internal network address the app uses to reach PocketBase.                                                                                                                                          |
| `TZ`              | `Europe/Istanbul`          | Timezone.                                                                                                                                                                                           |
| `BODY_SIZE_LIMIT` | `10485760`                 | Request body size limit (bytes).                                                                                                                                                                    |
| `ADDRESS_HEADER`  | `CF-Connecting-IP`         | Header from which the visitor's IP is read. See [Rate limiting](#rate-limiting).                                                                                                                    |
| `SESSION_COOKIE`  | `slc_sess` (default)       | Name of the session cookie. If multiple apps run on the same host, give each a distinct name (cookies do not distinguish ports). Changing it requires users to sign in once again.                  |
| `DEMO_RESET_CRON` | `0 1 * * *`                | For the live demo only: resets demo data on this schedule (cron format, UTC time) ([d02 — Nightly reset for live demo](./d02_layout.md#initial-seed-data)). **Delete this line in your own setup.** |

`PB_BACKEND_URL` and `SESSION_COOKIE` are read at runtime: they must be passed to the container as environment variables (`env_file` does this), and changing them does not require rebuilding the image. Without `PB_BACKEND_URL` the app does not start.

The compose file deliberately contains no `${...}` placeholders and hardcodes the ports. Reason: platforms like Coolify auto-create an empty UI variable for every `${VAR}`; an empty value overrides the file and causes errors like `Invalid ORIGIN: ''` or `413` on every POST.

## Deploying with Docker Compose

On any Linux server with Docker installed:

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
# Replace ORIGIN in .env.production with your own domain
docker compose -f docker-compose-production.yml up -d --build
```

- The app listens on port `5554`. Place a reverse proxy in front of it for HTTPS (Caddy, Nginx, Traefik) and route your domain to port `5554`.
- PocketBase data persists in `./pocketbase/pb_data` next to the compose file; it is not deleted when containers are rebuilt.
- On first start, migrations run automatically; afterwards, complete the [preset accounts](#preset-accounts-first-steps) steps.

To test the production images locally before pushing to a server: `npm run slc:production:docker` (`docker-compose-local.yml`, `.env.local`; app at <http://localhost:5554>).

## How we do it: Coolify and Cloudflare

The live demo is deployed with [Coolify](https://coolify.io) running on our own server:

1. **New resource in Coolify:** GitHub repository, build pack **Docker Compose**, compose file `docker-compose-production.yml`.
2. **No environment variables defined:** leave Coolify's environment variable screen empty; values come from `.env.production` (see [Environment variables](#environment-variables)).
3. **Domain:** assign the domain to the `s_app` service in Coolify in `http://domain:5554` format (not `https`). Cloudflare provides HTTPS; traffic reaches the server through the tunnel as plain HTTP. `ORIGIN` in `.env.production` is the address the browser sees: `https://domain`.
4. **Persistent data:** PocketBase's `pb_data` folder is mounted as a persistent volume in Coolify so it survives redeployments.
5. **Automatic deployment:** every push to `main` triggers a new deployment. Changes are therefore tested locally first (`npm run check`, `npm run test:e2e`) before pushing.
6. **Cloudflare Tunnel:** the domain's DNS lives on Cloudflare. A Cloudflare tunnel (`cloudflared`) runs on the server, and the tunnel routes the domain to the app on the server at `http://localhost:5554`. Because the tunnel opens its connection outward from the server, no inbound port needs to be opened on the server to reach the app.
7. **Caching disabled:** Cloudflare has a cache rule created from the **Bypass cache for everything** template. Reason: the HTML of the landing and login pages depends on the user's language and theme cookies; if cached, one user's page could be served to another.
8. **Always Use HTTPS enabled:** Cloudflare redirects HTTP requests to HTTPS.

## PocketBase admin panel

PocketBase's admin panel (`/_/`) grants access to the entire database. Options:

- **Keep it closed externally:** remove the `s_pocketbase` port mapping (`8097:8097`) from the compose file; the app already reaches PocketBase over the internal network. Access the panel via SSH tunneling when needed.
- **If exposing it, protect it:** bind the panel to a domain and put an extra authentication layer in front of it (e.g., Cloudflare Access: one-time code sent only to allowed emails).

In either case, change the passwords of the [preset accounts](#preset-accounts-first-steps).

## Rate limiting

PocketBase's rate limiter (**Settings → Application → Rate limiting**) ships with default rules (e.g., `*:auth`: 2 login attempts per 3 seconds) but is disabled by default. Enabling it throttles login attempts; when exceeded, the login form shows "Too many attempts…" ([`login/+page.server.ts`](<../../src/routes/(auth)/login/+page.server.ts>), PocketBase's 429 response).

**Real client IP first:** requests to PocketBase are sent by the SvelteKit server, not the browser. Because PocketBase tracks limits per IP, without configuration all users appear as a single IP (the app server) and share one quota. Therefore, the app forwards the visitor's IP on every request as a single value in the `cf-connecting-ip` header ([`server/pb.ts`](../../src/lib/server/pb.ts)); add this header under **Settings → Application → Trusted proxy** in PocketBase.

The app does not guess the visitor's IP itself; adapter-node is told which header to read via environment variables (`event.getClientAddress()`):

- **Behind Cloudflare** (our setup): `ADDRESS_HEADER=CF-Connecting-IP`. Cloudflare sets this header itself.
- **Behind another proxy** (nginx, Traefik, Caddy): `ADDRESS_HEADER=X-Forwarded-For` and `XFF_DEPTH=1` (the number of proxies in front of you). The list is counted from the right; the leftmost value supplied by the client is never used.
- **No proxy:** omit `ADDRESS_HEADER`; the socket address of the connection is used.

When `ADDRESS_HEADER` is set, `event.getClientAddress()` reads the IP from that header; when unset, it returns the connection's address. Behind a proxy, that address is the proxy's own IP (e.g. `172.18.x.x` on a Docker network): without the variable, all users still count as a single IP. The variable is read from the environment at server startup, not baked into the build.

The header can only be trusted if the app is reachable **exclusively** through that proxy. If the app's port is exposed directly, a client can forge the header and appear as a different IP on every request to bypass the limit. If the expected header is missing from a request, the app sends no IP to PocketBase (that request counts under the app server's IP) and logs a one-time `[pb] Ziyaretçi IP'si okunamadı…` warning on the server—making it obvious if `ADDRESS_HEADER=CF-Connecting-IP` was left in a non-Cloudflare setup.

**PocketBase setup:** enter `CF-Connecting-IP` in **Trusted IP proxy headers**. The **IP priority** option (leftmost vs. rightmost IP) only matters for comma-separated lists like `X-Forwarded-For`; because the app always sends a single IP, it can stay at the default. The **Resolved user IP** box in the same section verifies your configuration: when accessing the panel through Cloudflare, Cloudflare also attaches this header to panel requests, so you should see your own IP there (not a Docker network address). Then check the **Logs** screen to confirm that requests coming from the app (e.g. login) record the visitor's IP.

## Security headers

The app sends security headers on every response; no configuration needed.

- **Content Security Policy (CSP):** [`vite.config.ts`](../../vite.config.ts) → `csp`. Scripts, styles, images, fonts and connections load only from your own origin; the browser never connects to PocketBase, so its address is not needed. SvelteKit adds a per-request nonce to its inline scripts; the theme script in [`app.html`](../../src/app.html) gets it with `nonce="%sveltekit.nonce%"`. Other sites cannot frame the page (`frame-ancestors 'none'`).
- **Others:** [`hooks.server.ts`](../../src/hooks.server.ts): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (camera, microphone and geolocation disabled), and `Strict-Transport-Security` (one year) in production only.
- **Adding external resources:** if you add an analytics script, fonts from a CDN, external images or an embedded video, add its origin to the matching line under `csp.directives` (e.g. `'script-src': ['self', 'https://analytics.example.com']`). A blocked resource shows up in the browser console as a "Content Security Policy" error.
- **Check:** `curl -sI https://your-domain/ | grep -i -E "content-security|strict-transport|x-frame"`. Test: `landing.spec.ts`.

## Updates and migrations

- Pull the new version and rebuild the images (`git pull` + `docker compose ... up -d --build`, or automatically on push in Coolify).
- PocketBase applies new migrations automatically on startup. Schema changes therefore always ship as migration files; do not edit the schema manually from the production admin panel (it will diverge on the next deployment).
- Release notes and upgrade steps: [`CHANGELOG.md`](../../CHANGELOG.md).
- Coming from **0.2.2 or older**, update to 0.2.3 first and start PocketBase once: the 0.2.3 migrations were folded into the `_initial_` setup files in the following version, and those files do not run again on an existing database.
- **How open tabs transition to a new version:** because the app runs in the browser, tabs opened before a release stay on the old code. SvelteKit checks the server version on every remote response, when returning to or focusing the tab, and every five minutes (`vite.config.ts` → `version.pollInterval`). When a new version is detected ([`routes/+layout.svelte`](../../src/routes/+layout.svelte)), a "New version available" toast appears (with a Refresh button) and the next navigation performs a full page reload. The page never reloads on its own so an unfinished form is never lost. If an old tab requests a deleted page chunk, SvelteKit also falls back to a full reload. Version polling is disabled in the dev server; test it with `npm run build` + `vite preview`.
- **Backward-compatible changes:** briefly after a release, old tabs still talk to the new server. Removing or renaming a remote function parameter or a column is done across two releases: add the new one first, then remove the old one once open tabs have moved on.

## Backups

All data (records, uploaded files, settings) lives in `pb_data`. Use PocketBase's built-in backup feature: **Settings → Backups** (scheduled backups, optional S3-compatible storage). Take a manual backup before any major update. Now and then, check that a backup actually works by restoring it on another install.

**Uptime monitoring:** to learn that the site is down before your users do, let a free monitoring service (e.g. UptimeRobot, Better Stack) check the home page every few minutes. The app's own health check uses `/robots.txt`; the login page (`/login`) also talks to PocketBase, so monitoring both is a good idea.

## Pre-launch checklist

- [ ] `ORIGIN` in `.env.production` is set to your own domain.
- [ ] Preset accounts are deleted or their passwords changed; you have your own superuser.
- [ ] Demo credentials are removed from the login page.
- [ ] The `DEMO_RESET_CRON` line in `.env.production` is deleted.
- [ ] The share image (`static/images/og/og-tr.png`, `og-en.png`, 1200×630) is replaced for your own app ([d02 — Application settings](./d02_layout.md#application-settings)).
- [ ] Permissions (**Settings → Access Control → Permissions**) are configured to your own rules.
- [ ] PocketBase admin panel is closed externally or protected.
- [ ] If rate limiting is enabled, `cf-connecting-ip` is configured under **Trusted proxy** (otherwise all users count as a single IP) and `ADDRESS_HEADER` in `.env.production` matches the proxy in front of your app (if not Cloudflare, use `X-Forwarded-For` + `XFF_DEPTH`; if no proxy, remove the line).
- [ ] Backups are enabled.
- [ ] Uptime monitoring is set up.
- [ ] If you added external resources (analytics, CDN), their origins are in the CSP ([Security headers](#security-headers)).
