/**
 * @module DatePickerHiddenInput
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Hidden native input for form submission. Root renders it when you set
 * `name`. Submits the canonical text, or an empty string when nothing
 * is selected.
 */

<script lang="ts">
  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Utilities
  import { toRef } from 'vue'

  export interface DatePickerHiddenInputProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerHiddenInput' })

  const {
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerHiddenInputProps>()

  const root = useDatePickerRoot(namespace)

  const name = toRef(() => root.name.value)
  const value = toRef(() => root.text.value)
  const form = toRef(() => root.form.value)
  const isDisabled = toRef(() => root.isDisabled.value)
</script>

<template>
  <input
    :disabled="isDisabled || undefined"
    :form
    inert
    :name
    tabindex="-1"
    type="hidden"
    :value
  >
</template>
