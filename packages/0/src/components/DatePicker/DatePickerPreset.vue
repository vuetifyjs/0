/**
 * @module DatePickerPreset
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Writes one named selection. The label comes from the locale catalog when
 * the id is known there, and from the preset otherwise.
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

  export interface DatePickerPresetProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
    /** Preset id passed to `apply`. */
    id: string
  }

  export interface DatePickerPresetSlotProps {
    /** Preset id. */
    id: string
    /** Visible label. */
    label: string
    /** Whether the control will not apply it. */
    isDisabled: boolean
    /** Attributes for the button. */
    attrs: {
      'type': 'button' | undefined
      'role': 'button' | undefined
      'tabindex': number
      'aria-disabled': boolean | undefined
      'disabled': true | undefined
      'data-disabled': true | undefined
      'onClick': () => void
      'onKeydown': ((event: KeyboardEvent) => void) | undefined
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerPreset', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerPresetSlotProps) => any
  }>()

  const {
    as = 'button',
    renderless,
    namespace = 'v0:date-picker',
    id,
  } = defineProps<DatePickerPresetProps>()

  const root = useDatePickerRoot(namespace)
  const catalog = useLocale()

  const isDisabled = toRef(() => root.isDisabled.value || root.isReadonly.value)

  function onClick () {
    if (isDisabled.value) return

    root.apply(id)
  }

  function onKeydown (event: KeyboardEvent) {
    if (isDisabled.value) return
    if (event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()
    onClick()
  }

  const slotProps = toRef((): DatePickerPresetSlotProps => {
    const button = as === 'button'
    const blocked = isDisabled.value
    const preset = root.presets.value.find(item => item.id === id)
    const label = catalog.ti(`DatePicker.preset.${id}`) ?? preset?.label ?? id

    return {
      id,
      label,
      isDisabled: blocked,
      attrs: {
        'type': button ? 'button' : undefined,
        'role': button ? undefined : 'button',
        'tabindex': blocked ? -1 : 0,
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
    <slot v-bind="slotProps">{{ slotProps.label }}</slot>
  </Atom>
</template>
