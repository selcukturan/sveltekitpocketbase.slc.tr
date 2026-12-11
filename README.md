[🇹🇷 Türkçe](README.tr.md)

# SvelteKit + PocketBase Starter Kit

[![CI](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/actions/workflows/ci.yml/badge.svg)](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/actions/workflows/ci.yml)

**A solid foundation for your next web application.** An application starter built with SvelteKit and PocketBase for authenticated admin panels, internal tools, and data-entry apps—ready out of the box with role-based permissions, a data table, forms, and live notifications.

**Live demo:** [slc.web.tr](https://slc.web.tr) (the demo account is prefilled on the login page)

![Application screenshot](docs/images/screenshot.png)

## Features

- **End-to-end type safety:** types flow from a single source between SvelteKit remote functions (`query`, `form`, `command`) and PocketBase collections; PocketBase types are generated from the schema.
- **Simple page structure:** three files per page: `page.shared.ts` (schemas), `page.remote.ts` (server), `+page.svelte` (UI).
- **Three-layer validation:** field rules are written once in a Valibot schema; client, server, and PocketBase errors appear under the relevant field in the active language.
- **Form inputs:** components matching PocketBase field types (Text, Number, Date, Datetime, Bool, Select, Relation, File…).
- **Data table:** virtual scrolling, multi-column sorting, filters, pagination, column resizing/hiding/freezing, selection, keyboard navigation, copy/paste, inline cell editing, and footer aggregations.
- **Permission system:** resources, actions, role- and user-based permissions; menus, buttons, and pages are filtered by permission, and the server verifies every request. Management screens are built into the app.
- **Database-driven menu:** menu tree, breadcrumb, and page search (Ctrl+K).
- **Live notifications:** PocketBase real-time stream and SvelteKit `query.live`.
- **Application settings:** app name, logo, default language and theme, maintenance mode.
- **UI:** Turkish and English; light, dark, and system themes, high contrast; toast, tooltip, confirmation dialog, drawer.
- **Tests:** end-to-end tests with Playwright.
- **Docker deployment:** ready-to-use images and Compose files for the app and PocketBase.

## Quick start

Requirements: Node.js 24+, Docker (Compose v2), Git.

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
npm install
npm run pb    # PocketBase (Docker): http://localhost:8099
npm run dev   # app: http://localhost:5173
```

The demo account is prefilled on the login page. PocketBase admin panel: <http://localhost:8099/_/> (`demoadmin@slc.tr` / `SLc12345678`).

> [!WARNING]
> Setup creates two preset accounts whose **passwords are written in this repository** so you can try the app right away (a demo user and a PocketBase superuser). Use them only on your local machine. When deploying to a server, **your very first step** must be to change their passwords or delete the accounts: [Deployment — Preset accounts](docs/en/d05_deployment.md#preset-accounts-first-steps).

Details (ports, commands, tests, troubleshooting): [Getting Started guide](docs/en/d04_getting_started.md).

## Architecture: PocketBase on the server side

In this project, the browser **never connects to PocketBase directly**; all requests go through the SvelteKit server (Node.js):

- PocketBase runs at an address reachable only by the server (`PB_BACKEND_URL`).
- A **separate PocketBase client is created per request** on the server ([`hooks.server.ts`](src/hooks.server.ts) → [`createPocketBaseInstance`](src/lib/server/pb.ts)); the session is loaded from the request cookie so user sessions never leak across requests.
- The user's real IP address is forwarded to PocketBase (for rate limiting and logs).

This approach differs from using PocketBase directly in the browser and comes with its own trade-offs. See the PocketBase author's discussion on this topic: [JS SSR - issues and recommendations #5313](https://github.com/pocketbase/pocketbase/discussions/5313).

## Tech stack

| Layer                     | Technology                             |
| ------------------------- | -------------------------------------- |
| UI and server             | SvelteKit (remote functions), Svelte 5 |
| Database & authentication | PocketBase                             |
| Validation                | Valibot                                |
| Styling                   | Tailwind CSS                           |
| Testing                   | Playwright                             |
| Deployment                | Docker, Docker Compose                 |

## Documentation

All documentation is available in Turkish and English: [Türkçe fihrist](docs/tr/README.md) · [English index](docs/en/README.md).

| Document                                            | Contents                                                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Getting Started](docs/en/d04_getting_started.md)   | Running locally: requirements, commands, preset accounts, tests, troubleshooting                         |
| [Deployment](docs/en/d05_deployment.md)             | Server setup: Docker Compose, deploying with Coolify and Cloudflare, security steps, backups             |
| [Core Concept](docs/en/d00_core.md)                 | Three-file page structure, input builders, form wrappers, validation & error messages, adding a new page |
| [Data Table](docs/en/d01_datatable.md)              | Table definition, filters, columns, events, keyboard, selection, cell editing, sorting, footer, recipes  |
| [Layout, Menu & Permissions](docs/en/d02_layout.md) | App shell, menu, permission system, color system, application settings                                   |
| [Toast & Tooltip](docs/en/d03_toast_tooltip.md)     | Notification toasts and tooltips: API, accessibility, positioning, recipes                               |
| [To-Do](docs/en/todo.md)                            | Deferred work and open decisions                                                                         |

Release notes: [CHANGELOG.md](CHANGELOG.md). Reporting a security issue: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
