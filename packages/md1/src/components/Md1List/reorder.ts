/**
 * The reorder engine behind `Md1List.Reorder`: the lists: controls page's
 * reorder handle, which "allows dragging the item to other locations within
 * the list". The page shows a pointer drag; Material Design 1 adds the
 * keyboard path its notes ask for (move up and down on the handle) and a
 * polite announcement of every move.
 *
 * The order is the consumer's `v-model:order` array. `createSortable` holds
 * it as tickets and performs the move; the new array is written back, and
 * the consumer's `v-for` over it moves the rows. A pointer drag sorts live:
 * each time the pointer crosses a row's midpoint the order is written, and
 * the rows part around the lifted one (motion page: "material can push
 * other material out of the way"). Escape, or a release outside the list,
 * puts everything back where the drag found it. `useDragDrop` with only the
 * pointer adapter carries the mouse and touch drag; its keyboard adapter
 * nudges a point by pixels, which is not "one position up", so the handle
 * owns its keys instead (v0's Kanban does the same).
 *
 * The insertion gap is resolved from layout geometry (`offsetTop`), not
 * painted rects: mid-sort the lifted row rides a pointer transform and the
 * parting rows may ride a consumer's move transition, so painted boxes lie
 * while layout boxes hold still.
 *
 * Two invariants keep a consumer `<TransitionGroup>` honest while it
 * animates the parting rows (the package draws no motion of its own). The
 * lifted row's painted box never changes across a live move — the pointer
 * offset rebases in the same flush as its slot shifts — so the FLIP sees it
 * as unmoved and leaves its transform alone. And a pointer drag holds no
 * focus, because detaching a focused row fires blur synchronously inside
 * Vue's patch, where a reactive listener (the handle's own ripple releasing
 * its ink) re-renders the group between its two position samples and erases
 * the parting motion.
 */

// Framework
import { clamp, createSortable, IN_BROWSER, isNull, isUndefined, PointerAdapter, useDragDrop, useEventListener } from '@vuetify/v0'

// Utilities
import { nextTick, shallowRef, toRef, toValue, watch } from 'vue'

// Types
import type { DragDropContext, ID, LocaleContext } from '@vuetify/v0'
import type { Ref } from 'vue'

export interface Md1ListDrag {
  type: 'md1-list-item'
  value: unknown
}

export interface Md1ListReorder {
  /** The drag-and-drop context the handles register on. */
  dnd: DragDropContext<Md1ListDrag>
  /** Zero-based position of a value in the order, -1 when it is not in it. */
  index: (value: unknown) => number
  /** Number of rows in the order. */
  size: Readonly<Ref<number>>
  /** The value under a pointer drag, undefined otherwise. */
  dragging: Readonly<Ref<unknown>>
  /** How far the pointer has carried the lifted row from its current slot, in px. */
  offset: Readonly<Ref<number>>
  /** Move a value to a position and announce it. Returns false when nothing moved. */
  move: (value: unknown, to: number, name: string) => boolean
  /** The polite live region's text. */
  message: Readonly<Ref<string>>
}

export interface Md1ListReorderOptions {
  order: Ref<unknown[] | undefined>
  el: () => HTMLElement | null
  locale: LocaleContext
  /** The name of a value for announcements, from its handle. */
  name: (value: unknown) => string
}

