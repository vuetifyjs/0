export { default as DateRangePickerEnd } from './DateRangePickerEnd.vue'
export { default as DateRangePickerRoot } from './DateRangePickerRoot.vue'
export { default as DateRangePickerStart } from './DateRangePickerStart.vue'

export type { DateRangePickerEndProps, DateRangePickerEndSlotProps } from './DateRangePickerEnd.vue'
export type { DateRangePickerRootProps, DateRangePickerRootSlotProps } from './DateRangePickerRoot.vue'
export type { DateRangePickerStartProps, DateRangePickerStartSlotProps } from './DateRangePickerStart.vue'

// Components
import {
  DatePickerActivator,
  DatePickerContent,
  DatePickerDay,
  DatePickerDescription,
  DatePickerError,
  DatePickerField,
  DatePickerGrid,
  DatePickerHiddenInput,
  DatePickerNext,
  DatePickerPreset,
  DatePickerPrev,
  DatePickerTitle,
} from '#v0/components/DatePicker'

// Context
import End from './DateRangePickerEnd.vue'
import Root from './DateRangePickerRoot.vue'
import Start from './DateRangePickerStart.vue'

/**
 * Month grid for picking a start and an end.
 *
 * The value is `{ start, end }`. The field text is
 * `YYYY-MM-DD/YYYY-MM-DD`. Grid parts are the DatePicker parts.
 *
 * @see https://0.vuetifyjs.com/components/forms/date-range-picker
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 *   import { DateRangePicker } from '@vuetify/v0'
 *   import { shallowRef } from 'vue'
 *
 *   const value = shallowRef<{ start?: string, end?: string }>()
 * </script>
 *
 * <template>
 *   <DateRangePicker.Root v-model="value" month="2026-08">
 *     <DateRangePicker.Start />
 *     <DateRangePicker.End />
 *     <DateRangePicker.Grid v-slot="{ weekdays, weeks }">
 *       <div role="row">
 *         <span v-for="(name, index) in weekdays" :key="index" role="columnheader">{{ name }}</span>
 *       </div>
 *       <div v-for="(week, index) in weeks" :key="index" role="row">
 *         <DateRangePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
 *       </div>
 *     </DateRangePicker.Grid>
 *   </DateRangePicker.Root>
 * </template>
 * ```
 */
export const DateRangePicker = {
  /**
   * Group that owns the range. Mode is range.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Root v-model="value" month="2026-08" />
   * </template>
   * ```
   */
  Root,
  /**
   * Field for the start day.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Start />
   * </template>
   * ```
   */
  Start,
  /**
   * Field for the end day.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.End />
   * </template>
   * ```
   */
  End,
  /**
   * Shared field. Pass `side` to edit the whole value, the start, or the end.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Field side="start" />
   * </template>
   * ```
   */
  Field: DatePickerField,
  /**
   * Button that opens the month popover.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Activator>Open</DateRangePicker.Activator>
   * </template>
   * ```
   */
  Activator: DatePickerActivator,
  /**
   * Popover panel.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Content />
   * </template>
   * ```
   */
  Content: DatePickerContent,
  /**
   * Previous month.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Prev>Previous</DateRangePicker.Prev>
   * </template>
   * ```
   */
  Prev: DatePickerPrev,
  /**
   * Next month.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Next>Next</DateRangePicker.Next>
   * </template>
   * ```
   */
  Next: DatePickerNext,
  /**
   * Month and year caption.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Title />
   * </template>
   * ```
   */
  Title: DatePickerTitle,
  /**
   * Month grid.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Grid v-slot="{ weeks }">
   *     <div v-for="(week, index) in weeks" :key="index" role="row">
   *       <DateRangePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
   *     </div>
   *   </DateRangePicker.Grid>
   * </template>
   * ```
   */
  Grid: DatePickerGrid,
  /**
   * One day. Pass the cell's `iso`.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Day iso="2026-08-12" />
   * </template>
   * ```
   */
  Day: DatePickerDay,
  /**
   * Writes a named selection.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Preset id="last-7" />
   * </template>
   * ```
   */
  Preset: DatePickerPreset,
  /**
   * Help text.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Description>Choose a start and an end.</DateRangePicker.Description>
   * </template>
   * ```
   */
  Description: DatePickerDescription,
  /**
   * Validation messages.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.Error />
   * </template>
   * ```
   */
  Error: DatePickerError,
  /**
   * Hidden input that Root renders when you set `name`.
   *
   * @example
   * ```vue
   * <template>
   *   <DateRangePicker.HiddenInput />
   * </template>
   * ```
   */
  HiddenInput: DatePickerHiddenInput,
}
