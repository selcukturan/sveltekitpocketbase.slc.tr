# Application Layout, Menu, and Permissions

> **Document date:** 2026-11-27 · **Version:** `v0.2.0-alpha.235` · **Commit:** `0742eb0`
>
> This document describes the application shell, menu tree, and permission system as of this date. To see subsequent changes:
>
> ```bash
> git log --oneline 0742eb0..HEAD -- src/lib/app/acl src/lib/app/menu src/lib/server/acl.ts src/lib/server/routes.ts src/lib/remotes/acl.remote.ts 'src/routes/(app)/app/settings/system' .slc-production/pocketbase src/lib/components/layouts src/lib/components/templates 'src/routes/(app)/+layout.svelte'
> git diff 0742eb0..HEAD -- src/lib/app/menu src/lib/app/acl src/lib/server/acl.ts src/lib/components/layouts
> ```
>
> Detailed history: [`CHANGELOG.md`](../../CHANGELOG.md) · General page architecture: [`d00_core.md`](./d00_core.md) · Table: [`d01_datatable.md`](./d01_datatable.md)

The application uses a single shell: top bar, left module rail, active module's menu tree (resizable/collapsible split pane), and content. The menu lives in the database (`acl_resources`): each user sees only the pages they can access. Records link into a tree via `parent`.

