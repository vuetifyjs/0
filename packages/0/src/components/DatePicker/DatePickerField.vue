/**
 * @module DatePickerField
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Text field for the canonical value. `side="value"` edits the shared draft
 * and commits it on blur. `start` and `end` keep a local draft so the two
 * fields do not overwrite each other, and each writes its own side on blur.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Composables
  import { useLocale } from '#v0/composables/useLocale'

  // Utilities
  import { isElement, isObject, isString, isUndefined } from '#v0/utilities'
  import { mergeProps, shallowRef, toRef, useAttrs, watch } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface DatePickerFieldProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
    /**
     * Which value the field edits.
     * `value` is the whole selection. `start` and `end` are one side of a range.
     *
     * @default 'value'
     */
    side?: 'value' | 'start' | 'end'
  }

  export interface DatePickerFieldSlotProps {
    /** Text the field is showing. */
    value: string
    /** Whether the field has focus. */
    isFocused: boolean
    /** Whether the control is disabled. */
    isDisabled: boolean
    /** Whether the control is readonly. */
    isReadonly: boolean
    /** Attributes for the input. */
    attrs: {
      'id': string
      'type': 'text'
      'autocomplete': 'off'
      'autocorrect': 'off'
      'spellcheck': false
      'value': string
      'disabled': true | undefined
      'readonly': true | undefined
      'aria-label': string
      'aria-invalid': true | undefined
      'aria-readonly': true | undefined
      'aria-describedby': string | undefined
      'aria-errormessage': string | undefined
      'data-state': 'pristine' | 'valid' | 'invalid'
      'data-disabled': true | undefined
      'data-readonly': true | undefined
      'data-focused': true | undefined
      'onBlur': () => void
      'onFocus': () => void
      'onInput': (event: Event) => void
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerField', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerFieldSlotProps) => any
  }>()

  const {
    as = 'input',
    renderless,
    namespace = 'v0:date-picker',
    side = 'value',
  } = defineProps<DatePickerFieldProps>()

  const root = useDatePickerRoot(namespace)
  const catalog = useLocale()
  const focused = shallowRef(false)
  const local = shallowRef(edgeText())

  function edgeText () {
    const current = root.value.value

    if (!isObject(current)) return ''

    const raw = side === 'start' ? current.start : current.end

    return isString(raw) ? raw : ''
  }

  // A grid click updates the model. Leave an in-progress edit alone.
  // Reset clears `isTouched` without changing the side, and an edit that
  // never blurred never set `isTouched`, so `resets` has to be a dependency
  // or that draft stays on screen. A clean field that just took focus is
  // not an edit: a swapped side still has to land in it.
  watch(() => [edgeText(), root.input.isTouched.value, root.resets.value] as const, ([text, touched, generation], previous) => {
    if (side === 'value' || isUndefined(previous)) return

    const cleared = previous[1] === true && touched === false
    const moved = previous[0] !== text
    const reset = previous[2] !== generation

    if (!cleared && !moved && !reset) return

    const dirty = local.value !== previous[0]

    if (focused.value && dirty && !cleared && !reset) return

    local.value = text
  })

  function shown () {
    return side === 'value' ? root.draft.value : local.value
  }

  function read (event: Event) {
    const target = event.target

    if (!isElement(target)) return undefined

    return (target as HTMLInputElement).value
  }

  function onFocus () {
    focused.value = true
    root.input.isFocused.value = true
  }

  function onInput (event: Event) {
    if (root.isDisabled.value || root.isReadonly.value) return

    const raw = read(event)

    if (isUndefined(raw)) return

    if (side === 'value') root.edit(raw)
    else local.value = raw
  }

  function onBlur () {
    focused.value = false
    root.input.isFocused.value = false

    if (root.isDisabled.value) return

    if (!root.isReadonly.value) {
      if (side === 'value') root.commit()
      else if (root.edge(side, local.value)) local.value = edgeText()
    }

    root.input.isTouched.value = true
    void root.input.validate()
  }

  function label () {
    if (side === 'start') return catalog.ti('DatePicker.start') ?? 'Start date'
    if (side === 'end') return catalog.ti('DatePicker.end') ?? 'End date'

    return catalog.ti('DatePicker.label') ?? 'Date'
  }

  const slotProps = toRef((): DatePickerFieldSlotProps => {
    const invalid = root.input.isValid.value === false
    const blocked = root.isDisabled.value
    const quiet = root.isReadonly.value

    return {
      value: shown(),
      isFocused: focused.value,
      isDisabled: blocked,
      isReadonly: quiet,
      attrs: {
        'id': side === 'value' ? `${root.id}-field` : `${root.id}-${side}`,
        'type': 'text',
        'autocomplete': 'off',
        'autocorrect': 'off',
        'spellcheck': false,
        'value': shown(),
        'disabled': blocked || undefined,
        'readonly': quiet || undefined,
        'aria-label': label(),
        'aria-invalid': invalid || undefined,
        'aria-readonly': quiet || undefined,
        'aria-describedby': root.input.hasDescription.value ? root.input.descriptionId : undefined,
        'aria-errormessage': (root.input.hasError.value && root.input.errors.value.length > 0) ? root.input.errorId : undefined,
        'data-state': root.input.state.value,
        'data-disabled': blocked || undefined,
        'data-readonly': quiet || undefined,
        'data-focused': focused.value || undefined,
        onBlur,
        onFocus,
        onInput,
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
