/**
 * @module DatePickerActivator
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Opens the month popover. `popovertarget` toggles a button, and a click
 * handler there would toggle twice. A non-button host has no
 * `popovertarget` activation, so click, Enter, and Space call toggle.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useDatePickerRoot } from './DatePickerRoot.vue'

  // Transformers
  import { toElement } from '#v0/composables/toElement'

  // Utilities
  import { mergeProps, toRef, useAttrs, useTemplateRef } from 'vue'

  // Types
  import type { AtomExpose, AtomProps } from '#v0/components/Atom'

  export interface DatePickerActivatorProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerActivatorSlotProps {
    /** Whether the popover is open. */
    isOpen: boolean
    /** Whether the control is disabled. */
    isDisabled: boolean
    /** Attributes for the activator. */
    attrs: {
      'popovertarget': string | undefined
      'type': 'button' | undefined
      'role': 'button' | undefined
      'tabindex': number
      'aria-expanded': boolean
      'aria-controls': string | undefined
      'aria-disabled': boolean | undefined
      'disabled': true | undefined
      'data-open': true | undefined
      'data-disabled': true | undefined
      'style': Record<string, string>
      'onClick': (() => void) | undefined
      'onKeydown': ((event: KeyboardEvent) => void) | undefined
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerActivator', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerActivatorSlotProps) => any
  }>()

  const {
    as = 'button',
    renderless,
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerActivatorProps>()

  const root = useDatePickerRoot(namespace)
  const atomRef = useTemplateRef<AtomExpose>('atom')

  root.popover.attachAnchor(() => toElement(atomRef.value?.element) ?? null)

  function onClick () {
    if (root.isDisabled.value) return

    root.toggle()
  }

  function onKeydown (event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return

    event.preventDefault()
    onClick()
  }

  const slotProps = toRef((): DatePickerActivatorSlotProps => {
    const button = as === 'button'
    const blocked = root.isDisabled.value
    const target = blocked ? undefined : root.popover.id

    return {
      isOpen: root.open.value,
      isDisabled: blocked,
      attrs: {
        'popovertarget': target,
        'type': button ? 'button' : undefined,
        'role': button ? undefined : 'button',
        'tabindex': blocked ? -1 : 0,
        'aria-expanded': root.open.value,
        'aria-controls': target,
        'aria-disabled': button ? undefined : blocked,
        'disabled': button && blocked ? true : undefined,
        'data-open': root.open.value || undefined,
        'data-disabled': blocked || undefined,
        'style': root.popover.anchorStyles.value,
        'onClick': button ? undefined : onClick,
        'onKeydown': button ? undefined : onKeydown,
      },
    }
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
</template>
