export { default as DatePickerActivator } from './DatePickerActivator.vue'
export { default as DatePickerContent } from './DatePickerContent.vue'
export { default as DatePickerDay } from './DatePickerDay.vue'
export { default as DatePickerDescription } from './DatePickerDescription.vue'
export { default as DatePickerError } from './DatePickerError.vue'
export { default as DatePickerField } from './DatePickerField.vue'
export { default as DatePickerGrid } from './DatePickerGrid.vue'
export { default as DatePickerHiddenInput } from './DatePickerHiddenInput.vue'
export { default as DatePickerNext } from './DatePickerNext.vue'
export { default as DatePickerPreset } from './DatePickerPreset.vue'
export { default as DatePickerPrev } from './DatePickerPrev.vue'
export { provideDatePickerRoot, useDatePickerRoot } from './DatePickerRoot.vue'
export { default as DatePickerRoot } from './DatePickerRoot.vue'
export { default as DatePickerTitle } from './DatePickerTitle.vue'

export type { DatePickerActivatorProps, DatePickerActivatorSlotProps } from './DatePickerActivator.vue'
export type { DatePickerContentProps, DatePickerContentSlotProps } from './DatePickerContent.vue'
export type { DatePickerDayProps, DatePickerDaySlotProps } from './DatePickerDay.vue'
export type { DatePickerDescriptionProps, DatePickerDescriptionSlotProps } from './DatePickerDescription.vue'
export type { DatePickerErrorProps, DatePickerErrorSlotProps } from './DatePickerError.vue'
export type { DatePickerFieldProps, DatePickerFieldSlotProps } from './DatePickerField.vue'
export type { DatePickerGridBoundary, DatePickerGridProps, DatePickerGridSlotProps } from './DatePickerGrid.vue'
export type { DatePickerHiddenInputProps } from './DatePickerHiddenInput.vue'
export type { DatePickerNextProps, DatePickerNextSlotProps } from './DatePickerNext.vue'
export type { DatePickerPresetProps, DatePickerPresetSlotProps } from './DatePickerPreset.vue'
export type { DatePickerPrevProps, DatePickerPrevSlotProps } from './DatePickerPrev.vue'
export type { DatePickerRootContext, DatePickerRootProps, DatePickerRootSlotProps } from './DatePickerRoot.vue'
export type { DatePickerTitleProps, DatePickerTitleSlotProps } from './DatePickerTitle.vue'

// Context
import Activator from './DatePickerActivator.vue'
import Content from './DatePickerContent.vue'
import Day from './DatePickerDay.vue'
import Description from './DatePickerDescription.vue'
import Error from './DatePickerError.vue'
import Field from './DatePickerField.vue'
import Grid from './DatePickerGrid.vue'
import HiddenInput from './DatePickerHiddenInput.vue'
import Next from './DatePickerNext.vue'
import Preset from './DatePickerPreset.vue'
import Prev from './DatePickerPrev.vue'
import Root from './DatePickerRoot.vue'
import Title from './DatePickerTitle.vue'

/**
 * Month grid for picking a day.
 *
 * The value is `YYYY-MM-DD`. Open the grid from Activator, and render one
 * Day for each cell Grid provides.
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 *   import { DatePicker } from '@vuetify/v0'
 *   import { shallowRef } from 'vue'
 *
 *   const value = shallowRef<string>()
 * </script>
 *
 * <template>
 *   <DatePicker.Root v-model="value" month="2026-08">
 *     <DatePicker.Field />
 *     <DatePicker.Activator>Open</DatePicker.Activator>
 *     <DatePicker.Content>
 *       <DatePicker.Grid v-slot="{ weekdays, weeks }">
 *         <div role="row">
 *           <span v-for="(name, index) in weekdays" :key="index" role="columnheader">{{ name }}</span>
 *         </div>
 *         <div v-for="(week, index) in weeks" :key="index" role="row">
 *           <DatePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
 *         </div>
 *       </DatePicker.Grid>
 *     </DatePicker.Content>
 *   </DatePicker.Root>
 * </template>
 * ```
 */
export const DatePicker = {
  /**
   * Group that owns the date value.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Root v-model="value" month="2026-08" />
   * </template>
   * ```
   */
  Root,
  /**
   * Text field for the canonical day. Commits on blur.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Root v-model="value">
   *     <DatePicker.Field />
   *   </DatePicker.Root>
   * </template>
   * ```
   */
  Field,
  /**
   * Button that opens the month popover.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Root v-model="value">
   *     <DatePicker.Activator>Open</DatePicker.Activator>
   *   </DatePicker.Root>
   * </template>
   * ```
   */
  Activator,
  /**
   * Popover panel. Put the grid inside it.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Root v-model="value">
   *     <DatePicker.Activator>Open</DatePicker.Activator>
   *     <DatePicker.Content />
   *   </DatePicker.Root>
   * </template>
   * ```
   */
  Content,
  /**
   * Previous month.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Prev>Previous</DatePicker.Prev>
   * </template>
   * ```
   */
  Prev,
  /**
   * Next month.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Next>Next</DatePicker.Next>
   * </template>
   * ```
   */
  Next,
  /**
   * Month and year caption. The grid uses it as its accessible name.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Title />
   * </template>
   * ```
   */
  Title,
  /**
   * Month grid. One tab stop. Render a Day for each cell in `weeks`.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Grid v-slot="{ weeks }">
   *     <div v-for="(week, index) in weeks" :key="index" role="row">
   *       <DatePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
   *     </div>
   *   </DatePicker.Grid>
   * </template>
   * ```
   */
  Grid,
  /**
   * One day. Pass the cell's `iso`.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Day iso="2026-08-12" />
   * </template>
   * ```
   */
  Day,
  /**
   * Writes a named selection.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Preset id="today" />
   * </template>
   * ```
   */
  Preset,
  /**
   * Help text. While it is mounted, the field points at it.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Description>Trip dates</DatePicker.Description>
   * </template>
   * ```
   */
  Description,
  /**
   * Validation messages.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Error v-slot="{ errors }">
   *     <span v-for="item in errors" :key="item">{{ item }}</span>
   *   </DatePicker.Error>
   * </template>
   * ```
   */
  Error,
  /**
   * Hidden input that Root renders when you set `name`.
   *
   * @example
   * ```vue
   * <template>
   *   <DatePicker.Root v-model="value" name="day" />
   * </template>
   * ```
   */
  HiddenInput,
}
