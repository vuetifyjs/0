/**
 * @module DatePickerError
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Validation messages for the picker. Screen readers announce them
 * politely. While it is mounted and there are errors, the field points
 * at it with `aria-errormessage`.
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

  export interface DatePickerErrorProps extends AtomProps {
    /** Unique identifier. The component generates one when you pass none. */
    id?: string
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerErrorSlotProps {
    /** Current validation error messages. */
    errors: string[]
    /** Attributes for the error element. */
    attrs: {
      'id': string
      'aria-live': 'polite'
      'data-state': 'visible' | 'hidden'
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerError', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerErrorSlotProps) => any
  }>()

  const {
    as = 'span',
    renderless,
    id = useId(),
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerErrorProps>()

  const root = useDatePickerRoot(namespace)
  const errors = root.input.errors
  const ticket = root.input.fieldErrors.register({ id })

  onBeforeUnmount(() => ticket.unregister())

  const slotProps = toRef((): DatePickerErrorSlotProps => ({
    errors: errors.value,
    attrs: {
      'id': root.input.errorId,
      'aria-live': 'polite',
      'data-state': errors.value.length > 0 ? 'visible' : 'hidden',
    },
  }))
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
