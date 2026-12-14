/**
 * @module DatePickerDay
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * One day cell. It is not a tab stop. The grid points at it with
 * `aria-activedescendant`. A click selects the day when it belongs to the
 * visible month and the grid has not disabled it. A spill day is not a
 * selection, unless that day is also in another visible month.
 * `aria-disabled` covers a spill day that is not. `data-disabled` stays the
 * grid's own disabled flag, so the two attributes do not collapse.
 * `data-mark` is `start`, `end`, `between`, or `day` when the cell is selected.
 * `data-weekend` marks a weekend day from the locale. Saturday and Sunday
 * is the default. `showAdjacentMonths` false leaves a spill day empty.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Utilities
  import { isUndefined } from '#v0/utilities'
  import { mergeProps, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'
  import type { CalendarCell } from '#v0/composables/createCalendar'

  export interface DatePickerDayProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
    /** `YYYY-MM-DD` of the cell to render. */
    iso: string
    /**
     * `YYYY-MM` of the page this cell is on. Pass the page anchor when more
     * than one month is visible, so a spill day stays outside and the in-month
     * cell keeps the id.
     */
    page?: string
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
    /** Whether a spill day is left empty. */
    isHidden: boolean
    /** Whether the day is a weekend in the active locale. */
    isWeekend: boolean
    /** Whether the grid's active descendant is this day. */
    isFocused: boolean
    /** Attributes for the cell. */
    attrs: {
      'id': string | undefined
      'role': 'gridcell'
      'aria-selected': boolean
      'aria-disabled': boolean
      'aria-hidden': true | undefined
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
    page,
  } = defineProps<DatePickerDayProps>()

  const root = useDatePickerRoot(namespace)

  function inMonth (): CalendarCell | undefined {
    for (const item of root.pages.value) {
      for (const week of item.weeks) {
        for (const cell of week) {
          if (cell.iso === iso && !cell.outside) return cell
        }
      }
    }

    return undefined
  }

  function lookup (): CalendarCell | undefined {
    let spill: CalendarCell | undefined

    for (const item of root.pages.value) {
      if (!isUndefined(page) && item.anchor !== page) continue

      for (const week of item.weeks) {
        for (const cell of week) {
          if (cell.iso !== iso) continue
          if (!cell.outside) return cell

          spill ??= cell
        }
      }
    }

    return spill
  }

  function onClick () {
    if (root.isDisabled.value) return

    const cell = lookup()

    if (!cell || cell.disabled) return

    if (cell.outside && !root.showAdjacentMonths.value) return

    if (cell.outside) {
      const twin = inMonth()

      if (isUndefined(twin) || twin.disabled) return
    }

    root.select(iso)
  }

  const slotProps = toRef((): DatePickerDaySlotProps => {
    const cell = lookup()
    const selected = cell?.selected === true
    const shut = !cell || cell.disabled || root.isDisabled.value
    const today = cell?.today === true
    const outside = cell?.outside === true
    const hidden = outside && !root.showAdjacentMonths.value
    const focused = cell?.focused === true
    const weekend = cell?.weekend === true
    const day = cell?.day ?? Number(iso.slice(8, 10))
    const twin = outside ? inMonth() : undefined
    const selectable = !isUndefined(twin) && !twin.disabled && !shut

    return {
      day,
      iso,
      isSelected: selected,
      mark: cell?.mark,
      isDisabled: shut || outside,
      isToday: today,
      isOutside: outside,
      isHidden: hidden,
      isWeekend: weekend,
      isFocused: focused,
      attrs: {
        'id': isUndefined(twin) ? `${root.id}-day-${iso}` : undefined,
        'role': 'gridcell',
        'aria-selected': selected,
        'aria-disabled': shut || (outside && !selectable),
        'aria-hidden': hidden || undefined,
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
    <slot v-if="!slotProps.isHidden" v-bind="slotProps">{{ slotProps.day }}</slot>
  </Atom>
</template>
