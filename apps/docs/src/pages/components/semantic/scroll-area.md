---
title: ScrollArea - Native scrolling with custom scrollbars
meta:
- name: description
  content: Headless scroll area for Vue 3. Native scrolling stays, and you style the scrollbars shown on hover, while scrolling, on overflow, or always.
- name: keywords
  content: scroll area, scrollbar, custom scrollbar, overflow, scroll, thumb, Vue 3, headless, accessible
features:
  category: Component
  label: 'C: ScrollArea'
  github: /components/ScrollArea/
  renderless: false
  level: 2
related:
  - /components/semantic/splitter
  - /components/primitives/atom
  - /composables/system/use-resize-observer
---

# ScrollArea

<DocsPageFeatures :frontmatter />

A scroll region that keeps the browser's scrolling and replaces its scrollbars with ones you style.

## Usage

Give the root a height or width, and give the viewport `size-full`. An axis scrolls only when it has a `ScrollArea.Scrollbar`. The viewport hides the browser scrollbar. Keyboard, wheel, touch, and screen readers still scroll that viewport.

The scrollbar has no thickness of its own. Size it to the platform scrollbar you are replacing. These examples use 10px.

::: gn-example
/components/scroll-area/basic
:::

## Anatomy

```vue Anatomy no-filename
<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
</script>

<template>
  <ScrollArea.Root>
    <ScrollArea.Viewport />

    <ScrollArea.Scrollbar>
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>

    <ScrollArea.Corner />
  </ScrollArea.Root>
</template>
```

## Examples

::: gn-example
/components/scroll-area/tags.ts 1
/components/scroll-area/TagScrollbar.vue 2
/components/scroll-area/tags.vue 3

### A scrollbar you can reuse

ScrollArea draws no chrome. You size and color the scrollbar, and the same bar belongs on every panel. This example puts that bar in its own component, feeds it a list taller than the panel, and scrolls the list from buttons that stay on screen.

The root is a fixed box. The viewport fills it with `size-full` and hides the browser scrollbar. Only a vertical scrollbar is mounted, so sideways overflow is clipped and the text stays the width of the viewport. Keyboard, wheel, and touch still scroll that viewport.

The bar is 10px wide. `py-2` insets the track from the top and bottom. The root clips its children, and a round thumb that sits in a `rounded-lg` corner gets that end cut flat. The inset keeps the pill intact. `data-state` is `visible` or `hidden`. An opacity transition fades the bar, and the bar stays mounted until the transition ends. `data-dragging` on the thumb is the hook for a pressed color.

`scrollTo` is on the root slot. The offset is pixels from the start, clamped to the scrollable range. `0` jumps to the start. `Infinity` jumps to the end. In a right-to-left layout the horizontal offset stays positive. The thumb length is the visible share of the content, and it never goes under 18px.

Write the bar once and pass `orientation` when a panel needs the other axis. A one-off panel can inline the same markup. The Usage peek does that.

| File | Role |
|------|------|
| `tags.ts` | Forty release tags, newest first |
| `TagScrollbar.vue` | Shared 10px bar. Fades on `data-state` and turns accent while dragging |
| `tags.vue` | Fixed panel, sticky Start and End buttons, one vertical bar |
:::

::: gn-example
/components/scroll-area/modes.ts 1
/components/scroll-area/ModeScrollbar.vue 2
/components/scroll-area/visibility.vue 3

### When the bars show

`visibility` decides when a scrollbar is mounted. The bars do not fade on their own. This example overflows on both axes and switches the four modes.

`hover` is the default. The bar shows while the pointer is over the area or the area is scrolling, then hides `delay` milliseconds later. This panel uses 800 so the fade is easy to watch. The default is 600. `scroll` shows the bar only while the content is moving, which suits a list people scan with a wheel. `auto` shows a bar whenever that axis overflows. `always` keeps the track up even when the content fits, so a changing list does not shift the layout. `auto` and `always` ignore `delay`.

Both axes have a scrollbar, so `ScrollArea.Corner` fills the square where they meet. The root sets `--v0-scroll-area-corner-width` and `--v0-scroll-area-corner-height`, and each bar stops short of that square. Paint the corner, or the page shows through it.

Mount a horizontal scrollbar only when the content should scroll sideways. Without one, the viewport clips horizontal overflow and the content stays the width of the viewport, which keeps wrapping and ellipsis working. With one, the content grows to its own width.

| File | Role |
|------|------|
| `modes.ts` | The four modes, a one-line description of each, and the grid |
| `ModeScrollbar.vue` | The same 10px bar, vertical or horizontal |
| `visibility.vue` | Mode switch, both bars, and the corner |
:::

## Recipes

### Thickness

Set the cross-size on `ScrollArea.Scrollbar`. These examples use 10px. A classic scrollbar still reserves 15px of layout when `scrollbar-gutter: stable` is set. When the root is rounded, pad the ends of the track (`py-2` on a vertical bar, `px-2` on a horizontal bar) so the clipped corner does not flatten the thumb.

