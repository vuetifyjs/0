/**
 * @module DatePickerPrev
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Pages to the previous month. Disabled on the first month, and while the
 * control is disabled. Readonly still pages.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Composables
  import { useLocale } from '#v0/composables/useLocale'

  // Utilities
  import { mergeProps, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface DatePickerPrevProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerPrevSlotProps {
    /** Whether the button does nothing. */
    isDisabled: boolean
    /** Attributes for the button. */
    attrs: {
      'type': 'button' | undefined
      'role': 'button' | undefined
      'tabindex': number
      'aria-label': string
      'aria-controls': string
      'aria-disabled': boolean | undefined
      'disabled': true | undefined
      'data-disabled': true | undefined
      'onClick': () => void
      'onKeydown': ((event: KeyboardEvent) => void) | undefined
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerPrev', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerPrevSlotProps) => any
  }>()

  const {
    as = 'button',
    renderless,
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerPrevProps>()

  const root = useDatePickerRoot(namespace)
  const catalog = useLocale()

  const isDisabled = toRef(() => root.isDisabled.value || root.isFirst.value)

  function onClick () {
    if (isDisabled.value) return

    root.prev()
  }

  function onKeydown (event: KeyboardEvent) {
    if (isDisabled.value) return
    if (event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()
    onClick()
  }

  const slotProps = toRef((): DatePickerPrevSlotProps => {
    const button = as === 'button'
    const blocked = isDisabled.value

    return {
      isDisabled: blocked,
      attrs: {
        'type': button ? 'button' : undefined,
        'role': button ? undefined : 'button',
        'tabindex': blocked ? -1 : 0,
        'aria-label': catalog.ti('DatePicker.previous') ?? 'Previous month',
        'aria-controls': `${root.id}-grid`,
        'aria-disabled': button ? undefined : blocked,
        'disabled': button && blocked ? true : undefined,
        'data-disabled': blocked || undefined,
        onClick,
        'onKeydown': button ? undefined : onKeydown,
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
