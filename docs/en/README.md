# Documentation Index (English)

Türkçe sürüm: [`../tr/README.md`](../tr/README.md) · Heading anchor map: [`../ANCHORS.md`](../ANCHORS.md)

---

## [`d00_core.md`](./d00_core.md) — Core Concept

Describes the three-file CRUD page architecture (`page.shared.ts`, `page.remote.ts`, `+page.svelte`), Valibot input builders, form wrappers (`form_inputs`), and three-layer validation with translated error messages. Also covers adding new CRUD pages and new input types.

- [Core principles](./d00_core.md#core-principles)
- [Navigation rule and route groups](./d00_core.md#navigation-rule-and-route-groups)
- [Overall flow](./d00_core.md#overall-flow)
- [page.shared.ts: schemas](./d00_core.md#pagesharedts-schemas)
- [Input builders](./d00_core.md#input-builders)
  - [Metadata (`InputMeta`)](./d00_core.md#metadata-inputmeta)
  - [Builder authoring pattern](./d00_core.md#builder-authoring-pattern)
- [File field and shadow fields](./d00_core.md#file-field-and-shadow-fields)
- [page.remote.ts: server](./d00_core.md#pageremotets-server)
  - [Helpers](./d00_core.md#helpers)
  - [When to use `form` vs `command`?](./d00_core.md#when-to-use-form-vs-command)
- [+page.svelte: page](./d00_core.md#pagesvelte-page)
  - [Form and form instance](./d00_core.md#form-and-form-instance)
  - [Why is `form.for(key)` required?](./d00_core.md#why-is-formforkey-required)
  - [Shared input list](./d00_core.md#shared-input-list)
  - [Submission flow (`createFormSave`)](./d00_core.md#submission-flow-createformsave)
- [Form wrappers (form_inputs)](./d00_core.md#form-wrappers-form_inputs)
  - [`useFormField`](./d00_core.md#useformfield)
  - [The initial value is not a user change](./d00_core.md#the-initial-value-is-not-a-user-change)
  - [Record refresh (`record`)](./d00_core.md#record-refresh-record)
  - [Priority: prop > metadata](./d00_core.md#priority-prop--metadata)
  - [`onValueChange` is destructured separately](./d00_core.md#onvaluechange-is-destructured-separately)
  - [Wrappers with `multiple` (Select, Relation, File)](./d00_core.md#wrappers-with-multiple-select-relation-file)
- [Validation layers and error messages](./d00_core.md#validation-layers-and-error-messages)
  - [Translation keys](./d00_core.md#translation-keys)
- [Adding a new CRUD page](./d00_core.md#adding-a-new-crud-page)
- [Adding a new input type](./d00_core.md#adding-a-new-input-type)
- [Rules and pitfalls](./d00_core.md#rules-and-pitfalls)
- [File map](./d00_core.md#file-map)

---

## [`d01_datatable.md`](./d01_datatable.md) — DataTable

Documents the virtual-scrolling (row-recycling) data table component: `createList` (`ListState`), `defineTable`, `defineFilters` / `FilterBar`, columns, props, events, keyboard/mouse navigation, selection, copy/paste, inline cell editing, row deletion, multi-column sorting, footer aggregations, custom snippets, and CSS theme variables.

- [Quick start](./d01_datatable.md#quick-start)
- [Architecture](./d01_datatable.md#architecture)
- [ListState (`createList`)](./d01_datatable.md#liststate-createlist)
- [Table definition (`defineTable`)](./d01_datatable.md#table-definition-definetable)
  - [Columns on the page: `columnsFor<Item>()`](./d01_datatable.md#columns-on-the-page-columnsforitem)
- [Filters (`defineFilters`, `FilterBar`)](./d01_datatable.md#filters-definefilters-filterbar)
- [Columns](./d01_datatable.md#columns)
- [Props](./d01_datatable.md#props)
- [Events](./d01_datatable.md#events)
- [Keyboard and mouse](./d01_datatable.md#keyboard-and-mouse)
  - [Navigation](./d01_datatable.md#navigation)
  - [Selection and clipboard](./d01_datatable.md#selection-and-clipboard)
  - [Editing](./d01_datatable.md#editing)
  - [Header](./d01_datatable.md#header)
- [Row selection](./d01_datatable.md#row-selection)
- [Cell range and multi-selection](./d01_datatable.md#cell-range-and-multi-selection)
- [Copy and paste](./d01_datatable.md#copy-and-paste)
- [Export to Excel (XLSX)](./d01_datatable.md#export-to-excel-xlsx)
- [Cell editing](./d01_datatable.md#cell-editing)
  - [Table side](./d01_datatable.md#table-side)
  - [Page side (recommended pattern)](./d01_datatable.md#page-side-recommended-pattern)
- [Row deletion (`createRowDelete`)](./d01_datatable.md#row-deletion-createrowdelete)
- [Sorting](./d01_datatable.md#sorting)
- [Footer](./d01_datatable.md#footer)
- [Appearance and user settings](./d01_datatable.md#appearance-and-user-settings)
- [Full render control (snippets)](./d01_datatable.md#full-render-control-snippets)
  - [Structure](./d01_datatable.md#structure)
  - [Full example](./d01_datatable.md#full-example)
  - [Per-cell editability (`editable`)](./d01_datatable.md#per-cell-editability-editable)
  - [Tips](./d01_datatable.md#tips)
  - [Other snippets](./d01_datatable.md#other-snippets)
- [External access (`bind:this`)](./d01_datatable.md#external-access-bindthis)
- [Theming (CSS variables)](./d01_datatable.md#theming-css-variables)
- [Critical notes](./d01_datatable.md#critical-notes)
- [Recipes and tips](./d01_datatable.md#recipes-and-tips)
- [Testing](./d01_datatable.md#testing)
- [Demos](./d01_datatable.md#demos)
- [Limits and deliberate choices](./d01_datatable.md#limits-and-deliberate-choices)

---

## [`d02_layout.md`](./d02_layout.md) — Application Layout, Menu, and Permissions

Covers the single-shell layout, responsive screen sizes, database-driven menu tree (`NavTree`), breadcrumbs, Ctrl+K menu search, accessibility patterns, three-layer color system, application settings (`sys_settings`, maintenance mode), and the ACL permission system.

- [Layout](./d02_layout.md#layout)
  - [Screen sizes](./d02_layout.md#screen-sizes)
- [Menu data](./d02_layout.md#menu-data)
- [Active path](./d02_layout.md#active-path)
- [Breadcrumb](./d02_layout.md#breadcrumb)
- [Menu search (Ctrl+K)](./d02_layout.md#menu-search-ctrlk)
- [Menu tree (`NavTree`)](./d02_layout.md#menu-tree-navtree)
- [Hiding and collapsing](./d02_layout.md#hiding-and-collapsing)
- [Adding a new page or module](./d02_layout.md#adding-a-new-page-or-module)
- [Accessibility](./d02_layout.md#accessibility)
- [Color system](./d02_layout.md#color-system)
- [Application settings](./d02_layout.md#application-settings)
- [Permission system](./d02_layout.md#permission-system)
  - [Users and roles](./d02_layout.md#users-and-roles)
  - [Effective permission](./d02_layout.md#effective-permission)
  - [Core functions (`src/lib/app/acl/access.ts`)](./d02_layout.md#core-functions-srclibappaclaccessts)
  - [Initial seed data](./d02_layout.md#initial-seed-data)
  - [Enforcement (3c)](./d02_layout.md#enforcement-3c)
  - [Permissions screen (3d)](./d02_layout.md#permissions-screen-3d)
  - [Resources and actions management (3e)](./d02_layout.md#resources-and-actions-management-3e)
  - [`label` and `search_label` (Turkish search)](./d02_layout.md#label-and-search_label-turkish-search)
  - [Tests](./d02_layout.md#tests)
- [Roadmap](./d02_layout.md#roadmap)

---

## [`d03_toast_tooltip.md`](./d03_toast_tooltip.md) — Toast and Tooltip

Explains the toast notification and tooltip attachment APIs, durations/queuing/deduplication, `popover="manual"` top-layer and modal dialog handling, CSS anchor positioning, `tooltipDelegate`, accessibility, and testing patterns.

- [Toast](./d03_toast_tooltip.md#toast)
  - [Toasters](./d03_toast_tooltip.md#toasters)
  - [API](./d03_toast_tooltip.md#api)
  - [Toast fields](./d03_toast_tooltip.md#toast-fields)
  - [Durations](./d03_toast_tooltip.md#durations)
  - [Visible limit, queue, and deduplication](./d03_toast_tooltip.md#visible-limit-queue-and-deduplication)
  - [Accessibility](./d03_toast_tooltip.md#toast-accessibility)
  - [Top layer and dialogs](./d03_toast_tooltip.md#top-layer-and-dialogs)
  - [Recipes](./d03_toast_tooltip.md#recipes)
  - [Toasts in tests](./d03_toast_tooltip.md#toasts-in-tests)
- [Tooltip](./d03_toast_tooltip.md#tooltip)
  - [Usage](./d03_toast_tooltip.md#usage)
  - [Many elements: `tooltipDelegate`](./d03_toast_tooltip.md#many-elements-tooltipdelegate)
  - [Options](./d03_toast_tooltip.md#options)
  - [Behavior](./d03_toast_tooltip.md#behavior)
  - [Accessibility](./d03_toast_tooltip.md#tooltip-accessibility)
  - [Positioning and top layer](./d03_toast_tooltip.md#positioning-and-top-layer)
  - [When not to use](./d03_toast_tooltip.md#when-not-to-use)

---

## [`d04_getting_started.md`](./d04_getting_started.md) — Getting Started: Running Locally

Cloning and running the project locally: requirements, quick start (`npm install`, `npm run pb`, `npm run dev`), preset demo accounts and warning, environment variables and ports, common commands, migrations, tests, troubleshooting.

- [Requirements](./d04_getting_started.md#requirements)
- [Quick start](./d04_getting_started.md#quick-start)
- [Preset accounts](./d04_getting_started.md#preset-accounts)
- [Environment variables and ports](./d04_getting_started.md#environment-variables-and-ports)
- [Common commands](./d04_getting_started.md#common-commands)
- [Database schema and migrations](./d04_getting_started.md#database-schema-and-migrations)
- [Tests](./d04_getting_started.md#tests)
- [Troubleshooting](./d04_getting_started.md#troubleshooting)

---

## [`d05_deployment.md`](./d05_deployment.md) — Deployment: Server Setup

Deploying to a server: two containers (app and PocketBase), first steps for preset accounts, environment variables, Docker Compose setup, how the live demo is deployed with Coolify and Cloudflare, securing the PocketBase admin panel, security headers (CSP), updates, backups and monitoring, pre-launch checklist.

- [Overview](./d05_deployment.md#overview)
- [Preset accounts: first steps](./d05_deployment.md#preset-accounts-first-steps)
- [Environment variables](./d05_deployment.md#environment-variables)
- [Deploying with Docker Compose](./d05_deployment.md#deploying-with-docker-compose)
- [How we do it: Coolify and Cloudflare](./d05_deployment.md#how-we-do-it-coolify-and-cloudflare)
- [PocketBase admin panel](./d05_deployment.md#pocketbase-admin-panel)
- [Rate limiting](./d05_deployment.md#rate-limiting)
- [Security headers](./d05_deployment.md#security-headers)
- [Updates and migrations](./d05_deployment.md#updates-and-migrations)
- [Backups](./d05_deployment.md#backups)
- [Pre-launch checklist](./d05_deployment.md#pre-launch-checklist)

---

## [`todo.md`](./todo.md) — To-Do

Tracks deferred work, architectural decisions, open questions on permissions and notifications, and optional design/test follow-ups.

- [Decisions](./todo.md#decisions)
- [Permissions](./todo.md#permissions)
  - ["Remove all" in notifications: open questions](./todo.md#remove-all-in-notifications-open-questions)
  - [Real-time propagation of permission changes to open sessions (Phase 4c)](./todo.md#real-time-propagation-of-permission-changes-to-open-sessions-phase-4c)
  - [Other](./todo.md#other)
- [Forms and inputs](./todo.md#forms-and-inputs)
- [DataTable](./todo.md#datatable)
- [Design](./todo.md#design)

---

## By topic

Quick lookup table for frequently searched concepts and identifiers:

| Concept / Identifier                                                        | Document and section                                                                                                                                                                                 |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page.shared.ts` / `page.remote.ts` / `+page.svelte`                        | [`d00_core.md` — Overall flow](./d00_core.md#overall-flow), [Adding a new CRUD page](./d00_core.md#adding-a-new-crud-page)                                                                           |
| Input builders (`Text`, `Number`, `Date`, `Datetime`, `File`…)              | [`d00_core.md` — Input builders](./d00_core.md#input-builders)                                                                                                                                       |
| `InputMeta`, metadata                                                       | [`d00_core.md` — Metadata (`InputMeta`)](./d00_core.md#metadata-inputmeta)                                                                                                                           |
| File field, `_Plus` / `_Minus`, shadow fields                               | [`d00_core.md` — File field and shadow fields](./d00_core.md#file-field-and-shadow-fields)                                                                                                           |
| `toPbPayload`, `throwFormError`, `throwError`                               | [`d00_core.md` — Helpers](./d00_core.md#helpers)                                                                                                                                                     |
| `form` vs `command`                                                         | [`d00_core.md` — When to use `form` vs `command`?](./d00_core.md#when-to-use-form-vs-command)                                                                                                        |
| `form.for(key)`                                                             | [`d00_core.md` — Why is `form.for(key)` required?](./d00_core.md#why-is-formforkey-required)                                                                                                         |
| `createFormSave`                                                            | [`d00_core.md` — Submission flow (`createFormSave`)](./d00_core.md#submission-flow-createformsave)                                                                                                   |
| `useFormField`, `form_inputs`                                               | [`d00_core.md` — Form wrappers (form_inputs)](./d00_core.md#form-wrappers-form_inputs)                                                                                                               |
| Validation layers, `err_*` translation keys                                 | [`d00_core.md` — Validation layers and error messages](./d00_core.md#validation-layers-and-error-messages)                                                                                           |
| Timezone (`config.timezone`, `Date` vs `Datetime`)                          | [`d00_core.md` — Rules and pitfalls](./d00_core.md#rules-and-pitfalls), [`d01_datatable.md` — Columns](./d01_datatable.md#columns)                                                                   |
| `ListState` / `createList`, `updatesWith` (optimistic)                      | [`d01_datatable.md` — ListState (`createList`)](./d01_datatable.md#liststate-createlist)                                                                                                             |
| `defineTable`, `columnsFor<Item>()`, `defaultSort`                          | [`d01_datatable.md` — Table definition (`defineTable`)](./d01_datatable.md#table-definition-definetable)                                                                                             |
| `defineFilters`, `FilterBar`                                                | [`d01_datatable.md` — Filters (`defineFilters`, `FilterBar`)](./d01_datatable.md#filters-definefilters-filterbar)                                                                                    |
| Cell editing (`createCellEdit`, `validateCell`)                             | [`d01_datatable.md` — Cell editing](./d01_datatable.md#cell-editing)                                                                                                                                 |
| Row deletion (`createRowDelete`)                                            | [`d01_datatable.md` — Row deletion (`createRowDelete`)](./d01_datatable.md#row-deletion-createrowdelete)                                                                                             |
| Row selection, cell range, copy/paste                                       | [`d01_datatable.md` — Row selection](./d01_datatable.md#row-selection), [Cell range](./d01_datatable.md#cell-range-and-multi-selection), [Copy and paste](./d01_datatable.md#copy-and-paste)         |
| Multi-sorting (`parseSort`, `isValidSort`)                                  | [`d01_datatable.md` — Sorting](./d01_datatable.md#sorting)                                                                                                                                           |
| Footer aggregations (`sum`, `avg`, `count`, `aggregate`)                    | [`d01_datatable.md` — Footer](./d01_datatable.md#footer)                                                                                                                                             |
| Table snippets (`headerRow`, `dataRow`, `footerRow`, `contextMenu`)         | [`d01_datatable.md` — Full render control (snippets)](./d01_datatable.md#full-render-control-snippets)                                                                                               |
| `table.helpers` (`bind:this`)                                               | [`d01_datatable.md` — External access (`bind:this`)](./d01_datatable.md#external-access-bindthis)                                                                                                    |
| DataTable theme variables (`--dt-*`)                                        | [`d01_datatable.md` — Theming (CSS variables)](./d01_datatable.md#theming-css-variables)                                                                                                             |
| App shell, screen sizes, `Page` template                                    | [`d02_layout.md` — Layout](./d02_layout.md#layout)                                                                                                                                                   |
| Menu data (`acl_resources`), `NavTree`, breadcrumb, Ctrl+K                  | [`d02_layout.md` — Menu data](./d02_layout.md#menu-data), [Breadcrumb](./d02_layout.md#breadcrumb), [Menu search](./d02_layout.md#menu-search-ctrlk), [Menu tree](./d02_layout.md#menu-tree-navtree) |
| Adding a new page / module                                                  | [`d02_layout.md` — Adding a new page or module](./d02_layout.md#adding-a-new-page-or-module)                                                                                                         |
| Color palette, semantic colors, dark theme, high contrast                   | [`d02_layout.md` — Color system](./d02_layout.md#color-system)                                                                                                                                       |
| Application settings (`sys_settings`), lang/theme cookies, maintenance mode | [`d02_layout.md` — Application settings](./d02_layout.md#application-settings)                                                                                                                       |
| `requirePermission`, `getMyAccess`, `can`, `resolvePermissions`             | [`d02_layout.md` — Permission system](./d02_layout.md#permission-system), [Enforcement (3c)](./d02_layout.md#enforcement-3c)                                                                         |
| Permissions matrix (3d), Resources and Actions (3e)                         | [`d02_layout.md` — Permissions screen (3d)](./d02_layout.md#permissions-screen-3d), [Resources and actions management (3e)](./d02_layout.md#resources-and-actions-management-3e)                     |
| `search_label` and Turkish search normalization                             | [`d02_layout.md` — `label` and `search_label` (Turkish search)](./d02_layout.md#label-and-search_label-turkish-search)                                                                               |
| Toast (`createToaster`, `add`, `update`, `promise`, `top-layer`)            | [`d03_toast_tooltip.md` — Toast](./d03_toast_tooltip.md#toast)                                                                                                                                       |
| Tooltip (`tooltip`, `tooltipDelegate`, CSS anchor positioning)              | [`d03_toast_tooltip.md` — Tooltip](./d03_toast_tooltip.md#tooltip)                                                                                                                                   |
| Deferred items (4c), open decisions                                         | [`todo.md` — Decisions](./todo.md#decisions), [Permissions](./todo.md#permissions)                                                                                                                   |
| Setup, `npm run pb`, `npm run dev`, preset accounts, ports                  | [`d04_getting_started.md` — Quick start](./d04_getting_started.md#quick-start), [Preset accounts](./d04_getting_started.md#preset-accounts)                                                          |
| Deployment, Docker Compose, Coolify, `.env.production`, backups             | [`d05_deployment.md` — Preset accounts: first steps](./d05_deployment.md#preset-accounts-first-steps), [Deploying with Docker Compose](./d05_deployment.md#deploying-with-docker-compose)            |
