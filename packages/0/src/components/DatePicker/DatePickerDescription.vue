/**
 * @module DatePickerDescription
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Help text for the picker. While it is mounted, the group and the field
 * point at it with `aria-describedby`.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Utilities
  import { useId } from '#v0/utilities'
  import { mergeProps, onBeforeUnmount, toRef, useAttrs } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface DatePickerDescriptionProps extends AtomProps {
    /** Unique identifier. The component generates one when you pass none. */
    id?: string
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerDescriptionSlotProps {
    /** Id of the description element. */
    id: string
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerDescription', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerDescriptionSlotProps) => any
  }>()

  const {
    as = 'span',
    renderless,
    id = useId(),
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerDescriptionProps>()

  const root = useDatePickerRoot(namespace)
  const ticket = root.input.descriptions.register({ id })

  onBeforeUnmount(() => ticket.unregister())

  const slotProps = toRef((): DatePickerDescriptionSlotProps => ({
    id: root.input.descriptionId,
  }))
</script>

<template>
  <Atom
    v-bind="mergeProps(attrs, { id: slotProps.id })"
    :as
    :renderless
  >
    <slot v-bind="slotProps" />
  </Atom>
</template>
