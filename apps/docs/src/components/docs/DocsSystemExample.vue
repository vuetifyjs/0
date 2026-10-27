<script lang="ts">
  // Framework
  import { createStorage, IN_BROWSER, useEventListener } from '@vuetify/v0'

  // Composables
  import { useExamples } from '@/composables/useExamples'
  import { createThemeToggle, provideThemeToggle } from '@/composables/useThemeToggle'

  // Utilities
  import { nextTick, onMounted, onScopeDispose, shallowRef, toRef, useTemplateRef, watch } from 'vue'

  // Types
  import type { GnDocsExampleFile } from '@paper/genesis'
  import type { StorageContext } from '@vuetify/v0'
  import type { Ref } from 'vue'

  // Frame padding (2 × 1.5rem) plus one Bulma control — the resting height of
  // the shortest example that exists. A first-ever visit reserves this and grows
  // once; reserving more would mean the box shrinking on arrival, which reads
  // far worse than growing.
  const RESERVE = 88

  // Systems that mount inline, keyed by the second path segment of the example
  // (`/systems/<system>/...`), with the theme ids their adapter token sheet in
  // App.vue scopes colors to. A system's tokens must not reset host elements
  // to be listed here. There is no per-example flag: an example that shows a
  // viewport-fixed component contains it in a `md1-docs-screen` wrapper
  // (`contain: layout paint`) instead.
  const INLINE: Record<string, { light: string, dark: string }> = {
    emerald: { light: 'emerald-light', dark: 'emerald-dark' },
    md1: { light: 'md1-light', dark: 'md1-dark' },
  }

  let store: StorageContext | null = null

  // Where an example comes to rest is a property of the example, not of the
  // visit — but it can only be learned by loading it once. Remembering it for
  // the session means every load after the first reserves the right box and
  // nothing moves. Session, not local: an example's height changes when its
  // source does, and a stale reserve should not outlive the tab.
  function reserve (entry: string): { saved: Ref<number>, known: boolean } {
    if (!IN_BROWSER) return { saved: shallowRef(RESERVE), known: false }

    store ??= createStorage({ adapter: window.sessionStorage })

    // Bucketed by width: the same example wraps differently across viewports,
    // and a height learned at one width is not a promise at another.
    const key = `sandbox:${entry}:${Math.round(window.innerWidth / 160)}`
    const known = store.has(key)

    return { saved: store.get(key, RESERVE), known }
  }

  // Page-level state. Every example on a page promotes into the same viewport
  // and lifts the same ancestor stacking contexts, so both have to be owned
  // once rather than per instance — two instances lifting the same ancestors
  // would each record the other's `9999` as the value to restore, and the last
  // one out would leave the page permanently raised.
  let owner: symbol | null = null
  let lifted: { el: HTMLElement, z: string }[] = []

  const releases = new Map<symbol, () => void>()

  // The frame sits inside AppMain's `z-0` stacking context, a sibling of the
  // app bar's `z-1` — so no z-index on the frame itself can paint it over the
  // chrome. The contexts between it and the body have to be lifted instead.
  // Moving the frame in the DOM would be the other way out, and is not one:
  // re-parenting an iframe reloads it, taking the open overlay with it.

  // `scrollbar-gutter: stable` on the docs root reserves ~15px that no
  // descendant can paint into, fixed or not. A promoted modal has to reach
  // the window edge, so the gutter comes off for as long as the frame is up
  // and overflow is locked so a real bar does not take the same slot.
  // The gutter is on the inline end and the page is centered in what remains,
  // so dropping it slides the whole page sideways. Padding of the same width
  // puts the content box back; the fixed frame is positioned against the
  // viewport and still covers the strip.
  let viewport: { gutter: string, overflow: string, pad: string } | null = null

  function cover () {
    if (viewport) return

    const root = document.documentElement
    const before = root.getBoundingClientRect().width

    viewport = {
      gutter: root.style.scrollbarGutter,
      overflow: root.style.overflow,
      pad: root.style.paddingInlineEnd,
    }
    root.style.scrollbarGutter = 'auto'
    root.style.overflow = 'hidden'

    const gap = Math.round(root.getBoundingClientRect().width - before)

    if (gap > 0) root.style.paddingInlineEnd = `${gap}px`
  }

  function uncover () {
    if (!viewport) return

    const root = document.documentElement

    root.style.paddingInlineEnd = viewport.pad
    root.style.scrollbarGutter = viewport.gutter
    root.style.overflow = viewport.overflow
    viewport = null
  }

  function raise (el: HTMLElement | null | undefined) {
    if (lifted.length > 0) return

    cover()

    for (let node = el?.parentElement; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node)

      if (style.position === 'static' || style.zIndex === 'auto') continue

      lifted.push({ el: node, z: node.style.zIndex })
      node.style.zIndex = '9999'
    }
  }

  function lower () {
    for (const { el, z } of lifted) el.style.zIndex = z

    lifted = []
    uncover()
  }

  export interface DocsSystemExampleProps {
    /** Auto-resolve example by path (extensionless; .vue assumed) */
    filePath?: string
    /** Auto-resolve multi-file example by paths (extensions required) */
    filePaths?: string[]
    /** Display order for files (indices match filePaths) */
    fileOrders?: (number | undefined)[]
    /** Description title */
    title?: string
    /** Anchor id for deep linking */
    id?: string
    /** Enable description collapse toggle */
    collapse?: boolean
    /** Peek mode for single-file */
    peek?: boolean
    /** Skip the preview splitter */
    disableResize?: boolean
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DocsSystemExample' })

  const { filePath, filePaths } = defineProps<DocsSystemExampleProps>()

  // The systems in INLINE (Emerald, Material Design 1) mount inline under their own
  // `[data-theme]`: their tokens do not reset host elements, so they can share
  // the docs document. Systems that reset `button`/`input` (Bulma) cannot;
  // those run in an iframe against `sandbox/<system>.html`. Source is still
  // resolved here for the code pane, playground, and bin actions on the
  // iframe path.
  const examples = useExamples()

  const paths = toRef(() => filePaths ?? (filePath ? [filePath] : []))

  const entry = toRef(() => paths.value.at(-1)?.replace(/\.vue$/, '') ?? '')

  const single = toRef(() => (filePath ? examples.resolve(filePath) : undefined))
  const multi = toRef(() => (filePaths?.length ? examples.resolveMultiple(filePaths) : undefined))

  const code = toRef(() => single.value?.code)
  const files = toRef<GnDocsExampleFile[] | undefined>(() => multi.value?.files)
  const name = toRef(() => `${entry.value.split('/').pop()}.vue`)

  const local = createThemeToggle({ palette: 'vuetify0' })
  provideThemeToggle(local)

  const segments = toRef(() => entry.value.replace(/^\//, '').split('/'))
  const system = toRef(() => segments.value[1] ?? '')
  const framed = toRef(() => !(system.value in INLINE))
  const inlineTheme = toRef(() => INLINE[system.value]?.[local.isDark.value ? 'dark' : 'light'] ?? 'light')

  // Snapshot, not a binding: folding the theme into a reactive `src` would
  // reload the frame — dropping any open overlay — on every toggle. It only
  // buys a correct first paint; live changes ride the message channel below.
  const scheme = local.isDark.value ? 'dark' : 'light'

  // What the box looks like before the frame's document exists. A frame's
  // canvas is opaque from the moment it is attached and the UA colors it from
  // the embedder's `color-scheme`, so that is declared here rather than left to
  // inherit whatever the docs root happens to carry. The matching background
  // makes the gap before load read as the surface the example settles on
  // instead of the page behind it. Bulma's own values, mirroring the critical
  // style in `sandbox/bulma.html`.
  const surface = toRef(() => (local.isDark.value
    ? { colorScheme: 'dark', backgroundColor: '#14161a' }
    : { colorScheme: 'light', backgroundColor: '#fff' }))

  // `/systems/bulma/modal/basic` -> system `bulma`, example `modal/basic`
  const src = toRef(() => {
    const [, system, ...rest] = segments.value

    return `/sandbox/${system}.html?e=${rest.join('/')}&theme=${scheme}`
  })

  // Two different questions. `height` is what the box is right now and follows
  // every measurement the sandbox sends, up or down. `saved` is what the
  // example is worth reserving for next time, and only the first settled
  // measurement answers that — everything after it is the reader interacting (a
  // hover menu, a validation message), and reserving one of those would open
  // the box too tall on the next load and shrink.
  const { saved, known } = reserve(entry.value)
  const height = shallowRef(saved.value)
  const overlay = shallowRef(false)
  // Pulse only a first visit: a reserved session height already looks like
  // the example, and a loader on it is a second flash. Set on mount so SSR
  // and the hydrated tree agree (sessionStorage is client-only).
  const pending = shallowRef(false)

  onMounted(() => {
    if (framed.value && !known) pending.value = true
  })

  let rested = false
  const frame = useTemplateRef<HTMLIFrameElement>('frame')

  // An iframe paints an opaque canvas — a transparent document inside it does
  // not make the frame see-through. A float (a menu) is clipped to the regions
  // the sandbox is actually painting, so the page shows through everywhere
  // else. An overlay is not: its scrim is often `::backdrop`, which is not an
  // element and so never appears in those regions. Clipping one to the dialog
  // border box leaves a hard rectangle, which squares the radius and hides the
  // scrim.
  const clip = shallowRef<string | undefined>()
  const tier = shallowRef('')

  // The promoted iframe is a full-viewport canvas. A square clip of the example
  // box squares `rounded-2xl`, and a square clip of the menu cuts `--bs-radius-7`.
  // The first rect is the example. The rest are the spilled popup.
  function shape (rects: { top: number, left: number, width: number, height: number }[]) {
    if (!rects?.length) {
      clip.value = undefined

      return
    }

    clip.value = rects
      .map((rect, index) => rounded(rect, index === 0 ? 16 : 12))
      .join('')
  }

  function rounded (rect: { top: number, left: number, width: number, height: number }, radius: number) {
    const x = rect.left
    const y = rect.top
    const w = rect.width
    const h = rect.height
    const r = Math.min(radius, w / 2, h / 2)

    if (r <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`

    return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  }

  function post (message: Record<string, unknown>) {
    frame.value?.contentWindow?.postMessage(message, window.location.origin)
  }

  function sync () {
    post({ type: 'v0:sandbox:theme', dark: local.isDark.value })
  }

  // The placeholder holds the inline box open whether or not the frame has been
  // promoted out of it, so its rect is what the sandbox pins its content to.
  // Kept fresh ahead of time: a promotion has to pin in the same tick it is
  // detected, or the trigger button visibly rides the frame to the viewport
  // corner on the way.
  // Identical boxes must not be re-posted. The sandbox measures on every box
  // and replies with a size, and a size used to schedule another place().
  let placed = ''

  function place (force = false) {
    const rect = frame.value?.parentElement?.getBoundingClientRect()

    if (!rect) return

    const box = {
      top: Math.round(rect.top),
      left: Math.round(rect.left),
      width: Math.round(rect.width),
    }
    const key = `${box.top}:${box.left}:${box.width}`

    if (!force && key === placed) return

    placed = key
    post({ type: 'v0:sandbox:box', box })
  }

  const token = Symbol('docs-system-example')

  // Give the page back exactly what promotion took: the frame's own geometry,
  // the clip, and the ancestor z-indexes. Runs on close, on being displaced by
  // another example, and on teardown — the residue from a half-restore is what
  // makes examples pile on top of each other.
  function release () {
    overlay.value = false
    clip.value = undefined
    tier.value = ''

    if (owner !== token) return

    owner = null
    lower()
  }

  // One promoted frame per page. A second example asking to promote displaces
  // the first — it is dismissed and fully restored before this one takes over,
  // so the lift is only ever held by one instance.
  //
  // Only the overlay tier lifts. A modal is meant to cover the page chrome; a
  // dropdown is page content, so the frame stays inside AppMain's stacking
  // context and the sticky app bar occludes the menu on scroll, exactly as it
  // occludes the prose around the example.
  function claim (tier: string) {
    if (owner !== token) {
      for (const [key, dismiss] of releases) {
        if (key !== token) dismiss()
      }

      owner = token
    }

    if (tier === 'overlay') raise(frame.value)
    else lower()
  }

  // Browser only: the server never disposes a scope, so a module-level entry
  // made during SSR would keep every rendered page's app alive.
  if (IN_BROWSER) {
    releases.set(token, () => {
      post({ type: 'v0:sandbox:dismiss' })
      release()
    })
  }

  onScopeDispose(() => {
    releases.delete(token)
    release()
  })

  watch(() => local.isDark.value, sync)

  if (IN_BROWSER && framed.value) {
    useEventListener(window, 'message', (event: MessageEvent) => {
      if (event.source !== frame.value?.contentWindow) return

      switch (event.data?.type) {
        // Sent on mount. The frame is lazy, so it can come up long after the
        // reader last touched the theme toggle.
        case 'v0:sandbox:ready': {
          pending.value = false
          sync()
          place(true)
          break
        }
        case 'v0:sandbox:size': {
          const next = event.data.height
          const changed = height.value !== next

          height.value = next

          // The example as it comes up, with nothing spilling out of it: that
          // is the box worth reserving next time. Once taken, it is not
          // revisited — later measurements are the reader, not the example.
          if (!rested && !event.data.grown) {
            rested = true
            saved.value = event.data.height
          }

          // The box the sandbox pins to is the one this height produces.
          // An unchanged height must not reply — the reply measures again.
          if (changed) nextTick(() => place())
          break
        }
        // A fixed overlay is laid out against the frame's viewport, so inline it
        // can only ever be shown clipped. Promoting the frame to the page
        // viewport lets the modal and its backdrop cover the docs page the way
        // they would in a real app, while the example's CSS stays in its own
        // document. The placeholder holds the inline box open meanwhile, so
        // nothing reflows and the page keeps its scroll position.
        case 'v0:sandbox:overlay': {
          if (event.data.open) {
            claim(event.data.tier)
            overlay.value = true
            tier.value = event.data.tier
            shape(event.data.rects)
          } else {
            release()
          }

          // Correct any staleness now that the frame has left the flow; the
          // placeholder keeps its geometry either way. Force the post: this
          // box is the ack that the frame has settled, even when the
          // placeholder did not move.
          nextTick(() => place(true))
          break
        }
        // A menu can resize under its own content while it stays open, and a
        // dropdown opened inside a modal escalates float to overlay.
        case 'v0:sandbox:rects': {
          claim(event.data.tier)
          tier.value = event.data.tier
          shape(event.data.rects)
          break
        }
      }
    })

    // Clipped-away regions are not hit-testable, so a click on the docs page
    // never reaches the sandbox — hand it over, or an open menu would sit there
    // while the reader clicks around it.
    useEventListener(document, 'pointerdown', (event: PointerEvent) => {
      if (!overlay.value || event.target === frame.value) return

      post({ type: 'v0:sandbox:dismiss' })
    })

    // A resize moves the box the pinned content sits on. So does a scroll: the
    // clipped frame no longer swallows the page's wheel events, and the page
    // can scroll itself anyway (hash jumps, scroll-spy), which would leave the
    // pinned content stranded at the coordinates it was promoted with.
    useEventListener(window, 'resize', place)
    useEventListener(window, 'scroll', () => {
      if (overlay.value) place()
    }, { passive: true })
  }
</script>

<template>
  <DocsGenesisExample
    v-if="!framed"
    :id
    :collapse
    :disable-resize
    :file-orders
    :file-path
    :file-paths
    modes-only
    :peek
    :theme="inlineTheme"
    :title
  >
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
  </DocsGenesisExample>

  <DocsGenesisExample
    v-else
    :id
    :code
    :collapse
    :disable-resize
    :file="name"
    :file-orders
    :files
    modes-only
    :peek
    :title
  >
    <div
      :aria-busy="pending || undefined"
      class="relative w-full overflow-hidden rounded-2xl"
      :style="[surface, { height: `${height}px` }]"
    >
      <iframe
        ref="frame"
        :class="overlay
          ? 'fixed inset-0 z-[9999] h-full w-full border-0'
          : 'absolute inset-0 h-full w-full rounded-2xl border-0'"
        loading="lazy"
        :src
        :style="[surface, overlay && tier !== 'overlay' && clip ? { clipPath: `path('${clip}')` } : undefined]"
        :title="`${name} example`"
      />

      <div
        v-if="pending"
        aria-hidden="true"
        class="docs-sandbox-pulse"
      />
    </div>

    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
  </DocsGenesisExample>
</template>

<style scoped>
  /* Animate background, never opacity/filter/transform: those create a
     stacking context that kills `backdrop-filter` on the fixed app bar
     (same `.app-shell-content` context). */
  .docs-sandbox-pulse {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: color-mix(in srgb, CanvasText 6%, transparent);
    animation: docs-sandbox-pulse 1.1s ease-in-out infinite;
  }

  @keyframes docs-sandbox-pulse {
    50% { background: color-mix(in srgb, CanvasText 14%, transparent); }
  }

  @media (prefers-reduced-motion: reduce) {
    .docs-sandbox-pulse {
      animation: none;
    }
  }
</style>
