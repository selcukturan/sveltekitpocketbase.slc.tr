# Toast and Tooltip

> **Document date:** 2026-11-29 · **Version:** `v0.2.0-alpha.260` · **Commit:** `6543824` (code), doc in following commit
>
> This document describes the notification (toast) and hint (tooltip) components as of this date. To see subsequent changes:
>
> ```bash
> git log --oneline 6543824..HEAD -- src/lib/components/ui/toast src/lib/attachments/tooltip.svelte.ts src/lib/css/s11_tooltip.css
> git diff 6543824..HEAD -- src/lib/components/ui/toast src/lib/attachments/tooltip.svelte.ts
> ```
>
> Detailed history: [`CHANGELOG.md`](../../CHANGELOG.md) · General page architecture: [`d00_core.md`](./d00_core.md) · Colors and layout: [`d02_layout.md`](./d02_layout.md)

- Toast: [`src/lib/components/ui/toast/`](../../src/lib/components/ui/toast/) (`toaster.svelte.ts` state and API, `toasts.svelte` view, `top-layer.ts` top layer, `types.d.ts`)
- Tooltip: [`src/lib/attachments/tooltip.svelte.ts`](../../src/lib/attachments/tooltip.svelte.ts), styles [`src/lib/css/s11_tooltip.css`](../../src/lib/css/s11_tooltip.css)
- Demos: Development → Components → Toast and Tooltip
- Tests: [`toast.spec.ts`](../../tests/e2e/toast.spec.ts), [`tooltip.spec.ts`](../../tests/e2e/tooltip.spec.ts)

---

## Table of Contents

