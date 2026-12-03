/**
 * @module DateRangePickerStart
 *
 * @see https://0.vuetifyjs.com/components/forms/date-range-picker
 *
 * @remarks
 * Field for the start of the range. `side` is fixed, so a forwarded `side`
 * cannot point it at the whole value.
 */

<script lang="ts">
  // Components
  import { DatePickerField } from '#v0/components/DatePicker'

  // Utilities
  import { mergeProps, useAttrs } from 'vue'

  // Types
  import type { DatePickerFieldProps, DatePickerFieldSlotProps } from '#v0/components/DatePicker'

  export type DateRangePickerStartProps = Omit<DatePickerFieldProps, 'side'>

  export type DateRangePickerStartSlotProps = DatePickerFieldSlotProps
</script>

<script setup lang="ts">
  defineOptions({ name: 'DateRangePickerStart', inheritAttrs: false })

  const attrs = useAttrs()
  const props = defineProps<DateRangePickerStartProps>()

  defineSlots<{
    default: (props: DatePickerFieldSlotProps) => any
  }>()
</script>

<template>
  <DatePickerField v-bind="mergeProps(attrs, props)" side="start">
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </DatePickerField>
</template>
