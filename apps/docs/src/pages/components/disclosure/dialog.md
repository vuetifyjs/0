---
title: Dialog - Modal dialog component for Vue 3
meta:
- name: description
  content: Build accessible modal dialogs using the native HTML dialog element. Includes focus trapping, backdrop overlay, escape key handling, and ARIA support.
- name: keywords
  content: dialog, modal, overlay, Vue 3, headless, accessibility, ARIA, focus trap
features:
  category: Component
  label: 'C: Dialog'
  github: /components/Dialog/
  renderless: false
  level: 2
  spec: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
related:
  - /components/disclosure/popover
  - /components/disclosure/expansion-panel
---

# Dialog

A headless modal dialog component using the native HTML dialog element.

<DocsPageFeatures :frontmatter />

<DocsBrowserSupport
  feature="Native Dialog"
  :versions="{ chrome: '37+', edge: '79+', firefox: '98+', safari: '15.4+', opera: '24+' }"
  anchor="native-dialog"
>

Uses the native dialog element with showModal(). Safari 15.4+ is required; older versions have no support.

</DocsBrowserSupport>

## Usage

The Dialog component leverages the native `showModal()` API for proper modal behavior including focus trapping, backdrop rendering, and escape key handling. It provides v-model support for open/closed state management.

::: gn-example
/components/dialog/basic
:::

## Anatomy

```vue Anatomy no-filename
<script setup lang="ts">
  import { Dialog } from '@vuetify/v0'
</script>

<template>
  <Dialog.Root>
    <Dialog.Activator />

    <Dialog.Content>
      <Dialog.Title />

      <Dialog.Description />

      <Dialog.Close />
    </Dialog.Content>
  </Dialog.Root>
</template>
```

## Recipes

### Mount the panel before it opens

The dialog element is absent until the first open, then it stays mounted. Pass `eager` to render it immediately, including while it is still closed:

```vue
<template>
  <Dialog.Content eager>
    <!-- Panel is in the document before the first open -->
  </Dialog.Content>
</template>
```

### Click-Outside Dismissal

By default, clicking the backdrop closes the dialog. Set `closeOnClickOutside` to `false` on `Dialog.Content` to prevent this:

```vue
<template>
  <Dialog.Content :close-on-click-outside="false">
    <!-- Dialog won't close on backdrop click -->
  </Dialog.Content>
</template>
```

### Blocking Dialogs

The `blocking` prop stops scrim click-dismiss. Click-outside still closes unless `closeOnClickOutside` is false, and Escape still closes through the dialog cancel event. Use `blocking` together with those when a confirmation must be an explicit choice:

```vue
<template>
  <Dialog.Content blocking>
    <!-- Scrim dismiss is off. Click-outside and Escape still close unless you turn those off too. -->
  </Dialog.Content>
</template>
```

### Opting Out of the Global Scrim

`closeOnClickOutside` stops click-outside from closing. `blocking` keeps the global Scrim but ignores scrim clicks. `scrim` (default `true`) controls whether the global `<Scrim>` paints a layer at all — pass `false` when you own the backdrop.

```vue
<template>
  <Dialog.Content :scrim="false">
    <!-- Consumer-owned backdrop; global Scrim skips this dialog -->
  </Dialog.Content>
</template>
```

The dialog still participates in z-index stacking. `scrim: false` is not a modal host for `top-layer` teleports (Snackbar-in-dialog).

## Accessibility

Dialog renders its panel through the native `<dialog>` element opened with `showModal()`, so focus trapping, backdrop rendering, inerting of the page behind it, and Escape-to-close all come from the browser.

### ARIA Attributes

| Attribute | Value | Element |
|-----------|-------|---------|
| `aria-haspopup` | `dialog` | Activator |
| `aria-expanded` | `true` / `false` | Activator |
| `role` | `dialog` | Content |
| `aria-modal` | `true` | Content |
| `aria-labelledby` | Title element ID | Content |
| `aria-describedby` | Description element ID | Content |
| `aria-label` | Localized "Close" string | Close |

`Dialog.Title` and `Dialog.Description` generate the IDs referenced by `aria-labelledby` and `aria-describedby`. Render them inside `Dialog.Content` so the dialog has an accessible name and description.

### Keyboard Navigation

| Key | Action |
|-----|--------|
| `Tab` / `Shift + Tab` | Cycles focus through focusable controls inside Content (trapped by `showModal()`) |
| `Escape` | Closes the dialog (native `cancel` event) |
| `Enter` / `Space` | Activates the focused control |

### Focus management

`showModal()` moves focus into the dialog on open, and the browser traps `Tab` within it while it stays open. `Dialog.Activator` renders a `<button>` by default — carrying `aria-haspopup="dialog"` and `aria-expanded` — and opens the dialog on click.

## FAQ

::: faq

??? Why do my Snackbar, Tooltip, or Popover overlays render below a modal dialog?

The native `<dialog>` element with `showModal()` promotes itself to the browser's **top layer** — a rendering surface that sits above all normal document content regardless of `z-index`, and makes everything outside its subtree inert. Any overlay rendered _outside_ the dialog (e.g. a `Snackbar.Portal` teleported to `body`, or a `Tooltip` inside a portal) appears **below** the dialog, not above it. This is a browser-level constraint, not a Vuetify0 bug — but `Snackbar.Portal` handles it for you by default (see below).

??? How do I show a Snackbar (or other overlay) inside an open modal dialog?

`Snackbar.Portal` handles this automatically: it defaults to `teleport="top-layer"`, which teleports the snackbar into the topmost open modal so it shares the dialog's top-layer context and stays interactive. When no modal is open it falls back to `body`.

```vue no-filename
<template>
  <!-- teleport="top-layer" is the default — no explicit prop needed -->
  <Snackbar.Portal>
    <Snackbar.Queue v-slot="{ items }">
      <!-- ... -->
    </Snackbar.Queue>
  </Snackbar.Portal>
</template>
```

To opt out, set `teleport="body"` (always body) or `:teleport="false"` (render inline). See [Snackbar](/components/semantic/snackbar) for the full `teleport` option reference.

??? What's the difference between `closeOnClickOutside` and `blocking`?

`:close-on-click-outside="false"` on `Dialog.Content` stops backdrop clicks from closing the dialog. `blocking` only disables scrim dismissal. Escape and the default click-outside handler still close it. Neither opts the dialog out of the global `<Scrim>` — use `:scrim="false"` for that.

??? How do I opt a dialog out of the global Scrim?

Pass `:scrim="false"` on `Dialog.Content` when you own the backdrop. Default is `true`. The dialog still stacks for z-index, but is not a modal host for `top-layer` teleports (Snackbar-in-dialog).

:::

<DocsApi />
