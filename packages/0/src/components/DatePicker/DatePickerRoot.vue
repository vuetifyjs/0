/**
 * @module DatePickerRoot
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Owns the date value, the open state, and the popover. Field, grid, and
 * preset parts read this context. The month grid is `createCalendar`.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import DatePickerHiddenInput from './DatePickerHiddenInput.vue'

  // Composables
  import { createContext } from '#v0/composables/createContext'
  import { createDatePicker } from '#v0/composables/createDatePicker'
  import { useLocale } from '#v0/composables/useLocale'
  import { usePopover } from '#v0/composables/usePopover'

  // Utilities
  import { useId } from '#v0/utilities'
  import { mergeProps, shallowRef, toRef, useAttrs, useTemplateRef } from 'vue'

  // Types
  import type { AtomExpose, AtomProps } from '#v0/components/Atom'
  import type { CalendarDisabled, CalendarMode, CalendarValue, CalendarWeekdayFormat } from '#v0/composables/createCalendar'
  import type { DatePickerContext, DatePreset } from '#v0/composables/createDatePicker'
  import type { FormValidationRule } from '#v0/composables/createForm'
  import type { InputState } from '#v0/composables/createInput'
  import type { PopoverReturn } from '#v0/composables/usePopover'
  import type { RuleAlias, StandardSchemaV1 } from '#v0/composables/useRules'
  import type { MaybeArray } from '#v0/types'
  import type { Ref, ShallowRef } from 'vue'

  export interface DatePickerRootProps extends AtomProps {
    /** Namespace shared with the parts. @default 'v0:date-picker' */
    namespace?: string
    /** Ignore edits and refuse to open. @default false */
    disabled?: boolean
    /** Ignore edits. The popover can still open. @default false */
    readonly?: boolean
    /** `'single'` selects one day. `'range'` selects a start and an end. @default 'single' */
    mode?: CalendarMode
    /** Visible month, `YYYY-MM`. */
    month?: string
    /** Adjacent months, starting at `month`. @default 1 */
    months?: number
    /** Spill days are days. Set false when another calendar shows the next month. @default true */
    showAdjacentMonths?: boolean
    /** An arrow that leaves the visible months emits `boundary` instead of paging. @default false */
    noAutoNavigation?: boolean
    /** `YYYY-MM-DD`. Days before it are refused. */
    min?: string
    /** `YYYY-MM-DD`. Days after it are refused. */
    max?: string
    /** Days the grid refuses. This is not `disabled`. */
    days?: CalendarDisabled
    /** Week start. `0` is Sunday. */
    firstDayOfWeek?: number
    /** Pad the grid to six rows. @default false */
    fixedWeeks?: boolean
    /** A selected day cannot be cleared. @default false */
    mandatory?: boolean
    /** BCP 47 tag for the month title and weekday names. */
    locale?: string
    /** Weekday column labels. @default 'narrow' */
    weekdayFormat?: CalendarWeekdayFormat
    /** Omit for the built-in set. `[]` for none. An array replaces the built-in set. */
    presets?: readonly DatePreset[]
    /** Close after the selection becomes complete. @default true */
    close?: boolean
    /** Set it to submit the canonical value with a form. */
    name?: string
    /** Id of the form the hidden input belongs to, when it sits outside it. */
    form?: string
    /** Fail validation while the value is empty. Root reads it once, at setup. */
    required?: boolean
    /** Validation rules. Each receives the model value. Root reads them once, at setup. */
    rules?: (FormValidationRule | RuleAlias | StandardSchemaV1)[]
    /** Force the invalid state. @default false */
    error?: boolean
    /** Error messages that come before the ones the rules produce. */
    errorMessages?: MaybeArray<string>
    /** Namespace of the parent Form to register with. @default 'v0:form' */
    formNamespace?: string
    /** Id of the group element. */
    id?: string
    /** Accessible name for the group. Falls back to the locale catalog. */
    ariaLabel?: string
    /** Id of the element that labels the group. Replaces `ariaLabel`. */
    ariaLabelledby?: string
    /** Id of the element that describes the group. */
    ariaDescribedby?: string
  }

  export interface DatePickerRootSlotProps {
    /** Selected day, a range, or nothing. */
    value: CalendarValue
    /** Canonical field text. */
    text: string
    /** Whether the popover is open. */
    isOpen: boolean
    /** Presets the caller can render. */
    presets: readonly DatePreset[]
    /** Whether the control is disabled. */
    isDisabled: boolean
    /** Whether the control is readonly. */
    isReadonly: boolean
    /** Error messages: the manual ones, then the ones the rules produced. */
    errors: string[]
    /** Whether the value is valid, or `null` before the first validation. */
    isValid: boolean | null
    /** Attributes for the group element. */
    attrs: {
      'id': string
      'role': 'group'
      'aria-label': string | undefined
      'aria-labelledby': string | undefined
      'aria-describedby': string | undefined
      'aria-disabled': boolean | undefined
      'disabled': true | undefined
      'data-state': InputState
      'data-disabled': true | undefined
      'data-readonly': true | undefined
      'data-open': true | undefined
    }
  }

  export interface DatePickerRootContext extends DatePickerContext {
    /** Popover wired to `open`. Activator and Content attach to it. */
    readonly popover: PopoverReturn
    /** Id of the group element. Parts derive their ids from it. */
    readonly id: string
    /** Id of the mounted title, when Title is mounted. */
    readonly titleId: ShallowRef<string | undefined>
    /** Form field name. Root renders the hidden input while it has a value. */
    readonly name: Readonly<Ref<string | undefined>>
    /** Id of the form the hidden input belongs to. */
    readonly form: Readonly<Ref<string | undefined>>
    /** Spill days stay in the grid. */
    readonly showAdjacentMonths: Readonly<Ref<boolean>>
    /** An arrow that leaves the visible months emits `boundary` instead of paging. */
    readonly noAutoNavigation: Readonly<Ref<boolean>>
  }

  export const [useDatePickerRoot, provideDatePickerRoot] = /* @__PURE__ */ createContext<DatePickerRootContext>()
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerRoot', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerRootSlotProps) => any
  }>()

  defineEmits<{
    'update:model-value': [value: CalendarValue]
    'update:open': [value: boolean]
  }>()

  const {
    as = 'div',
    renderless,
    namespace = 'v0:date-picker',
    disabled = false,
    readonly: _readonly = false,
    mode = 'single',
    month,
    months = 1,
    showAdjacentMonths = true,
    noAutoNavigation = false,
    min,
    max,
    days,
    firstDayOfWeek,
    fixedWeeks = false,
    mandatory = false,
    locale: tag,
    weekdayFormat,
    presets,
    close = true,
    name,
    form,
    required,
    rules = [],
    error = false,
    errorMessages,
    formNamespace = 'v0:form',
    id = useId(),
    ariaLabel,
    ariaLabelledby,
    ariaDescribedby,
  } = defineProps<DatePickerRootProps>()

  const model = defineModel<CalendarValue>()
  const open = defineModel<boolean>('open', { default: false })
  const catalog = useLocale()

  const picker = createDatePicker({
    value: model,
    open,
    mode: toRef(() => mode),
    month: toRef(() => month),
    months: toRef(() => months),
    min: toRef(() => min),
    max: toRef(() => max),
    days: toRef(() => days),
    disabled: toRef(() => disabled),
    readonly: toRef(() => _readonly),
    firstDayOfWeek: toRef(() => firstDayOfWeek),
    fixedWeeks: toRef(() => fixedWeeks),
    mandatory: toRef(() => mandatory),
    locale: toRef(() => tag),
    weekdayFormat,
    presets: toRef(() => presets),
    close: toRef(() => close),
    id,
    name,
    form,
    formNamespace,
    required,
    rules,
    error: toRef(() => error),
    errorMessages: toRef(() => errorMessages),
  })

  const popover = usePopover({ isOpen: picker.open })
  const titleId = shallowRef<string | undefined>(undefined)

  const context: DatePickerRootContext = {
    ...picker,
    popover,
    id,
    titleId,
    name: toRef(() => name),
    form: toRef(() => form),
    showAdjacentMonths: toRef(() => showAdjacentMonths),
    noAutoNavigation: toRef(() => noAutoNavigation),
  }

  provideDatePickerRoot(namespace, context)

  const atomRef = useTemplateRef<AtomExpose>('atom')

  function described (): string | undefined {
    const own = picker.input.hasDescription.value ? picker.input.descriptionId : undefined

    return [ariaDescribedby, own].filter(Boolean).join(' ') || undefined
  }

  const slotProps = toRef((): DatePickerRootSlotProps => {
    const button = as === 'button'
    const blocked = picker.isDisabled.value

    return {
      value: picker.value.value,
      text: picker.text.value,
      isOpen: picker.open.value,
      presets: picker.presets.value,
      isDisabled: blocked,
      isReadonly: picker.isReadonly.value,
      errors: picker.input.errors.value,
      isValid: picker.input.isValid.value,
      attrs: {
        id,
        'role': 'group',
        'aria-label': ariaLabelledby ? undefined : (ariaLabel || (catalog.ti('DatePicker.label') ?? 'Date')),
        'aria-labelledby': ariaLabelledby || undefined,
        'aria-describedby': described(),
        'aria-disabled': button ? undefined : blocked,
        'disabled': button && blocked ? true : undefined,
        'data-state': picker.input.state.value,
        'data-disabled': blocked || undefined,
        'data-readonly': picker.isReadonly.value || undefined,
        'data-open': picker.open.value || undefined,
      },
    }
  })

  // Untyped on purpose: with `AtomExpose` as the type argument,
  // vue-component-meta reports no props, slots, or events for the file.
  defineExpose({
    get element () {
      return (atomRef.value?.element ?? null) as HTMLElement | null
    },
  })
</script>

<template>
  <Atom
    ref="atom"
    v-bind="mergeProps(attrs, slotProps.attrs)"
    :as
    :renderless
  >
    <slot v-bind="slotProps" />
  </Atom>

  <DatePickerHiddenInput v-if="name" :namespace />
</template>
