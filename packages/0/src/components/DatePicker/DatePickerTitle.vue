/**
 * @module DatePickerTitle
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Month and year caption. While it is mounted, the grid uses it as its
 * accessible name.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Utilities
  import { mergeProps, onBeforeUnmount, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface DatePickerTitleProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerTitleSlotProps {
    /** Month and year caption. */
    label: string
    /** Attributes for the caption. */
    attrs: {
      id: string
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerTitle', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerTitleSlotProps) => any
  }>()

  const {
    as = 'div',
    renderless,
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerTitleProps>()

  const root = useDatePickerRoot(namespace)
  const id = `${root.id}-title`

  root.titleId.value = id

  onBeforeUnmount(() => {
    if (root.titleId.value === id) root.titleId.value = undefined
  })

  const slotProps = toRef((): DatePickerTitleSlotProps => ({
    label: root.label.value,
    attrs: { id },
  }))
</script>

<template>
  <Atom
    v-bind="mergeProps(attrs, slotProps.attrs)"
    :as
    :renderless
  >
    <slot v-bind="slotProps">{{ slotProps.label }}</slot>
  </Atom>
</template>