export function createMd1ListReorder (options: Md1ListReorderOptions): Md1ListReorder {
  const { order, el, locale, name } = options

  const sortable = createSortable()
  const message = shallowRef('')

  function find (value: unknown): ID | undefined {
    return sortable.browse(value)?.[0]
  }

  // The bound array wins: rebuild the tickets whenever it changes from outside.
  watch(() => [...(order.value ?? [])], list => {
    sortable.clear()
    sortable.onboard(list.map(value => ({ value })))
  }, { immediate: true })

  // Read from the bound array, not the tickets, so a row's position is reactive.
  function index (value: unknown): number {
    return order.value?.indexOf(value) ?? -1
  }

  // Cleared first so the same sentence twice in a row is announced twice.
  function announce (text: string) {
    message.value = ''
    nextTick(() => {
      message.value = text
    })
  }

  // The tickets, not the bound array: a write to the model only reads back
  // once the consumer re-renders, while the sortable moves synchronously.
  function spot (value: unknown): number {
    return sortable.values().findIndex(ticket => ticket.value === value)
  }

  function said (label: string, position: number) {
    const size = sortable.size

    announce(locale.ti('Md1.reordered', { item: label, position, size }) ?? `${label} moved to position ${position} of ${size}`)
  }

  // A silent move: live sorting writes the order on every crossing, and one
  // sentence per crossing would bury the live region; the drop speaks once.
  // Returns the slot the value landed in, -1 when nothing moved.
  function shuffle (value: unknown, to: number): number {
    const id = find(value)

    if (isUndefined(id)) return -1

    const from = spot(value)
    const target = clamp(to, 0, sortable.size - 1)

    if (target === from) return -1

    sortable.move(id, target)
    order.value = sortable.values().map(ticket => ticket.value)

    return target
  }

  function move (value: unknown, to: number, label: string): boolean {
    const target = shuffle(value, to)

    if (target === -1) return false

    said(label, target + 1)

    return true
  }

  /** The order as the drag found it, put back when the drag cancels. */
  let snapshot: unknown[] | null = null

  /** The lifted row's resting `offsetTop` when the drag began. */
  let anchor = 0

  /** How far live sorting has moved the lifted row's own slot, in px. */
  const shift = shallowRef(0)

  const dnd = useDragDrop<Md1ListDrag>({
    adapters: [new PointerAdapter({ threshold: 4 })],
    // Synchronous with the start: the same pointer move that starts the drag
    // may already cross a midpoint and write the order, so a watcher on the
    // active drag would snapshot too late.
    onBeforeStart (drag) {
      // The press focused the handle, and live sorting detaches its row's
      // DOM node, which would fire blur inside Vue's patch (see above).
      toValue(dnd.draggables.get(drag.id)?.el)?.blur()

      snapshot = [...(order.value ?? [])]
      shift.value = 0
      anchor = row(drag.id)?.offsetTop ?? 0
    },
    onMove (drag) {
      if (drag.via !== 'pointer' || drag.over !== zone.id) return

      part(drag.id, drag.value, drag.current.y)
    },
    onDrop (drag) {
      // The order is already live; the release is the commitment.
      const back = snapshot
      const at = spot(drag.value)

      snapshot = null

      if (!isNull(back) && at !== -1 && at !== back.indexOf(drag.value)) said(name(drag.value), at + 1)
    },
    onCancel (drag) {
      const back = snapshot

      snapshot = null

      if (isNull(back) || !sortable.values().some((ticket, at) => ticket.value !== back[at])) return

      order.value = back

      const position = back.indexOf(drag.value) + 1
      const size = back.length
      const label = name(drag.value)

      announce(locale.ti('Md1.reorderCancelled', { item: label, position, size }) ?? `${label} returned to position ${position} of ${size}`)
    },
  })

  const zone = dnd.zones.register({
    el,
    accept: ['md1-list-item'],
    orientation: 'vertical',
  })

  /** A dragged row's element, through its handle. */
  function row (id: ID): HTMLElement | null {
    const handle = toValue(dnd.draggables.get(id)?.el)

    return handle?.closest<HTMLElement>('.md1-list__item') ?? null
  }

  /**
   * Live sorting: resolve the gap under the pointer from the rows' layout
   * boxes, and when it is not the lifted row's own, move it there at once.
   * After the rows part, the lifted row's slot has moved under it, so the
   * pointer offset rebases by the displacement to keep it under the finger.
   */
  function part (id: ID, value: unknown, y: number): void {
    const host = el()

    if (isNull(host)) return

    const rows = [...host.querySelectorAll<HTMLElement>(':scope > .md1-list__item')]

    if (rows.length === 0) return

    const base = rows[0]!.offsetParent?.getBoundingClientRect().top ?? 0

    let gap = rows.length

    for (const [at, tile] of rows.entries()) {
      if (y < base + tile.offsetTop + tile.offsetHeight / 2) {
        gap = at
        break
      }
    }

    const from = spot(value)

    if (from === -1) return

    // A gap past the row's own one is one slot further down than it will land.
    const target = gap > from ? gap - 1 : gap

    if (target === from || shuffle(value, target) === -1) return

    // Rebase in the same flush as the move: the lifted row's painted box must
    // not change across the patch, or a consumer TransitionGroup FLIPs it —
    // overwriting the pointer transform — and a late rebase leaves it a frame
    // behind the finger. The landing top is projected from the current
    // layout: taking a lower slot, the row lands where that slot's row ends
    // once everything above has parted; taking a higher one, that row's top.
    const slot = rows[target]
    const self = rows[from]

    if (!isUndefined(slot) && !isUndefined(self)) {
      shift.value = (target > from
        ? slot.offsetTop + slot.offsetHeight - self.offsetHeight
        : slot.offsetTop) - anchor
    }

    // The layout stays the authority: uneven margins can defeat the
    // projection, so the settled offsetTop corrects it a tick later (a
    // no-op write when the projection held).
    nextTick(() => {
      const lifted = row(id)

      if (!isNull(lifted)) shift.value = lifted.offsetTop - anchor
    })
  }

  const dragging = toRef(() => dnd.active.value?.via === 'pointer' ? dnd.active.value.value : undefined)
  const offset = toRef(() => isUndefined(dragging.value) ? 0 : (dnd.active.value?.delta.y ?? 0) - shift.value)

  // The pointer adapter has no key of its own; Escape mid-drag cancels.
  if (IN_BROWSER) {
    useEventListener(document, 'keydown', event => {
      if (event.key !== 'Escape' || isUndefined(dragging.value)) return

      event.preventDefault()
      dnd.cancel()
    })
  }

  return {
    dnd,
    index,
    size: toRef(() => order.value?.length ?? 0),
    dragging,
    offset,
    move,
    message,
  }
}