- Menu: [`src/lib/app/menu/`](../../src/lib/app/menu/) (`menu.ts` user menu and titles, `tree.ts` pure helpers)
- Permissions: [`src/lib/app/acl/access.ts`](../../src/lib/app/acl/access.ts) (pure core), [`src/lib/server/acl.ts`](../../src/lib/server/acl.ts) (server), [`src/lib/remotes/acl.remote.ts`](../../src/lib/remotes/acl.remote.ts) (`getMyAccess`)
- Shell: [`src/lib/components/layouts/app/`](../../src/lib/components/layouts/app/)
- Page templates: [`src/lib/components/templates/page/`](../../src/lib/components/templates/page/) (`Page`, `Page.Header`, `Page.Main`, `Page.Footer`)
- Tests: [`menu-tree.spec.ts`](../../tests/e2e/menu-tree.spec.ts) (headless/no-browser), [`navigation.spec.ts`](../../tests/e2e/navigation.spec.ts), permission tests ([below](#tests)) (`npm run test:e2e`)

---

## Table of Contents

- [Layout](#layout)
- [Menu data](#menu-data)
- [Active path](#active-path)
- [Breadcrumb](#breadcrumb)
- [Menu search (Ctrl+K)](#menu-search-ctrlk)
- [Menu tree (`NavTree`)](#menu-tree-navtree)
- [Hiding and collapsing](#hiding-and-collapsing)
- [Adding a new page or module](#adding-a-new-page-or-module)
- [Accessibility](#accessibility)
- [Color system](#color-system)
- [Application settings](#application-settings)
- [Permission system](#permission-system)
- [Roadmap](#roadmap)

---

## Layout

```
┌───────────────────────────── top bar (app-header) ───────────────────────────────┐
├────┬──────────────────────┬──────────────────────────────────────────────────────┤
│rail│ menu tree (NavTree)  │ Data Table › CRUD › Simple CRUD ← breadcrumb         │
│    │  MODULE NAME         │ <main>  ← page: Page                                 │
│    │                      │   Page.Header   (toolbar)                            │
│ ⌂  │  Introduction        │   Page.Main     (scrollable content; <div>)          │
│ ▣  │  ▾ Group             │   Page.Footer                                        │
│ ⚙  │     Page             │   Page.Drawer                                        │
│    │◀ split pane ▶        │                                                      │
└────┴──────────────────────┴──────────────────────────────────────────────────────┘
```

| Region      | File                                 | Notes                                                                                                |
| ----------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Shell       | `layouts/app/view/app-layout.svelte` | Rendered by `(app)/+layout.svelte`. Modules do **not** have separate layout files.                   |
| Top bar     | `layouts/app/app-header.svelte`      | Focus mode, app name, search, refresh, notifications, language, theme, user menu. Not a `<nav>`.     |
| User menu   | `layouts/app/user-menu.svelte`       | Avatar button; profile, messages, settings, help, (in dev) database, version, sign out.              |
| Module rail | `layouts/app/app-sidebar.svelte`     | Root nodes of the menu. `<nav aria-label="Modules">`.                                                |
| Menu tree   | `layouts/app/nav-tree.svelte`        | Subtree of the active module. Left split pane on desktop, overlay panel on tablet, drawer on mobile. |
| Mobile nav  | `layouts/app/mobile-nav.svelte`      | < 640 px: left-sliding drawer (`<dialog>`): modules + selected module's tree.                        |
| Search      | `layouts/app/command-palette.svelte` | "Search" button in the top bar or Ctrl+K / ⌘K. See [Menu search](#menu-search-ctrlk).                |
| Breadcrumb  | `layouts/app/breadcrumb.svelte`      | Above the content area, in the same place on every page. See [Breadcrumb](#breadcrumb).              |
| Content     | `<main>` inside `app-layout`         | The **single** `<main>` on the page. Pages are built with `Page` templates.                          |

- **Module without a submenu** (e.g., home, records): tree and split pane are not rendered; content takes the full area.

### Screen sizes

`global.screen` is measured with Svelte's `MediaQuery` (accurate on the first frame; no window resize listener):

| Screen               | Module rail                        | Menu tree                                                                                         |
| -------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| Desktop (≥ 1024 px)  | Vertical on the left               | Split pane: draggable or keyboard-resizable (150–450 px), collapsible; width and state persisted. |
| Tablet (640–1023 px) | Vertical on the left               | Overlay panel above content; closed by default. Closes on navigation, Esc, or outside click.      |
| Mobile (< 640 px)    | Hidden; **menu** button in top bar | Drawer: modules on top, selected module's tree below.                                             |

- **Mobile drawer:** Tapping a module with a submenu does not navigate; it only reveals that module's tree, then the user picks a page. A module without a submenu (home) opens directly. Native `<dialog>` (`showModal`): focus stays trapped inside, Esc and backdrop tap close it, and closing returns focus to the menu button. Closes on navigation.
- **Page never remounts:** Content always stays in the right pane of the split pane; on mobile and tablet the left pane has zero width. Rotating a phone or resizing the window does not reset page state (e.g., unsaved form input).
- **Top bar** (h-12): on the left, focus mode (menu on mobile) button and app name (≥ 768 px); in the center, search box (icon only on mobile); on the right, Refresh (`refreshAll`: re-fetches page data without a full reload), notification bell (unread badge), language (current language flag, `icons/Flag.svelte` SVG; clicking switches to the other language; accessible name is current language, tooltip is target language), theme, and user menu. Icon buttons share `.slc-icon-button` (`s07_base.css`).
- **Top bar while loading:** The top bar and user menu do not await queries (no `await`, no `<svelte:boundary>`): the query is created once on mount, and button-sized skeletons render until `.current` resolves (refresh, notifications, language: `getMyAccess`; avatar: `getUser`). The rest of the top bar (search, theme, focus mode) is immediately usable.
- **User menu:** Skeleton at the avatar spot until user info arrives (non-blocking; query created once, `.current` read). WAI menu pattern inside `Toggler` (bottom-end): `role="menu"`, items `menuitem`; opening focuses the first item, ↑ ↓ Home End navigate (wrapping), Esc closes and returns focus to the avatar. Profile, Messages, and Help are placeholders for now ("Coming soon" toast). Settings appears only if accessible. Tests: `user-menu.spec.ts`.
- **Welcome dashboard** (`/app`): greeting (time and date computed in the browser), summary (modules, accessible pages, version), featured section cards, and shortcuts. Cards bind by resource key (`data_table.crud.simple`, `data_table.demos.basic`…): URLs come from the database, and cards without permission are hidden. The "Search pages" button opens via `global.openSearch()` (Ctrl+K is not simulated because Vite DevTools also listens in dev). Shared card style `.slc-card` (`s07_base.css`; one step lighter than canvas in dark theme). Test: `acl-ui.spec.ts`.
- **Page template:** `Page` is a `<section>`, `Page.Header` is a `<header>`, `Page.Main` is a `<div>` (scrollable area). Because `<main>` lives in the shell, pages do not render their own `<main>`.
- **Page title:** `<Page.Header.Title />` pulls the title from the menu (the page's resource in the active language; for a section's "Introduction" page whose key ends in `.intro`, the section's name) and sets the browser tab `<title>` ("Page - App") through `<TabTitle>`. Overridable via `title`/`description`; children render as right-aligned actions.
- **Tab title:** pages that draw their own title (such as `Page.Header.Table`) add `<TabTitle />` (`#lib/components/templates`). Without a title the menu name is used (the menu, breadcrumb, page title, tab and Excel file name share one name); `title` and `description` override it.
- **Section index:** `<Page.Main.Index />` lists other pages in the current "Introduction" page's section as cards (from the user's menu, only accessible ones); subgroups render under their own heading linked to the group's "Introduction" page. Grapes, CRUD, Data Table → Demos, Settings, and System intro pages consist solely of these two components.
- **Empty state:** `<Page.Main.Empty />` (defaults to "Coming soon"; `icon`, `title`, `description`, children). `Page.Main.Panel` uses the shared `.slc-card` style; `Page.Footer` uses a bordered bottom bar style.

---

## Menu data

The menu consists of menu resources in the `acl_resources` collection (`module`, `group`, `page`). The shell fetches resources and the user's effective permissions via `getMyAccess()`, then builds the tree with `buildAppMenu(resources, access)`:

| Field (`acl_resources`) | Meaning in menu                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `key`                   | Node id (`data_table.crud.simple`). Used for expanded/collapsed group preferences and title translations.               |
| `parent`                | Parent resource; empty means **module** (shown on the rail, `icon` required).                                           |
| `label`                 | Title. If `menu.<key>` exists in the translation file, it is shown (`menuTitle`); otherwise `label` (UI-added items).   |
| `href`                  | Page URL. Empty on groups and modules with submenus; the rail's module link points to the first accessible page.        |
| `match`                 | `exact` (this path only) or `prefix` (including subpaths: `/app/x/[id]`). Used by page protection.                      |
| `sort`                  | Order among siblings (smaller first). Use spaced values (10, 20…).                                                      |
| `hidden`, `active`      | Hidden pages do not appear in the menu but remain protected; inactive resources do not exist at all (cannot be opened). |

- **Pruning:** Inaccessible pages and headings with no remaining accessible pages underneath are removed from the menu. If a user is granted only a single page in a module, the rail icon navigates straight to that page.
- **Orphans and cycles:** Records whose parent is missing or that form a cycle are unreachable from roots and never enter the tree; the app does not crash.

> [!NOTE]
> Routes are file-based (`src/routes`); the menu only provides links and does not generate routes. [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts) verifies that every resource's `href` maps to a real `+page.svelte`, every module has an icon, and every menu resource has a `menu.<key>` translation in `tr.ts` / `en.ts` (`(group)` folders do not appear in URLs).

---

## Active path

`findActivePath(menu, page.url.pathname)` returns the nodes from the root to the active page: `[module, …, page]`.

- **Matching:** Matches when `href` equals the path or is a path prefix (`/app/data-table` → `/app/data-table/crud`; `/app/data` does not match). Trailing `/` is ignored; hash and query are ignored.
- **Longest `href` wins** (most specific page). On a tie, the deeper node wins: when a module's own URL matches its "Introduction" leaf, the leaf is selected.
- **Subpage not in the menu** (e.g. `/app/data-table/crud/none`): the nearest ancestor menu item is selected.

The first node of the path is the **active module** on the rail; the last node receives `aria-current="page"` in the tree; intermediate groups open by default. Both rail and tree use the same rule.

---

## Breadcrumb

Positioned above the content area in the same spot on every page (just above `<main>`): **Data Table › CRUD › Simple CRUD**.

- **Derived from the page's resource**, not the menu: `resourceTrail(resources, path)` locates the page resource (`findPageResource`) and walks `parent` up to the root. Hidden pages and subpaths (`match: 'prefix'`) still produce the right trail; a menu-based "nearest item" lookup could mistakenly treat a sibling "Introduction" page as a parent.
- **Module** links to the first accessible page just like the rail (`firstHref`; plain text if the module is not in the user's menu). **Group** is plain text (no page). **Last item** is the current page (`aria-current="page"`, not linked).
- **Titles** match the menu: `menu.<key>` translation, falling back to the resource's `label`.
- **Narrow screens** (< 640 px): only the last two items, preceded by `…`.
- Hidden on paths without a resource (403).

---

## Menu search (Ctrl+K)

The **Search** button in the top bar or **Ctrl+K / ⌘K** opens a search dialog; pages filter as you type and Enter opens the selected page.

- **Backed by the user's menu** (`buildAccessMenu` → `menuEntries`): inaccessible pages never appear. Every node with a page is a result (leaf pages and modules without submenus), shown with its title and path ("Permissions — Settings › System").
- **Search** ([`app/menu/search.ts`](../../src/lib/app/menu/search.ts), pure): Turkish normalization (`normalizeStringForTurkishSearch`: "GIRIS" → Giriş, "ogrenci" → Öğrenci). Matches against the active-language title, resource `label`, key, and path; every query word must match. Ranking: title starts with query → a word in title starts with query → contained in title → label / key / path only; ties follow menu order. At most 50 results.
- **Keyboard:** ↑ ↓ and Tab / Shift+Tab (wraps around), Ctrl+Home / Ctrl+End, Enter opens, Esc closes. Tab does not leave the dialog (a native modal `<dialog>` with a single focusable element would otherwise yield Tab to the browser). Focus stays in the search input; the selected result is announced via `aria-activedescendant` (WAI combobox + listbox). Mouse: hover selects, click opens.
- **Dialog** uses native `<dialog>` (`showModal`): focus trap and Esc come from the browser; outside click closes; closing returns focus to the trigger. Surface and backdrop adapt to the theme: in dark mode a border (`--line-strong`) and darker backdrop separate the dialog from the dark page.

> [!NOTE]
> **In the dev server, Vite DevTools intercepts Ctrl+K** (its own command palette, registered at window level before the page). DevTools is absent in production so Ctrl+K works normally. During development, use the "Search" button; tests also open the dialog via the button. DevTools' shortcut can be changed in its settings.

---

## Menu tree (`NavTree`)

```svelte
<NavTree {module} {activeIds} {activeId} expanded={global.menuExpanded} onToggle={global.setExpanded} />
```

| Prop        | Meaning                                                       |
| ----------- | ------------------------------------------------------------- |
| `module`    | Active module node; also shown as the heading above the tree. |
| `activeIds` | IDs of nodes along the active path (for opening groups).      |
| `activeId`  | Active page node (`aria-current="page"`).                     |
| `expanded`  | User's expanded/collapsed groups (`id → boolean`).            |
| `onToggle`  | Group toggled (`global.setExpanded`: persists).               |
| `heading`   | Show module name as heading (default `true`).                 |

- **Unlimited depth**, rendered with a recursive snippet. A group's parent can be a module or another group (a page is always a leaf).
  - **A group directly under a module is a section heading** (bold, small text, chevron on the right); its items sit below without indentation.
  - **A nested group renders like a menu item** (same height and alignment as links, normal weight); chevron on the left in the icon column so the group label aligns with sibling page names.
  - **Children of a nested group** are indented with a left guide line (`.slc-nav-nested`); the line drops from the center of the group's chevron, and each level starts beneath the previous one.
  - **Example:** Development → Tree Example, four levels deep (migration `1757107394_initial_acl.js`; pages `developments/tree/**`, shared component `TreeDemo.svelte`). Test: `menu-tree-deep.spec.ts` (open groups, breadcrumb, alignment and indentation, expand/collapse, section index). The UI is designed for 3–4 levels; deeper trees reduce horizontal space on narrow screens.
- **Whether a group is open:** respects the user's saved preference if set; otherwise top-level groups and groups along the active page's path start open.
- **When a page is selected externally** (search, breadcrumb, card, link), closed groups along its path open and are persisted; the link scrolls into view within the tree (not scrolled if already visible; also works on initial load, mobile nav, and tablet panel). Uses the scroll container's `scrollTop` rather than `scrollIntoView`: Chrome treats an element scrolled via `scrollIntoView` as the starting point for Tab (causing the first Tab to land in the tree instead of "Skip to content"). Runs only when the current page changes, so manually collapsing the current page's group does not reopen it.
- **Preferences persist across module switches and reloads** (`global.menuExpanded`, `localStorage`).

---

## Hiding and collapsing

| Button                        | State                    | Effect                                                                                 |
| ----------------------------- | ------------------------ | -------------------------------------------------------------------------------------- |
| Top bar "Hide / Show Panel"   | `global.hideSidebar`     | **Focus mode:** hides both rail and tree together. Leaves the tree's own state intact. |
| Split pane "Hide / Show Menu" | `global.hidePageSidebar` | Collapses only the tree on desktop. **Persisted** across module switches and reloads.  |
| Tablet "Show / Hide Menu"     | (local)                  | Toggles the overlay panel; not persisted, always starts closed on each page.           |

**Tree width** (desktop) is adjusted via the splitter: drag, or focus the splitter and use arrow keys (10 px, 50 px with Shift), Home/End for min/max. Double-click resets to default (330 px). Stored in `global.treeWidth`.

**Persisted preferences:** `slc:layout` in `localStorage`: `treeWidth`, `hideTree`, `expanded` (open/closed groups). In private browsing or when storage is blocked, preferences last for the session only.

---

## Adding a new page or module

1. **Page:** Create `src/routes/(app)/app/<module>/…/+page.svelte` (using `Page` templates).
2. **Resource:** Settings → Permissions → **Resources** → "Create resource" (or a migration to make it permanent): key, type `Page`, parent (group or module), href, match, sort, actions (at least Access). If a group is needed, create a `Group` without an `href` first and place the page under it. **A page without a resource cannot be opened** (403). An `href` is accepted only when the page file already exists (do step 1 first).
3. **Permission:** Settings → System → **Permissions**: pick Everyone, a role, or a user and grant Access (and other actions) → Allow. By default nobody has access to a new resource (except developer / system).
4. **Title:** Add `menu.<key>` to `tr.ts` and `en.ts` (`en.ts` uses `satisfies` to enforce parity with `tr.ts`). If omitted, the resource's `label` is shown; `acl-data` requires a translation for every resource.
5. **Remote functions:** Start each one with `await requirePermission('<key>', '<action>')`.
6. **PocketBase rules:** Write API rules (list, view, create, update, delete) for the new collection in a migration. Remote-function permissions are the UI and server layer; PocketBase rules are the final layer.
7. **If there is a relation field:** Add the target collection to `RELATION_COLLECTIONS` ([`remotes/relations.remote.ts`](../../src/lib/remotes/relations.remote.ts)); otherwise the record picker cannot search that collection.
8. **Verify:** `npm run check`, `npm run test:e2e` (every resource has a page, every page has a resource, translations exist).

No separate `+layout.svelte` is needed for a module. If a module needs shared data loading, add only `+layout.ts` / `+layout.server.ts`; the shell renders the layout.

---

## Accessibility

- **Single `<main>`**: screen readers' "jump to main content" lands in the right place.
- **Keyboard (Tab and F6)** — [`regions.ts`](../../src/lib/components/layouts/app/regions.ts), test `keyboard-nav.spec.ts`:
  - First Tab hits **"Skip to content"** (fixed position, drops into top-left on focus without pushing content — `.slc-skip-link`); Enter moves focus to content, next Tab focuses its first element. URL (`#`) does not change because the hash is used for drawers.
  - **On route change**, focus moves to content (`<main tabindex="-1">`, no focus ring) so Tab starts in the content rather than the menu. Skipped if focus is already in content, if only hash/query changed, or if a modal is open.
  - **F6 / Shift+F6:** cycles across regions (`data-slc-region`: top bar, rail, menu tree, content). In rail and tree it focuses the current page's link (or the first menu link); in others, the first focusable element. Hidden regions are skipped; inactive when a modal is open. Past the last region, focus yields to the browser (address bar); returning with F6 resumes at the first region (or last if exited via Shift+F6), while mouse return is left untouched.
  - Rail and tree scroll containers have 4 px top padding so the first item's focus ring is never clipped.
  - **No application-wide focus trap** (WCAG 2.1.2): Tab at the end of the page and F6 at the last region yield to the browser. Focus trapping is used only in modal overlays (dialogs, drawers, command palette).
  - No duplicate stops: the rail logo is excluded from Tab order ("Home" on the rail goes to the same place); tables are a single stop (arrows between cells, ↑ to column headers, Tab exits the table — see d01).
- **Named navigation landmarks:** rail is `Modules`, tree is the module name (`Data Table`, `Settings`…), breadcrumb is `Location` (ordered list; WAI breadcrumb pattern). The top bar is not a navigation landmark.
- **Disclosure pattern:** groups are buttons with `aria-expanded`, leaves are links with `aria-current="page"`. Recommended by WAI for site navigation; `role="tree"` is not used (implies arrow-key navigation and behaves inconsistently across screen readers).
- **Toggle buttons** expose state: focus mode `aria-pressed`, tree toggle `aria-expanded`, mobile menu button `aria-haspopup="dialog"`.
- **Splitter** follows the WAI-ARIA "window splitter" pattern: `role="separator"`, named "Menu width", `aria-valuenow/min/max` in pixels; focusable and movable with arrow keys.
- **Mobile drawer** uses native `<dialog>`: focus trap and Esc come from the browser.
- **Menu search** uses native `<dialog>` + WAI combobox/listbox; the "Search" button has `aria-haspopup="dialog"` and `aria-keyshortcuts="Control+K Meta+K"`.

---

## Color system

Three layers; components only use the top layer:

| Layer    | File                           | Content                                                                                                                                          |
| -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Palette  | `src/lib/css/s03_palette.css`  | Raw colors (`oklch`), named by hue: `--palette-orange-500`, `--palette-slate-100`, `--palette-night-200` (dark theme surfaces). Theme-invariant. |
| Semantic | `src/lib/css/s04_semantic.css` | Roles, both themes on a single line: `--bg-canvas: light-dark(light, dark)`. Translucent shades via `color-mix(in oklab, …)`.                    |
| Tailwind | `src/lib/css/s08_theme.css`    | Maps semantic variables to utility classes: `bg-canvas`, `text-fg-muted`, `border-line`, `bg-accent`… Tailwind's built-in palette is disabled.   |

**Theme:** The `.dark` class (`theme-toggle`, `app.html`) only flips `color-scheme`; colors resolve automatically via `light-dark()`. No `dark:` variants or `.dark` rules are written. Setting `color-scheme: dark` on any section switches its subtree to dark theme.

**No color transitions:** CSS transitions on color, background, border, or shadow (`transition-colors`, `transition: background-color …`) are not used; switching themes would animate them from old to new color and flash the screen. Hover colors change immediately. Transitions are used only for position, size, and opacity (`transition-transform`, `transition-opacity`). If a hover needs a delay, put the transition only inside `:hover` with color at `0s` (see the split-pane splitter). Test: `theme.spec.ts` (switching theme starts no color transitions).

**Which token when:**

- Surfaces: `bg-chrome` (top bar, rail, menu tree), `bg-canvas` (content, drawer), `bg-card` (cards, table card), `bg-overlay` (popover, dialog, toast), `bg-input`, `bg-muted` (table header, chip, skeleton), `bg-subtle` (lightly tinted strip: bottom bar, input addon, list area), `bg-sunken` (segmented control track), `bg-inverse` (tooltip), `bg-backdrop` (dialog scrim).
- Text: `text-fg` (primary), `text-fg-muted` (secondary, label), `text-fg-subtle` (low-priority info and icons only), `text-fg-inverse`.
- Borders: `border-line` (default, everywhere), `border-line-strong` (inputs, card frames). Semi-transparent, so they separate cleanly on any surface.
- Interaction: `hover:bg-hover`, `active:bg-active`, selected item `bg-selected` (or `.slc-nav-current`), focus `outline-focus`.
- Intents (`accent`, `danger`, `success`, `warning`, `info`) follow the same pattern: solid `bg-danger text-danger-fg`, soft `bg-danger-soft text-danger-text`, border `border-danger-line`. Brand also adds `accent-hover`, `accent-active`, `accent-soft-hover`, `accent-glow`.
- Intermediate shades via opacity modifier: `bg-danger/20`, `hover:border-fg/30`.
- `Button` colors use intent names too: `accent` (default), `neutral`, `success`, `warning`, `danger`, `info`; `formInput.Button type="submit"` defaults to solid; while saving (`form.pending`) it shows a spinner and disables itself (overridable with `loading`). On the base `Button`, `loading` means a leading spinner (in place of `startIcon`), `disabled` and `aria-busy`.

**High contrast:** When OS "increase contrast" is enabled (`prefers-contrast: more`), the block at the end of s04 darkens secondary text, borders, and focus rings; no per-component work is needed.

**Adding a new role** (e.g., a new surface type): first add the dual-theme variable to s04, then map `--color-<name>` in s08, then add the text/surface pair to `tests/e2e/color-contrast.spec.ts`. Development → Introduction displays all semantic colors (in the active theme) and the palette.

**Tests:** `color-tokens.spec.ts` scans sources (no numbered color classes, legacy variables, `dark:`/`.dark`, direct palette usage, or `srgb` color-mix); `color-contrast.spec.ts` measures WCAG ratios in both themes (primary text 7, text 4.5, secondary and non-text 3); `theme.spec.ts` verifies `color-scheme`.

## Application settings

Settings live in three places depending on their kind:

| Kind                                 | Examples                                    | Storage                                        |
| ------------------------------------ | ------------------------------------------- | ---------------------------------------------- |
| Deployment config                    | version, timezone, secret keys              | `src/lib/app/config.ts`, environment variables |
| Application settings (admin-managed) | name, logo, default lang/theme, maintenance | `sys_settings`                                 |
| User preferences                     | theme, language                             | browser (cookie: `slc_theme`, `slc_lang`)      |

**`sys_settings`:** Single record with fixed id `appsettings0001` (migration `1757107393_initial_settings.js`); the list rule is closed; create, update and delete require admin and above (`level ≥ 300`: even if `settings.system.application` → `update` is granted to a lower role, PocketBase does not save); view is public (name and logo appear on unauthenticated pages). Therefore **never store secrets** in this collection. Each setting is a separate typed column: PocketBase validates it, and `npm run pb:typegen` generates types. Adding a setting: column in a migration, schema in `page.shared.ts`, input on the page, field in `PublicSettings`.

**Reading:** `src/lib/server/settings.ts` → `getAppSettings()` caches in memory (60 s; cleared on update via `invalidateAppSettings()`). The root layout passes it to every page (`page.data.settings`); on the client `src/lib/app/settings.ts` exposes `appName()` (falls back to translation file), `appLogo()` (falls back to default image), `appSettings()`.

**Where applied:**

- Name and logo: top bar, rail, tab title (`Page.Header.Title`), login and landing pages. Logo is served via `/app-logo?v=<updated>` (PocketBase URL is never exposed; `sandbox` CSP for SVG).
- Share preview: the landing page (`(site)/+page.svelte`) renders Open Graph and X card tags on the server (bots do not run JS): title is the app name + `landing_share_title`, description is `landing_subtitle`, image follows the selected language, `static/images/og/og-<lang>.png` (1200×630), and URLs are absolute (`page.url.origin`, `ORIGIN` in production). The image does not come from the application settings: replace these two files in your own app. [`robots.txt`](../../static/robots.txt) allows the landing page (X's card bot respects robots.txt) and disallows `/app`, `/login` and `/logout`. Test: `landing.spec.ts`.
- Language and theme: user preference is stored in cookies (`slc_lang`: `tr`/`en`, `slc_theme`: `light`/`dark`/`system`; [`app/preferences.ts`](../../src/lib/app/preferences.ts)), falling back to application settings defaults. `hooks.server.ts` injects the active value into HTML (`app.html`: `%slc.lang%`, `%slc.theme%`, `%slc.themeClass%`, `window.__slc`) and exposes `page.data.lang`; the landing page (SSR) renders on the server in the preferred language and theme, while login and the app (`ssr = false`) render in the browser with `<html>` language and theme still coming from the server. There is no language flash on full page reload. Because the server cannot know `system` theme, the inline script in `app.html` resolves it before paint. Cookies are written only when the user actively selects a preference (language and theme buttons; 1 year, `SameSite=Lax`, not `httpOnly`). Default language is English (`en`; migration `1757107393_initial_settings.js`, fallback in code is also `en`). Because page HTML varies by cookie, it must not be publicly cached (CDN); pages already return `no-store` (`hooks.server.ts`, excluding `(public)`). Since E2E tests are written against the Turkish UI, test browsers start with `slc_lang=tr` (`tests/e2e/helpers/session.ts`: `NO_SESSION`, `setPreference`; `auth.setup.ts`).
- Maintenance mode: `(app)/+layout.server.ts`; users without update permission on settings (`settings.system.application` → `update`) see the maintenance screen instead of the app. Remote functions also return `503 error_maintenance` via `requirePermission`: even if a page stays open or an endpoint is called directly, operations are blocked. Session-only endpoints (`requireUser`: access info, record picker) and the PocketBase API still operate during maintenance.

**Tests:** `app-settings.spec.ts` (name, default language and theme, maintenance mode, logo, form behavior, PocketBase rule; restores values afterwards).

## Permission system

> Status: **3a** (database), **3b** (pure core), **3c** (enforcement: menu, page guard, `requirePermission`), **3d** (permissions UI), and **3e** (resources & actions UI) are complete.

Permissions for every menu destination and application feature: inherited from roles, with per-user permissions overriding roles. Three collections built on top of existing `acl_roles` and `sys_users.role` (multi-role):

| Collection        | Stores                                                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `acl_actions`     | Action catalog: `access`, `list`, `view`, `create`, `update`, `delete`, `export`… (`key`, `label`, `sort`)                                                                                                |
| `acl_resources`   | Everything grantable: menu (`module` / `group` / `page`) and app features (`feature`, e.g. `app.language`). Menu tree (`parent`), `href`, `match`, `hidden`, `actions` (meaningful actions on this item). |
| `acl_permissions` | One row = resource + action + subject + `effect` (`allow` / `deny`). Subject: `role`, `user`, or **Everyone** when both are empty.                                                                        |

- **No row means unspecified:** no third state is stored; "inherit from role" in the UI simply deletes the row.
- **Unique cell:** unique index on `(resource, action, role, user)`. Deleting a resource, action, role, or user cascades to its permissions.
- **New permission type** (e.g. "can configure") without schema changes: add a record to `acl_actions` and include it in the resource's `actions` list.
- **Role level (`acl_roles.level`):** rules do not list role names, they compare the level. demo 0, user 100, superuser 200, admin 300, superadmin 400, system 500, developer 600; a new role slots in between with a level (e.g. 250) and no rule needs to change. The "active, admin and above" rule: `@request.auth.id != "" && @request.auth.role.status ?= "active" && @request.auth.role.level ?>= 300`.
- **Rules (PocketBase):** read requires an authenticated user with an active role (for permissions: only own rows, own role's rows, and Everyone rows; admin and above see all; for `acl_roles`: everyone reads their own roles, the level 0 demo role and admin and above read all); write requires admin and above (`level ≥ 300`). `sys_users`: everyone sees themselves, admin and above see all users (for per-user grants in the permissions screen).

### Users and roles

Two screens under **Settings › Users and Roles**: **Users** (`sys_users`) and **Roles** (`acl_roles`). There is no inline cell editing: records are edited in the drawer (double-click a row, press Enter, or click the pencil button). User roles are selected via the record picker (Relation); `acl_roles` is in the picker's allowlist (`relations.remote.ts`), with reads governed by PocketBase's list rule. The picker also shows roles above the actor's level; attempting to assign one displays the ceiling error under the Roles field. Field names match PocketBase; `verified` is the login switch (the collection's auth rule is `verified = true`). Write access is for admin and above; Everyone can view the screens, though PocketBase rules restrict regular users to seeing only themselves.

**Level ceiling** (against privilege escalation): nobody can manage a user or role with a level higher than their own, or assign a higher-level role. An admin cannot edit a developer, change their password, delete them, assign the developer role to anyone, or create a role above 300. The ceiling is enforced in PocketBase rules, the server checks the same condition upfront (for clear error messages), and the UI hides the edit and delete buttons on unmanageable rows.

| Rule                                       | Expression                                                                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Target user (`update`, `delete`, `manage`) | `role:length = 0 \|\| @request.auth.role.level >= role.level`                                                                           |
| Assigned roles (`create`, `update`)        | `@request.body.role:isset = false \|\| @request.body.role:length = 0 \|\| @request.auth.role.level >= @request.body.role.level`         |
| Role (`acl_roles`)                         | `@request.auth.role.level >= @request.body.level` (create), `>= level` (update, delete)                                                 |
| Permission row (`acl_permissions`)         | `role = "" \|\| @request.auth.role.level >= role.level`; the same with `user.role.level` for user rows; the subject cannot change later |

- **Comparison without `?`:** when both sides are multi-valued, `>=` means the condition must hold for every pair—**all** of the actor's roles must be greater than or equal to **all** of the target's roles. Using `?>=` would mean "any pair" and leave a hole (an admin could manage someone with roles `{user, developer}`). For someone with multiple roles, their lowest role determines the ceiling: a user holding both `admin` and `user` can only manage up to level 100. PocketBase has no "highest role" operator; this fails safe.
- **Users with no roles:** comparisons over an empty set evaluate to false, so `role:length = 0` is included explicitly.
- **`manageRule`:** runs in addition to create and update rules; allows changing passwords without the old password, as well as changing email and `verified` directly. Uses the same ceiling: an admin cannot change a higher-level user's password. Side effect: when `emailVisibility` is off, only actors passing `manageRule` can see another user's email; unmanageable users appear with an empty email in the list.
- **Level must be within the type's range** (server-side, on form submission): each type is valid from its own base up to one below the next type's base: demo 0–99, user 100–199, superuser 200–299, admin 300–399, superadmin 400–499, system 500–599, developer 600+ (`levelRange`, in the roles screen's `page.shared.ts`). Because type and level change together, they could not be edited inline (only one field changes at a time, so admin → superadmin would be rejected at both steps); that is why editing on the roles screen happens in the drawer. The range is not in PocketBase rules (data consistency rather than authorization; security is enforced by the level ceiling): an out-of-range role entered manually in the admin panel is corrected the first time it is edited in the drawer.
- **Anti-self-lockout** (server-side only): you cannot delete yourself, change your own roles, disable your own login, or change your own password from this screen (which would invalidate your session); you cannot delete, deactivate, or lower the level of your own role. A role that still has users cannot be deleted.
- **Password fields** are submitted as `_password` and `_passwordConfirm`: SvelteKit never sends underscore-prefixed fields back to the client with form values; the server maps them to `password`.

### Effective permission

For each resource + action, evaluated in order: **personal row** (`deny` overrides roles, `allow` grants) → **any active role** `allow` → **Everyone** row → otherwise **denied**. Roles only use `allow`; `deny` exists only at the personal level. An active role with level 500 and above (`system`, `developer`) is allowed everything (prevents self-lockout); the level is checked, not the type (`SUPER_LEVEL`). Without `access`, other actions have no effect. Module and group headings appear only if at least one accessible page exists beneath them.

### Core functions (`src/lib/app/acl/access.ts`)

Pure (no Svelte, PocketBase, or browser dependencies); operates on records read from PocketBase.

| Function                                                           | What it does                                                                                                                                                      |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolvePermissions({ subject, actions, resources, permissions })` | Effective permissions: `{ 'data_table.crud.simple': ['access', 'list', …] }`. JSON-serializable: server computes once and sends to the client.                    |
| `can(access, key, action = 'access')`                              | Checks whether permission exists. Used by both remote functions and UI.                                                                                           |
| `findPageResource(resources, path)`                                | Resource for a path: exact match first (`href = path`, trailing `/` ignored), then longest `match: 'prefix'`. Includes hidden pages; excludes inactive resources. |
| `canAccessPage(resources, access, path)`                           | Whether the page can be opened. **A page with no resource is denied** (strict protection).                                                                        |
| `resourceTrail(resources, path)`                                   | Breadcrumb trail: `[module, …, page]` from page resource to root; `[]` if no resource.                                                                            |
| `buildAccessMenu(resources, access)`                               | User's menu: prunes inaccessible pages and empty headings; excludes hidden items and features. Node id is resource key, title is `label`.                         |

Added to `tree.ts`: `pruneTree(roots, isVisible)` (a node whose own page is hidden but has visible descendants remains as an unlinked heading) and `firstHref(node)` (rail module link: first visible page; if a user only has "Simple CRUD", the Grapes icon goes straight there).

**Strict protection test:** [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts) verifies that every `+page.svelte` under `src/routes/(app)` matches a database resource. For a parameterized page (`/app/x/[table]`), resources for individual values (`/app/x/a`) are enough. Adding a page without registering its resource fails the test.

Why server code instead of PocketBase rules: "personal `deny` overrides role" cannot be expressed reliably in PocketBase's rule syntax (multi-relation conditions cannot bind to the same record). The browser never talks to PocketBase directly (session cookie is `httpOnly`, no PocketBase client in the browser); every request goes through remote functions, so enforcement lives there.

### Initial seed data

[`1757107394_initial_acl.js`](../../.slc-production/pocketbase/pb_migrations/1757107394_initial_acl.js) (all migrations up to and including 0.2.3 were consolidated into initial setup files; schema is in `1757071360_initial_snapshot.js`):

- **Actions:** 7 actions (access, list, view, create, update, delete, export).
- **Resources:** menu tree (modules with submenus and groups have no `href` or actions: the rail link navigates to the first page the user can see) and app features (`app.language`, `app.notifications`, `app.notifications.remove_all`, `app.refresh`, `demo.seed`). Default action on pages and features is `access`; CRUD page has all seven actions; application settings and Permissions have access/view/update; Resources and Actions have access/view/create/update/delete.
- **Permissions:** by default **Everyone → all defined actions of every resource → allow** (demo behavior; to lock down, delete these rows or move them to roles). Exceptions (`RULES`): on permission screens (Permissions, Resources, Actions), Users & Roles, and application settings, Everyone gets only access and view, while write actions belong to Admin and Super Admin roles; `demo.seed` is granted to no one (developer and system roles have full access).
- **Restrictions** (`RULES`; so the demo user cannot perform these): "Remove all" in notifications (`app.notifications.remove_all`) is granted to no one and left to system and developer only (level 500+, allowed everything); updating application settings (`settings.system.application` → `update`) belongs only to Admin and Super Admin roles (access and view remain on Everyone). The UI respects permissions: buttons are hidden or disabled. While maintenance mode is on, the demo user—unable to update settings—sees the maintenance screen.
- **Daily quota for the demo user** ([`app/demo-quota.ts`](../../src/lib/app/demo-quota.ts)): a user with an active role in the demo range (level 0–99, `isDemoUser`) can perform 5 deletes (`createRowDelete`: all tables, one unit per operation), 5 notification sends, and 5 form submissions (`createFormSave({ demoQuota: 'notify' | 'form' })`) per day. Because the demo account is shared across all visitors, the counter lives in the browser (`localStorage` → `slc-demo-quota`, resets at day change): not a security boundary, just a polite limit for the demo. Only successful operations consume quota; once exhausted, requests are not sent and a toast notifies the user. Test: [`demo-quota.spec.ts`](../../tests/e2e/demo-quota.spec.ts).
- **Demo user notifications:** on the Development → Components → Notifications page, the demo user cannot write title and body text; they only select the type, while title and content are randomly generated by the server (lorem ipsum, `randomLoremNotification`: [`app/demo-data.ts`](../../src/lib/app/demo-data.ts)). Reason: since the demo account is shared, custom text would appear in the bell of everyone using the same account. The server also enforces this: sending with custom title/body (`sendToMe`) returns 403 to the demo user, who uses `sendDemo` instead.
- **Nightly reset for live demo** ([`pb_hooks/demo_reset.js`](../../.slc-production/pocketbase/pb_hooks/demo_reset.js)): since the daily quota lives in the browser, items left by visitors are periodically cleaned up: notifications sent by users in the demo role are deleted, and `demo_crud` is wiped (including file attachments) and re-populated with 10,000 random records; all in a single transaction. Runs only when the `DEMO_RESET_CRON` environment variable is defined (cron format, UTC time; in live demo `.env.production` → every night at 01:00 UTC). Not defined in development; remove this line in your own setup ([Deployment — Environment variables](./d05_deployment.md#environment-variables)).

The `sys_users` read rule (admin and above see other users) and other collection rules live in the schema: `1757071360_initial_snapshot.js`.

### Enforcement (3c)

Because the browser never accesses PocketBase directly, **the real enforcement is in remote functions**; the menu, 403 view, and buttons are UI conveniences. There is no extra `+layout.server.ts`.

| Where                   | What                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/acl.ts`         | `getAcl()`: reads actions, resources, permissions, and the user's roles **under the user's own session**, computes with `resolvePermissions`. Runs once per request (multiple checks in the same request share one read). No cache. `invalidateAcl()`: call it after writing permission data and before `getMyAccess().refresh()`; otherwise the response carries the permissions from before the write. |
|                         | `requirePermission(key, action = 'access')`: redirects to login if unauthenticated, returns `503 error_maintenance` during maintenance, and throws `403 error_forbidden` if unauthorized. For session-only endpoints not tied to a resource (access info `getMyAccess`, record picker), use `requireUser()`: skips maintenance and permission checks.                                                    |
| `remotes/acl.remote.ts` | `getMyAccess()`: `{ resources, access }`. Drives the menu, page guard, and buttons.                                                                                                                                                                                                                                                                                                                      |
| `app-layout.svelte`     | Menu via `buildAppMenu`; when `canAccessPage` is false, renders `Forbidden` instead of the page (page component does not mount, its remote functions never run). Pages without a resource also get 403.                                                                                                                                                                                                  |
| Page                    | Hides buttons via `can(getMyAccess().current?.access ?? {}, key, 'create')` (one `await getMyAccess()` in script on initial load). Cached query makes no extra request.                                                                                                                                                                                                                                  |

Simple CRUD example ([`page.remote.ts`](<../../src/routes/(app)/app/data-table/crud/simple/page.remote.ts>)):

```ts
const RESOURCE = 'data_table.crud.simple';

export const getList = query(TABLE.listParamsSchema, async (params) => {
	await requirePermission(RESOURCE, 'list'); // 🔒
	// …
});
```

| Function                    | Action   | When permission is missing on the page                                        |
| --------------------------- | -------- | ----------------------------------------------------------------------------- |
| `getList`                   | `list`   | —                                                                             |
| `getOne`                    | `view`   | No View button. The update drawer also reads the record, so `view` is needed. |
| `createForm`                | `create` | No Create button                                                              |
| `updateForm`, `updateCells` | `update` | No Update button, cells are not editable (`onCellEdit` omitted)               |
| `deleteRecords`             | `delete` | No Delete button, no context menu "Delete", no Delete key                     |

Application settings: `getSettings` → `view`, `updateSettings` → `update` (Update button disabled without permission).

- **While loading:** the `boundary` prop on templates shows a centered spinner on initial load ([`Spinner`](../../src/lib/components/base/spinner/spinner.svelte); appears after a short delay, announces "Loading" to screen readers). Small (`compact`) in drawer headers.
- **When the server rejects** (e.g., permission revoked while the page is open): the `boundary` prop uses the shared [`Boundary`](../../src/lib/components/base/boundary/boundary.svelte) component; the error renders locally (e.g., inside the drawer) with "Retry" instead of crashing to the root error page. Remote errors arrive in the boundary as `App.Error` (`{ status, message, … }`).
- **`getMyAccess` is read synchronously:** one `await getMyAccess()` in the script (so the page does not render before permissions are known), then `$derived(getMyAccess().current…)`. Do not write `$derived(await getMyAccess())`: permission-mutating commands refresh `getMyAccess` in the same response; re-running an async derivation on each refresh caused out-of-order updates to drop the table update (permission matrix) arriving in the same response (leaving stale values on screen, especially when row count changed or under load).
- **`await` order:** code after `await` in a component script runs outside component context (`getContext`, `createToaster`, `afterNavigate` throw). Put `await getMyAccess()` after those calls, at the **end** of the script.
- **When permissions change:** in an open session, the menu and buttons stay as-is until page reload; server checks always read fresh data on every request.
- **Login and logout are full page reloads:** when the user changes, the previous user's in-browser permission queries do not linger (see [Navigation rule and route groups](./d00_core.md#navigation-rule-and-route-groups)).

### Permissions screen (3d)

Settings → Permissions → **Permissions** ([`permissions/`](<../../src/routes/(app)/app/settings/acl/permissions/>)). Built with our own components: subject picker `inputs/Select`, matrix `DataTable`.

- **Subject (Select):** "Everyone", "Role: …", "User: …". Value is `everyone` / `role:<id>` / `user:<id>`, acting as the matrix query filter (`list.filter.subject` → `list.search()`).
- **Matrix (DataTable):** row = resource (tree order, indented; app features at the bottom tagged "feature"), column = action. Columns are generated at runtime from `acl_actions` (`act_<key>`). Cells for actions not defined on a resource are blank and non-editable (`DataCell editable={false}`; skipped on paste).
- **Cell = subject's own row:** ✓ Allow, ✕ Deny, blank = unspecified. Blank cells show the effective result dimmed (✓ allowed from elsewhere, · denied): **preview**, computed on the server via `resolvePermissions` (for a user: their roles + Everyone; for a role: that role + Everyone). Roles with level 500 and above (`system`, `developer`) display an "allowed everything" note.
- **Editing:** uses the table's built-in editor. Enter or double-click opens the dropdown (`options`): Allow / Deny for users, Allow only for roles and Everyone; "—" clears to unspecified. Enter saves.
- **Bulk (copy/paste):** Ctrl+C copies raw cell values (`allow` / `deny` / blank); Ctrl+V writes to the selected range (single value fills the range, block starts at top-left). Saved in a single request. Invalid text and `deny` on roles/Everyone are rejected by `validateCell` with a count reported.
- **Optimistic and sequential:** the new value appears immediately; the server returns the refreshed matrix (with updated effective previews) in the same response. Saves run **sequentially** (preventing rapid edits on the same cell from landing out of order); the subject is captured at edit time.
- **Table settings** are enabled (`persist="acl-permissions"`): widths, borders, density; "Reset to defaults" resets widths.
- **View-only:** without `update` permission (e.g., demo), the editor does not open. By PocketBase rules, non-admins only see their own rows, their roles' rows, and Everyone rows.

| Remote function         | Action   | What it does                                                                                                                                                                                                                                                                                                             |
| ----------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getPermissionSubjects` | `view`   | Subject picker and columns: actions, roles, users, `canEdit`.                                                                                                                                                                                                                                                            |
| `getPermissionMatrix`   | `view`   | DataTable data (`createList`, unpaginated array): per row, resource, depth, defined actions, cells, effective permissions.                                                                                                                                                                                               |
| `setPermissions`        | `update` | Cells (single edit or paste): creates, updates, or deletes rows (`effect: null`). Action must be defined on the resource; `deny` only on users. The subject cannot be above your own level (the screen opens read-only). Uses PocketBase **batch** API (chunks of 50, atomic per chunk). Refreshes both matrix and menu. |

> [!NOTE]
> Parallel individual `create` requests hit PocketBase JS SDK's auto-cancellation (same URL → same request key; only the last one succeeds). Use the batch API (or `requestKey: null`) for bulk writes.

**Application features:** in the top bar, Refresh `app.refresh`, notifications `app.notifications`, language `app.language`; in the notification panel, "Remove all" is hidden without `app.notifications.remove_all`. "Remove all" is also enforced on the server (`removeAllNotifications` → `requirePermission`); so are the notification stream and commands (`app.notifications`); Refresh and language are UI-only. All except `app.notifications.remove_all` are seeded with Everyone → access in `1757107394_initial_acl.js`.

### Resources and actions management (3e)

Settings → Permissions → **Resources** ([`resources/`](<../../src/routes/(app)/app/settings/acl/resources/>)) and **Actions** ([`actions/`](<../../src/routes/(app)/app/settings/acl/actions/>)): separate pages, each with a DataTable. Action options in the resource form come from Resources' own query (`getActionOptions`, gated by Resources → view).

- **Resources:** in menu tree order, indented with icons. Inline editable: label, icon (from list), href, match, sort, active, hidden (href editable only on pages and modules; match only when href is set). Opening a row (double-click, Enter, or pencil) opens the drawer form: parent (modules and groups), actions (multi-select), and other fields. **Key and type are set only on creation**; code references keys directly (`requirePermission('data_table.crud.simple')`).
- **Actions** (separate page, resource `settings.acl.actions`): label and sort editable inline; "Usage" shows how many resources reference the action. New actions via "Create action" (key: lowercase letters, digits, `_`).
- **Write access** only for users with `create` / `update` / `delete` permissions (Admin and Super Admin by default); others have read-only access.
- Every write refreshes both tables and the user's menu in the same response. Cell edits and deletes use the PocketBase batch API.

**Rules** (enforced on the server, shared between form and inline editing: [`page.shared.ts`](<../../src/routes/(app)/app/settings/acl/resources/page.shared.ts>) → `checkResource`; errors appear under the field or in a toast):

| Rule                                                                                                                     | Reason                                                                     |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Key is dot-separated `a-z0-9_` segments (`data_table.crud.simple`); unique                                               | Referenced in code and permission rows                                     |
| Modules and features at root; groups and pages under a module or group; cannot move under self                           | Menu tree integrity                                                        |
| Pages require href, groups and features forbid href; href must be a real page; match when href set                       | Prevent broken links and pageless resources                                |
| Modules require an icon; icon must exist in the icon list                                                                | Rail shows only icons                                                      |
| Resources with a page and features must include `access`                                                                 | Nobody could open it without `access`                                      |
| Cannot delete a resource that has children                                                                               | PocketBase would silently clear the relation and orphan children           |
| `settings.acl.resources` cannot be deleted or deactivated; its href and `access`, `view`, `update` actions cannot change | The Resources page would close for everyone, with no way back from the app |
| Cannot delete `access`; cannot delete an action used by any resource                                                     | Page access; avoid silently dropping defined actions                       |

- **Real-page verification:** [`server/routes.ts`](../../src/lib/server/routes.ts) discovers `(app)` pages at build time via `import.meta.glob`. `(app)` cannot be written directly in the glob pattern (parentheses are glob syntax and match nothing): all `+page.svelte` files are matched and those under `(app)` are filtered (`(group)` folders do not appear in URLs; `[param]` segments match any value). In dev, new page files are detected immediately; in production, on the next build.
- **Href field** is validated with the text schema (`input.Text`; `/` was added to allowed characters); requiring a leading `/` app path is checked in the server rule (`acl_href_format`).
- **Unpaginated tables:** queries return arrays; page-size selector and pagination are hidden.
- Deleting a resource cascades to its permission rows. Removing an action from a resource also deletes that action's permission rows (`pb_hooks` → `utils.saveResource`): if the action is added back, permissions must be granted again. Deleting a resource whose key is referenced in code locks everyone except developer / system out of that page.

### `label` and `search_label` (Turkish search)

- In **every collection** that has `label` and `search_label` fields, `search_label` is generated on save by a PocketBase hook (`pb_hooks/main.pb.js` → `utils.applyLabels`), covering both remote functions and PocketBase admin panel edits.
- Normalization matches `normalizeStringForTurkishSearch`: strips accents, lowercases, maps `ı` → `i` (`ÖĞRENCİ IŞIKLARI` → `ogrenci isiklari`). Because the hook cannot import TypeScript, it keeps a copy; parity between the two copies is verified by [`search-label.spec.ts`](../../tests/e2e/search-label.spec.ts).
- Search queries run through the same function before `search_label ~ {:q}` (e.g., record picker in `relations.remote.ts`).
- In `acl_permissions`, `label` is composed from relations: "Editor · Simple CRUD · Update" (at most 200 characters, the rest is cut).
- In `sys_users`, `label` is generated from first and last name ("First Last", whitespace trimmed). The user form has no label field, and first/last name are required (whitespace-only values are rejected on the server). They are not required in the database: if both are empty (e.g., legacy records or admin panel edits), `label` is preserved as-is. When a user's label changes, the labels on their existing permission rows are not refreshed automatically (they refresh when a permission record is edited).
- In `sys_notification`, the collection rule enforces that the sender (`from`) is the authenticated user (`createRule`: `@request.body.from = @request.auth.id`; nobody can send on behalf of someone else). The sender label (`from_label`), like other labels, is written in the record hook (`applyLabels`) from the sender's label (falling back to their email if the label is empty, so the sender never appears as "Sistem"); any client-supplied value is ignored, and it also runs for admin panel and internal saves. It is written only on creation or when `from` changes, so updates like marking as read preserve the sender's name as it was at send time. If a superuser (in the admin panel) leaves the sender empty, it becomes a system notification ("Sistem").
- Existing records were not bulk-recomputed (so `demo_crud` `updated` timestamps stay intact); every new record and edit passes through the hook.

### Tests

- [`acl-access.spec.ts`](../../tests/e2e/acl-access.spec.ts): pure core, no browser; every rule tested with sample users.
- [`acl-data.spec.ts`](../../tests/e2e/acl-data.spec.ts): real data; consistency, every resource link has a page and every page has a resource, module icons, `menu.<key>` translations (for all resources); Everyone → all actions and demo access (only for the resources in the initial migration: [`initial-acl.ts`](../../tests/e2e/helpers/initial-acl.ts); modules you add may have different permissions); regular users cannot write, unauthenticated users cannot read.
- [`acl-admin.spec.ts`](../../tests/e2e/acl-admin.spec.ts): permissions screen with real writes. The dev superuser (`demoadmin@slc.tr`, migration `1757071369`) creates a temporary admin and target user and cleans them up afterwards. Demo user is read-only; personal `deny` set by the admin causes the target's request to fail with **server 403**; paste writes multiple cells in one request and rejects invalid values; no `deny` on roles (neither option nor paste); rapid consecutive edits leave no stale rows; denying `access` prunes the menu and shows 403; a permission granted to an intermediate-level (150) role works for the target user. Columns are located by header text (action list may change). Tests assume the demo user holds **non-admin** roles (`acl-data` too: demo cannot write).
- [`acl-resources.spec.ts`](../../tests/e2e/acl-resources.spec.ts): resources screen with a temporary admin. Demo is read-only; non-existent href is rejected on the Href field; creates a feature, edits its label inline, deletes it; cannot delete a parent with children; cannot edit a group's href; creates an action, cannot delete `access` or an in-use action. Test keys start with `zz_e2e_` and are cleaned up at the end; test action is appended last (sort 9999) so parallel permission tests do not shift columns.
- Shared helpers: [`helpers/pb-admin.ts`](../../tests/e2e/helpers/pb-admin.ts) (superuser, temporary user, `loginAs`).
- [`acl-ui.spec.ts`](../../tests/e2e/acl-ui.spec.ts): menu from database, pruning, 403 view, rail links, Simple CRUD buttons, server 403 staying inside the drawer. Because the demo user cannot write permission rows, the `getMyAccess` response is narrowed in the browser. Top bar features.

---

## Roadmap

| Phase | Work                                                                                                                                               | Status       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 0     | Cleanup: single `<main>`, nav labels, dead placeholders, splitting hide buttons, translated titles                                                 | ✅ alpha.215 |
| 1     | Single menu tree (`menu.ts`, `tree.ts`), `NavTree`, single shell, removal of per-module layouts                                                    | ✅ alpha.215 |
| 2     | Small screens: `MediaQuery`, mobile **drawer** (modules + tree), tablet panel; persisting tree width & open groups; keyboard-accessible split pane | ✅ alpha.217 |
| 3a    | Permission collections (`acl_actions`, `acl_resources`, `acl_permissions`), seed data, `search_label` hook                                         | ✅ alpha.219 |
| 3b    | Pure core: `resolvePermissions`, `can`, `canAccessPage`, `buildAccessMenu`, `pruneTree`, `firstHref` + headless tests                              | ✅ alpha.221 |
| 3c    | `getMyAccess()` query, `requirePermission()`; DB-driven menu, 403 page, permission checks in Simple CRUD                                           | ✅ alpha.223 |
| 3d    | Permission matrix and preview screen (Settings → Permissions)                                                                                      | ✅ alpha.225 |
| 3e    | Resource (menu) and action management screens                                                                                                      | ✅ alpha.229 |
| 4a    | Breadcrumb                                                                                                                                         | ✅ alpha.233 |
| 4b    | Menu search (Ctrl+K)                                                                                                                               | ✅ alpha.235 |
| 4c    | Real-time propagation of permission changes to open sessions (plan: [todo](./todo.md))                                                             | Deferred     |

**Next up:** Phases 4a and 4b are complete; 4c (real-time propagation of permission changes to open sessions) is deferred, with its plan in [todo](./todo.md). Other open items are tracked there as well.
