/**
 * @module DatePickerGrid
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * One tab stop for the month. Arrow keys move a day, Home and End move to
 * the week edges, PageUp and PageDown change the month, and Shift plus
 * those keys change the year. Days are not tabbable. The grid names itself
 * with the title when Title is mounted, and with the month label otherwise.
 * A missing `aria-labelledby` id would override that label.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Composables
  import { useRtl } from '#v0/composables/useRtl'

  // Utilities
  import { mergeProps, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'
  import type { CalendarCell } from '#v0/composables/createCalendar'

  export interface DatePickerGridProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerGridSlotProps {
    /** Rows of the visible month, including spill days. */
    weeks: CalendarCell[][]
    /** Weekday names, in column order. */
    weekdays: string[]
    /** Whether the control is disabled. */
    isDisabled: boolean
    /** Attributes for the grid. */
    attrs: {
      'id': string
      'role': 'grid'
      'tabindex': number
      'aria-labelledby': string | undefined
      'aria-label': string | undefined
      'aria-activedescendant': string | undefined
      'aria-disabled': boolean | undefined
      'aria-readonly': true | undefined
      'data-disabled': true | undefined
      'onKeydown': (event: KeyboardEvent) => void
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerGrid', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerGridSlotProps) => any
  }>()

  const {
    as = 'div',
    renderless,
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerGridProps>()

  const root = useDatePickerRoot(namespace)
  const { isRtl } = useRtl()

  function weekEdge (last: boolean) {
    const focused = root.focused.value

    for (const week of root.month.value.weeks) {
      if (!week.some(cell => cell.iso === focused)) continue

      const cell = week[last ? week.length - 1 : 0]

      if (cell) root.focus(cell.iso)

      return
    }
  }

  function onKeydown (event: KeyboardEvent) {
    if (root.isDisabled.value) return

    const step = isRtl.value ? -1 : 1
    const key = event.key

    if (key === 'ArrowLeft') {
      event.preventDefault()
      root.move('day', -step)

      return
    }

    if (key === 'ArrowRight') {
      event.preventDefault()
      root.move('day', step)

      return
    }

    if (key === 'ArrowUp') {
      event.preventDefault()
      root.move('week', -1)

      return
    }

    if (key === 'ArrowDown') {
      event.preventDefault()
      root.move('week', 1)

      return
    }

    if (key === 'Home') {
      event.preventDefault()
      weekEdge(false)

      return
    }

    if (key === 'End') {
      event.preventDefault()
      weekEdge(true)

      return
    }

    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault()

      const forward = key === 'PageDown'

      if (event.shiftKey) root.move('year', forward ? 1 : -1)
      else if (forward) root.next()
      else root.prev()

      return
    }

    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      root.select(root.focused.value)

      return
    }

    // A parent dialog should not also close.
    if (key === 'Escape' && root.open.value) {
      event.preventDefault()
      event.stopPropagation()
      root.hide()
    }
  }

  const slotProps = toRef((): DatePickerGridSlotProps => {
    const blocked = root.isDisabled.value
    const title = root.titleId.value

    return {
      weeks: root.month.value.weeks,
      weekdays: root.weekdays.value,
      isDisabled: blocked,
      attrs: {
        'id': `${root.id}-grid`,
        'role': 'grid',
        'tabindex': blocked ? -1 : 0,
        'aria-labelledby': title,
        'aria-label': title ? undefined : root.label.value,
        'aria-activedescendant': blocked ? undefined : `${root.id}-day-${root.focused.value}`,
        'aria-disabled': blocked,
        'aria-readonly': root.isReadonly.value || undefined,
        'data-disabled': blocked || undefined,
        onKeydown,
      },
    }
  })
</script>

<template>
  <Atom
    v-bind="mergeProps(attrs, slotProps.attrs)"
    :as
    :renderless
  >
    <slot v-bind="slotProps" />
  </Atom>
</template>