```vue
<template>
  <ScrollArea.Scrollbar class="w-[10px] py-2" orientation="vertical">
    <ScrollArea.Thumb class="rounded-full bg-on-surface/30" />
  </ScrollArea.Scrollbar>
</template>
```

### Styling hooks

Boolean data attributes are `true` or absent.

| Part | Attribute | Meaning |
|------|-----------|---------|
| Root | `data-visibility` | `hover`, `scroll`, `auto`, or `always` |
| Root | `data-hovering` | Pointer is over the area, including the hide delay |
| Root | `data-scrolling` | The viewport is scrolling, including the hide delay |
| Scrollbar | `data-orientation` | `vertical` or `horizontal` |
| Scrollbar | `data-state` | `visible` or `hidden` |
| Thumb | `data-state` | `visible` when that axis overflows, otherwise `hidden` |
| Thumb | `data-dragging` | The thumb is being dragged |

The thumb length is the visible share of the content, with an 18px minimum so a long page still has something to grab. Clicking the track jumps to that position. The wheel over the track scrolls the viewport.

### Horizontal scrolling

Without a horizontal scrollbar, sideways overflow is clipped and the content stays the width of the viewport. That keeps text wrapping and `text-overflow: ellipsis` working. Mount a horizontal scrollbar and the content grows to its own width so it can scroll.

```vue
<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
</script>

<template>
  <ScrollArea.Root class="w-80 h-40">
    <ScrollArea.Viewport class="size-full">
      <div class="flex gap-4 w-max p-4">
        <div v-for="n in 12" :key="n" class="size-32 shrink-0 rounded-lg bg-surface-variant" />
      </div>
    </ScrollArea.Viewport>

    <ScrollArea.Scrollbar orientation="horizontal" class="h-[10px]">
      <ScrollArea.Thumb class="rounded-full bg-on-surface/30" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
</template>
```

### Jumping to a position

`scrollTo(orientation, offset)` is on the root slot props and on the root template ref. The offset is pixels from the start edge, and it is clamped to the scrollable range. `Infinity` scrolls to the end. In a right-to-left layout the horizontal offset stays positive. The viewport scrolls from the right.

```vue
<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
</script>

<template>
  <ScrollArea.Root v-slot="{ scrollTo }" class="h-64 w-56">
    <ScrollArea.Viewport class="size-full">
      <button type="button" @click="scrollTo('vertical', Infinity)">Jump to end</button>
    </ScrollArea.Viewport>

    <ScrollArea.Scrollbar class="w-[10px]">
      <ScrollArea.Thumb class="rounded-full bg-on-surface/30" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
</template>
```

### Hide delay

`delay` is how long a `hover` or `scroll` scrollbar stays up after the pointer leaves or scrolling stops. The default is 600 milliseconds. `auto` and `always` ignore it.

```vue
<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
</script>

<template>
  <ScrollArea.Root class="h-64 w-56" visibility="scroll" :delay="1200">
    <ScrollArea.Viewport class="size-full">
      <div class="h-[800px]" />
    </ScrollArea.Viewport>

    <ScrollArea.Scrollbar class="w-[10px]">
      <ScrollArea.Thumb class="rounded-full bg-on-surface/30" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
</template>
```

## Accessibility

Scrolling is the browser's. The scrollbars are a second view of the same position, so assistive technology uses the viewport.

- The viewport gets `tabindex="0"` while it overflows on an axis that has a scrollbar. Arrow keys, Page Up, Page Down, Home, End, and Space then scroll it.
- Scrollbars and the corner are `aria-hidden="true"`.
- The viewport hides the native scrollbar with `scrollbar-width: none`. Scroll position, find-in-page, and scroll anchoring are unchanged.
- Name the viewport with `aria-label` when nearby text does not label the region.

## FAQ

::: faq

??? Why doesn't my area scroll?

The root needs a bounded size, and the viewport needs to fill it (`size-full` or an explicit size). Each axis you want to scroll needs its own `ScrollArea.Scrollbar`. An axis without one is clipped.

??? How do I fade the scrollbars?

Transition `opacity` on `[data-state="hidden"]` of `ScrollArea.Scrollbar`. The bar stays mounted until that transition ends, then it is hidden.

??? Does it work in right-to-left layouts?

Yes. The vertical scrollbar and the corner use logical insets, so they sit on the left under `dir="rtl"`. Track clicks and the horizontal thumb are mirrored. Pass a positive offset to `scrollTo`.

??? Why is the thumb never shorter than 18px?

The thumb length is the visible share of the content times the track length. On a very long page that share is a few pixels, so the thumb stops at 18px and stays easy to drag.

??? Why do I still see the browser scrollbar?

`scrollbar-width: none` needs Chromium 121, Firefox 64, or Safari 18.2. Older engines ignore it and paint their own bar next to yours. Hide that one with `.your-viewport::-webkit-scrollbar { display: none }` in your stylesheet.

??? What if Infinity does not reach the end?

`scrollTo` reads the viewport's live size. A viewport that measures 0×0, because it is `display: none` or has not been laid out yet, has no range to scroll. Call it after the area is visible.

:::

<DocsApi />
