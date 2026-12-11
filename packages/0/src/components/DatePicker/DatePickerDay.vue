/**
 * @module DatePickerDay
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * One day cell. It is not a tab stop. The grid points at it with
 * `aria-activedescendant`. A click selects the day when it belongs to the
 * visible month and the grid has not disabled it. A spill day is not a
 * selection. `aria-disabled` covers that day. `data-disabled` stays the
 * grid's own disabled flag, so the two attributes do not collapse.
 * `data-mark` is `start`, `end`, `between`, or `day` when the cell is selected.
 * `data-weekend` marks a weekend day from the locale. Saturday and Sunday
 * is the default.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Utilities
  import { mergeProps, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'
  import type { CalendarCell } from '#v0/composables/createCalendar'

  export interface DatePickerDayProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
    /** `YYYY-MM-DD` of the cell to render. */
    iso: string
  }

  export interface DatePickerDaySlotProps {
    /** Day of the month. */
    day: number
    /** `YYYY-MM-DD`. */
    iso: string
    /** Whether the day is selected, or lies inside a range. */
    isSelected: boolean
    /** `start`, `end`, `between`, or `day`. Absent when the day is not selected. */
    mark: CalendarCell['mark']
    /** Whether the day cannot be selected. */
    isDisabled: boolean
    /** Whether the day is today. */
    isToday: boolean
    /** Whether the day belongs to an adjacent month. */
    isOutside: boolean
    /** Whether the day is a weekend in the active locale. */
    isWeekend: boolean
    /** Whether the grid's active descendant is this day. */
    isFocused: boolean
    /** Attributes for the cell. */
    attrs: {
      'id': string
      'role': 'gridcell'
      'aria-selected': boolean
      'aria-disabled': boolean
      'data-mark': CalendarCell['mark']
      'data-selected': true | undefined
      'data-disabled': true | undefined
      'data-today': true | undefined
      'data-outside': true | undefined
      'data-weekend': true | undefined
      'data-focused': true | undefined
      'onClick': () => void
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerDay', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerDaySlotProps) => any
  }>()

  const {
    as = 'div',
    renderless,
    namespace = 'v0:date-picker',
    iso,
  } = defineProps<DatePickerDayProps>()

  const root = useDatePickerRoot(namespace)

  function lookup (): CalendarCell | undefined {
    for (const week of root.month.value.weeks) {
      for (const cell of week) {
        if (cell.iso === iso) return cell
      }
    }

    return undefined
  }

  function onClick () {
    if (root.isDisabled.value) return

    const cell = lookup()

    if (!cell || cell.disabled || cell.outside) return

    root.select(iso)
  }

  const slotProps = toRef((): DatePickerDaySlotProps => {
    const cell = lookup()
    const selected = cell?.selected === true
    const shut = !cell || cell.disabled || root.isDisabled.value
    const today = cell?.today === true
    const outside = cell?.outside === true
    const focused = cell?.focused === true
    const weekend = cell?.weekend === true
    const day = cell?.day ?? Number(iso.slice(8, 10))

    return {
      day,
      iso,
      isSelected: selected,
      mark: cell?.mark,
      isDisabled: shut || outside,
      isToday: today,
      isOutside: outside,
      isWeekend: weekend,
      isFocused: focused,
      attrs: {
        'id': `${root.id}-day-${iso}`,
        'role': 'gridcell',
        'aria-selected': selected,
        'aria-disabled': shut || outside,
        'data-mark': cell?.mark,
        'data-selected': selected || undefined,
        'data-disabled': shut || undefined,
        'data-today': today || undefined,
        'data-outside': outside || undefined,
        'data-weekend': weekend || undefined,
        'data-focused': focused || undefined,
        onClick,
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
    <slot v-bind="slotProps">{{ slotProps.day }}</slot>
  </Atom>
</template>
