# Getting Started: Running Locally

> Guide to cloning the project and running it locally in a few commands. For server deployment, see [`d05_deployment.md`](./d05_deployment.md). For the overall architecture, see [`d00_core.md`](./d00_core.md).

## Table of Contents

- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Preset accounts](#preset-accounts)
- [Environment variables and ports](#environment-variables-and-ports)
- [Common commands](#common-commands)
- [Database schema and migrations](#database-schema-and-migrations)
- [Tests](#tests)
- [Troubleshooting](#troubleshooting)

## Requirements

| Tool    | Version                            | Notes                                                     |
| ------- | ---------------------------------- | --------------------------------------------------------- |
| Node.js | 24 or higher                       | `node -v`. The Docker image also uses Node 24.            |
| npm     | Bundled with Node                  |                                                           |
| Docker  | With Compose v2 (`docker compose`) | PocketBase runs in a Docker container during development. |
| Git     | Any                                |                                                           |

The project is developed and tested on Linux; the same commands should work on macOS and Windows (WSL 2 recommended).

## Quick start

```bash
git clone https://github.com/selcukturan/sveltekitpocketbase.slc.tr.git
cd sveltekitpocketbase.slc.tr
npm install
npm run pb    # starts PocketBase in Docker: http://localhost:8099
npm run dev   # starts the app: http://localhost:5173
```

1. `npm run pb` starts PocketBase in the background. On first boot, the migrations in `.slc-production/pocketbase/pb_migrations` run automatically, creating collections, roles, permissions, application settings, and the [preset accounts](#preset-accounts). Data is stored in `.slc-production/pocketbase/pb_data` (gitignored).
2. `npm run dev` starts the application. Open <http://localhost:5173> in your browser.
3. On the **Login** page, the demo account is prefilled; click **Login** to enter the app.

That's it. PocketBase admin panel: <http://localhost:8099/_/>.

To stop PocketBase:

```bash
docker compose --file ./.slc-development/pocketbase/docker-compose.yml --env-file ./.env.development down
```

## Preset accounts

To make the setup immediately testable, migrations create two accounts:

| Account              | Email              | Password      | Where                                       |
| -------------------- | ------------------ | ------------- | ------------------------------------------- |
| Demo user            | `demo@slc.tr`      | `SLc1234567`  | App login (`demo` role)                     |
| PocketBase superuser | `demoadmin@slc.tr` | `SLc12345678` | PocketBase admin panel (`/_/`), full access |

> [!WARNING]
> These accounts and their passwords are written in a public repository. Use them **only on your local machine**. When moving the setup somewhere others can reach (a server or shared network), **your very first step** must be to change both passwords from the PocketBase admin panel or delete these accounts and create your own. Details: [`d05_deployment.md` — Preset accounts](./d05_deployment.md#preset-accounts-first-steps).
>
> End-to-end tests connect locally to the superuser with this password (`tests/e2e/helpers/pb-admin.ts`). If you change the password locally, update the value in the tests as well.

## Environment variables and ports

Development settings live in [`.env.development`](../../.env.development). These files are tracked in git; **never put secrets (passwords, keys) in them.**

| Variable            | Default                 | Meaning                                                                           |
| ------------------- | ----------------------- | --------------------------------------------------------------------------------- |
| `PORT`              | `5173`                  | `npm run dev` binds to this port (if busy, it fails rather than picking another). |
| `ORIGIN`            | `http://localhost:5173` | Application URL; must match `PORT`.                                               |
| `PB_PORT`           | `8099`                  | `npm run pb` exposes PocketBase on this port.                                     |
| `PB_BACKEND_URL`    | `http://127.0.0.1:8099` | Address the app server uses to connect to PocketBase; must match `PB_PORT`.       |
| `PUBLIC_PB_DEV_URL` | `http://localhost:8099` | PocketBase admin panel link in the user menu.                                     |
| `TZ`                | `Europe/Istanbul`       | Timezone.                                                                         |
| `BODY_SIZE_LIMIT`   | `10485760`              | Request body size limit (bytes; for file uploads).                                |

If you want to run a **second copy** of this project simultaneously on the same machine, change `PORT`, `ORIGIN`, `PB_PORT`, `PB_BACKEND_URL`, and `PUBLIC_PB_DEV_URL` in the second copy's `.env.development` and add something like `PB_DEV_SUFFIX=_second` (keeps Docker container names distinct).

## Common commands

| Command                             | What it does                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                       | Development server.                                                                                                             |
| `npm run pb`                        | Development PocketBase (Docker).                                                                                                |
| `npm run check`                     | Type checking (svelte-check).                                                                                                   |
| `npm run lint`                      | Formatting (Prettier) and code (ESLint) checks.                                                                                 |
| `npm run format`                    | Formats all files with Prettier.                                                                                                |
| `npm run test:e2e`                  | End-to-end tests (see [Tests](#tests)).                                                                                         |
| `npm run pb:typegen`                | Generates TypeScript types from the PocketBase schema (`src/lib/types/pocketbase-types.ts`).                                    |
| `npm run build` / `npm run preview` | Production build and local preview.                                                                                             |
| `npm run slc:production:docker`     | Tests production images locally with Docker Compose (`docker-compose-local.yml`, `.env.local`; app at `http://localhost:5554`). |

## Database schema and migrations

- When you change the schema from the PocketBase admin panel, PocketBase writes the change as a new migration file in `.slc-production/pocketbase/pb_migrations`. Commit these files to git: the server builds the same schema from them.
- While `npm run dev` is running, TypeScript types regenerate automatically whenever the migrations folder changes (`.slc-development/my-vite-plugin`). To regenerate manually, run `npm run pb:typegen`.
- To rebuild the database from scratch, stop PocketBase, delete `pb_data`, and start it again. Because Docker creates the folder as root, deleting it may require `sudo`:

  ```bash
  docker compose --file ./.slc-development/pocketbase/docker-compose.yml --env-file ./.env.development down
  sudo rm -rf .slc-production/pocketbase/pb_data
  npm run pb
  ```

## Tests

End-to-end tests are written with Playwright and run against a real PocketBase instance.

```bash
npx playwright install chromium   # downloads the browser on first run
npm run pb                        # PocketBase must be running
npm run test:e2e                  # starts the dev server automatically if not running
```

Tests run against the development database and clean up the records they create. To run a single test file: `npx playwright test datatable`.

The tests assume a Turkish locale (comma as the decimal separator in number fields, day.month.year in date fields). Chromium takes this from the system language, so `playwright.config.ts` launches the browser with `LANG=tr_TR.UTF-8`; the tests behave the same on a machine whose system language is English (e.g. GitHub Actions).

**GitHub Actions (CI):** `.github/workflows/ci.yml` runs the same steps on a clean machine on every push and pull request: `npm ci`, `npm run check`, `npm run lint`, `npm run build`; then it starts PocketBase with `npm run pb` (migrations install the seed data), runs `npm run test:e2e`, and checks that the `npm run pb:typegen` output matches the committed `src/lib/types/pocketbase-types.ts` (it fails if the schema changed but the types were not regenerated). On a failed run, the Playwright output (screenshots, traces) can be downloaded as a workflow artifact. CI does not block deployment: deployment is handled by the server that receives the push ([Deployment](./d05_deployment.md)).

## Troubleshooting

| Symptom                                                     | Solution                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm install` "Unsupported engine" error                    | Install Node.js 24 or higher.                                                                                                  |
| `npm run dev` "Port 5173 is in use"                         | Stop the process using the port, or change `PORT` and `ORIGIN` in `.env.development`.                                          |
| Connection error on the login page                          | Is PocketBase running? Check `c_pocketbase_slc` with `docker ps`; if not running, run `npm run pb`.                            |
| `npm run pb` "permission denied" (Docker)                   | Your user is not in the `docker` group: run `sudo usermod -aG docker $USER`, then log out and back in.                         |
| Login fails                                                 | The database may have been initialized earlier with different accounts; [reset the database](#database-schema-and-migrations). |
| `npm run pb:typegen` "attempt to write a readonly database" | PocketBase is stopped: Docker creates the database as root, so it cannot be read while stopped. Run `npm run pb` first.        |
| `npm run test:e2e` "Executable doesn't exist"               | Playwright's browser is missing (first run) or outdated (after an update): `npx playwright install chromium`.                  |