- [Toast](#toast)
  - [Toasters](#toasters)
  - [API](#api)
  - [Toast fields](#toast-fields)
  - [Durations](#durations)
  - [Visible limit, queue, and deduplication](#visible-limit-queue-and-deduplication)
  - [Accessibility](#toast-accessibility)
  - [Top layer and dialogs](#top-layer-and-dialogs)
  - [Recipes](#recipes)
  - [Toasts in tests](#toasts-in-tests)
- [Tooltip](#tooltip)
  - [Usage](#usage)
  - [Many elements: `tooltipDelegate`](#many-elements-tooltipdelegate)
  - [Options](#options)
  - [Behavior](#behavior)
  - [Accessibility](#tooltip-accessibility)
  - [Positioning and top layer](#positioning-and-top-layer)
  - [When not to use](#when-not-to-use)

---

## Toast

Short-lived notification: operation result, error, info. A **toaster** holds the list of toasts; the `<Toasts>` component renders it in a corner of the screen.

### Toasters

| Toaster          | Where                                                   | When                                                                                      |
| ---------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `app-toaster`    | Root layout (`src/routes/+layout.svelte`), bottom-right | App-wide; stays visible across route changes. Retrieved with `getToaster('app-toaster')`. |
| Page toaster     | Inside the page itself                                  | Page-specific notifications; disappears when leaving the page.                            |
| Drawer's toaster | Inside `Drawer` (`drawer.toast(…)`)                     | Drawer-specific; top-center of the drawer, cleared when the drawer closes.                |

Setting up a page toaster:

```svelte
<script lang="ts">
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';

	// During component init (before any await): createToaster uses context (setContext)
	const toaster = createToaster({ name: 'page-toaster', max: 3 }); // bottom-center (default)
</script>

<Toasts toasterName="page-toaster" />
```

- `position`: `'bottom-center'` (default; page toasts centered at the bottom), `'top-right'` (below the top bar; root layout app toaster: notifications, user menu), `'bottom-left'`, `'bottom-right'`, `'top-center'` (drawer), `'top-left'`. In top positions, new toasts are prepended to the list. (Default was `'bottom-right'` up to alpha.290, and `'bottom-left'` between alpha.290–295.)
- `max`: maximum number of simultaneously visible toasts (default 3).
- `dedupe`: merge identical messages without an `id` (`×n`; default `true`). `false`: every `add` creates a separate toast (used by Drawer's toaster).
- Retrieve by the same name from child components: `getToaster('page-toaster')`.

### API

| Method                                    | Returns       | Description                                                                                                                             |
| ----------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `add(toast)`                              | `string` (id) | Adds a toast. If a toast with the given `id` already exists (visible or queued), updates it. Merges identical messages without an `id`. |
| `update(id, patch)`                       | `boolean`     | Updates an existing toast. If `patch.duration` is omitted, recalculates duration for the new type. Returns `false` if not found.        |
| `remove(id)` · `removeAll()`              | —             | Dismisses; promotes the next queued toast if a slot opens. `removeAll` clears the queue as well.                                        |
| `success(title, description?)`            | —             | Shorthand for `add({ type: 'success', … })`.                                                                                            |
| `error(error, description?)`              | —             | Error toast. If `error` is an `HttpError`, shows the server message (may be a translation key); otherwise a generic error text.         |
| `promise(p, { loading, success, error })` | `p` (as-is)   | Shows "loading" while pending, then turns the **same toast** into success or error on settle. See [Recipes](#recipes).                  |

The `success` and `error` signatures match the `onSuccess` / `onError` callbacks expected by helpers like `createFormSave`, `createCellEdit`, and `createRowDelete`: `onSuccess: toaster.success, onError: toaster.error`.

### Toast fields

| Field         | Type                                                                    | Description                                                                                         |
| ------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `id`          | `string`                                                                | If provided, updates any existing toast with the same id (no duplicates). Auto-generated otherwise. |
| `type`        | `'default' \| 'info' \| 'success' \| 'warning' \| 'error' \| 'loading'` | Color strip, icon, and default duration. `loading` spins its icon and has no timeout.               |
| `title`       | `string`                                                                | Bold heading line.                                                                                  |
| `description` | `string`                                                                | Description (wraps lines).                                                                          |
| `closable`    | `boolean`                                                               | If `false`, hides the close (X) button. Default: shown.                                             |
| `duration`    | `number` (ms)                                                           | Auto-dismiss duration; `0` never auto-dismisses. Defaults to [Durations](#durations).               |
| `action`      | `{ label, onClick(id) }`                                                | Action button. Toasts with an action do not auto-dismiss unless `duration` is set.                  |
| `count`       | `number`                                                                | Deduplication counter (managed by toaster); shows a `×n` badge when 2 or higher.                    |

### Durations

| Type                 | Default    |
| -------------------- | ---------- |
| `default`, `success` | 4 s        |
| `info`, `warning`    | 6 s        |
| `error`              | 8 s        |
| `loading`            | persistent |
| with `action`        | persistent |

- **Reading time:** longer text stays visible longer: `1500 ms + 60 ms × characters` (title + description); never shorter than the type default and **capped at 15 s**.
- **Timer pauses:** while the pointer hovers over the toaster, while keyboard focus is inside a toast, and while the tab is in the background. Resumes with the remaining time once all end.
- An explicit `duration` always takes precedence.

### Visible limit, queue, and deduplication

- **Limit:** at most `max` (default 3) toasts are visible at once; extras wait in a queue and appear as others close. A queued toast's timer starts when it becomes visible.
- **Deduplication:** if a toast added without an `id` has the **same type, title, and description** as an existing visible or queued toast, no new toast is created: the counter increments (`×2`, `×3`) and the timer resets. Toasts with actions are never merged (actions cannot be compared and merging would drop the earlier action). Never merges when `dedupe: false` (Drawer's toaster).
- **Same id:** calling `add({ id: 'x', … })` a second time updates the toast in place. Example: the notification stream updates a single toast with `id: 'notifications-new'` on each incoming notification so toasts do not pile up.

<a id="toast-accessibility"></a>

### Accessibility

- Every `<Toasts>` mounts **two persistent hidden live regions** on the page: `aria-live="polite"` and `aria-live="assertive"` for errors. When a toast is added, its text (`title. description`) is written there. Because some screen readers fail to announce dynamically inserted live regions, the visible toasts themselves are not live regions (text is announced once).
- Repeated identical messages are still announced (the region is cleared first).
- The close button's accessible name is `t('close')`. The title is a `<p>` so it does not interfere with page heading hierarchy.
- `prefers-reduced-motion`: enter/exit animations and the spinning loading icon stop.
- Animation: enter and exit use `fly` (20 px toward the toaster's edge), repositioning uses `animate:flip`. `slide` is not used on enter: expanding height from 0 conflicts with `flip` applying the same shift, causing open toasts to bounce backward (`tests/e2e/toast-motion.spec.ts` checks frame-by-frame positions).

### Top layer and dialogs

- The toaster container sits in the **top layer** via `popover="manual"` and re-opens on every new or updated toast, staying above dialogs, drawers, and popovers opened later.
- When a modal dialog (drawer, confirmation dialog, `<dialog>.showModal()`) is open, everything outside the dialog becomes **inert**: even if visible, toast buttons would not be clickable and announcements would not be read. Therefore the toaster (along with its live regions) is moved inside the most recently opened modal dialog and restored when it closes ([`top-layer.ts`](../../src/lib/components/ui/toast/top-layer.ts)).
- A toaster already mounted inside a dialog (Drawer's own toaster) is not moved.

### Recipes

**Form save** (in a drawer or on a page; see d00 "createFormSave"):

```ts
const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
```

**Long-running operation** (loading → result, same toast):

```ts
const result = await toaster.promise(exportRecords(), {
	loading: t('export_running'),
	success: (file) => ({ title: t('export_done'), description: file.name }),
	error: (error) => ({ title: t('error'), description: String(error) })
});
```

`loading`, `success`, and `error` may be strings or toast objects; `success` and `error` may also be functions returning one from the outcome. `promise` returns the original promise unchanged: awaiting it rethrows errors (the error toast is still shown); if the result is not needed, attach `.catch(() => {})`.

**Manual update:**

```ts
const id = toaster.add({ type: 'loading', title: t('uploading') });
// …
toaster.update(id, { type: 'success', title: t('uploaded'), closable: true });
```

**Toast with action** (does not auto-dismiss so the user has time to click; pass `duration` if you want it to close automatically):

```ts
toaster.add({ type: 'info', title: t('notif_title'), duration: 10000, action: { label: t('notif_open'), onClick: (id) => open(id) } });
```

### Toasts in tests

Toast text appears both in the visible toast and in the hidden live region, so `page.getByText('…')` matches two elements. Tests use [`helpers/toast.ts`](../../tests/e2e/helpers/toast.ts):

```ts
import { toast } from './helpers/toast';
await expect(toast(page, 'Başarıyla kaydedildi!')).toBeVisible();
await expect(toast(page)).toHaveCount(0);
```

Visible toasts are selected with `[data-slc-toast="<type>"]`, toaster containers with `[data-slc-toaster="<name>"]`, and counters with `[data-slc-toast-count]`. Duration tests use a fake clock (`page.clock.install()`, `runFor`); move the mouse first with `page.mouse.move(0, 0)` since hovering over the toaster pauses timers. Note: enter/exit animations run via the Web Animations API and do not advance with the fake clock; use real waits for screenshots.

---

## Tooltip

A short hint shown on hover or keyboard focus. A single tooltip element (`#slc-tooltip`) serves the entire app; events are handled by a single document-level listener set (listener count stays constant even with hundreds of tooltip triggers).

The app **never uses the native `title` attribute**: all hints use this attachment (consistent appearance, works on keyboard focus, theme-colored). Table headers use `hideOnClick: true` (closes on click). Table cells (`Value`) use `tooltipDelegate` (below) instead of per-element attachments. In tests, tooltips are asserted with `expectTooltip(page, element, text)` (`tests/e2e/helpers/tooltip.ts`).

### Usage

```svelte
<script lang="ts">
	import { tooltip } from '#lib/attachments/index.js';
</script>

<!-- Text only: default position (bottom) -->
<button aria-label={t('change_theme')} {@attach tooltip(t('change_theme'))}>…</button>

<!-- With options -->
<button {@attach tooltip({ text: t('details'), position: 'top', delay: 0 })}>…</button>
```

When options change (e.g., text after a language switch), the attachment rebinds; if the tooltip is currently open on that element, it updates with the new text.

### Many elements: `tooltipDelegate`

For large numbers of frequently mounted/recycled elements (virtual table cells), do not attach per element — attach once to the container:

```svelte
<div {@attach tooltipDelegate({ selector: '[data-slc-value]', text: (el) => (el.scrollWidth > el.clientWidth ? el.textContent : undefined) })}>
```

- When the pointer enters an element matching `selector`, `text(el)` is evaluated; if empty, no tooltip opens (DataTable: truncated text only).
- Closes on click and on any scroll on the page, since virtual row recycling changes the cell's text.
- Pointer only; does not open on keyboard focus because the element itself is not focused.
- Why: scrolling through a 1,000-row table with per-cell attachments increased script time by ~18% (every cell's attachment re-ran on row recycling); with `tooltipDelegate`, script time matches a table without tooltips.

### Options

| Option        | Type                                                                                                     | Default    | Description                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| `text`        | `string`                                                                                                 | —          | Text to display (plain text; HTML is not parsed). Empty string does not open a tooltip.          |
| `position`    | `'top' \| 'bottom' \| 'left' \| 'right' \| 'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'bottom'` | Preferred side; flips to the opposite side if it overflows. `-left`/`-right` align to that edge. |
| `delay`       | `number` (ms)                                                                                            | `400`      | Hover open delay. Keyboard focus has no delay.                                                   |
| `hideOnClick` | `boolean \| null`                                                                                        | `null`     | Hide on click. `null` (or omitted): true for focusable elements (button, link, input).           |
| `class`       | `string`                                                                                                 | —          | Extra CSS class. `'code'`: monospace, left-aligned, wider (for code or long technical strings).  |

Types: `import { tooltip, type TooltipOptions, type TooltipPosition } from '#lib/attachments/index.js'`.

### Behavior

- **Mouse:** opens after `delay` on hover; moving between child elements does not count as leaving; closes on pointer leave.
- **Warm-up:** moving to a neighboring trigger while a tooltip is open or within 500 ms after closing opens the new one without delay (no flicker when scanning a toolbar).
- **Keyboard:** opens immediately on keyboard focus (`:focus-visible`); closes on blur. Does not open when focus comes from a mouse click.
- **Esc** closes an open tooltip (does not call `preventDefault`, so Esc can also close an open dialog).
- **Click:** hides when `hideOnClick` is active; stays hidden while the pointer remains inside the element.
- **Touch:** does not open on tap.
- If the trigger leaves the DOM, an open tooltip closes.

<a id="tooltip-accessibility"></a>

### Accessibility

- Tooltip element has `role="tooltip"` and `id="slc-tooltip"`.
- When the text **differs** from the trigger's accessible name (`aria-label` or visible text), `aria-describedby="slc-tooltip"` is added while open (existing value is preserved and restored on close). When identical, it is omitted so screen readers do not announce the same text twice.
- On an icon-only button, a tooltip **does not replace an accessible name**: still provide `aria-label` (`Button iconOnly label` handles this).
- Dismissible with Esc and reachable by keyboard (WCAG 1.4.13).

### Positioning and top layer

- Positioned with **CSS anchor positioning** ([`s11_tooltip.css`](../../src/lib/css/s11_tooltip.css)): on open, the trigger receives `anchor-name: --slc-tooltip-anchor`; `position-area` selects placement, `position-try-fallbacks` flips on overflow, and `position-visibility: anchor-visible` hides when the trigger scrolls out of view. The tooltip tracks scrolling automatically with zero JS position math.
- If the trigger already has its own `anchor-name` (e.g., a Toggler trigger), it is preserved: the tooltip anchor is appended to the list and restored on close.
- The tooltip sits in the **top layer** via `popover="manual"`, appearing above drawers, modal dialogs, and popovers. Re-opens on every show to stay above newly opened layers.
- Requirement: CSS anchor positioning and the Popover API (same browser baseline as Toggler).

### When not to use

- **Not for essential information:** not visible on touch devices. Required info belongs in labels or helper text.
- **Not for interactive content:** tooltips cannot be clicked (`pointer-events: none`). Use Toggler (popover) for links, buttons, or forms.
- **Not to repeat visible text:** redundant if the button already displays the same text (except for revealing truncated text).
