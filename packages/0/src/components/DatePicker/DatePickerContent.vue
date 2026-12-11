/**
 * @module DatePickerContent
 *
 * @see https://0.vuetifyjs.com/components/forms/date-picker
 *
 * @remarks
 * Popover panel for the month grid. Attaches itself so the open ref shows
 * and hides the native popover.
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

  export interface DatePickerContentProps extends AtomProps {
    /** Namespace for connecting to DatePicker.Root. */
    namespace?: string
  }

  export interface DatePickerContentSlotProps {
    /** Whether the popover is open. */
    isOpen: boolean
    /** Attributes for the panel. */
    attrs: {
      id: string
      popover: ''
      style: Record<string, string>
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'DatePickerContent', inheritAttrs: false })

  const attrs = useAttrs()

  defineSlots<{
    default: (props: DatePickerContentSlotProps) => any
  }>()

  const {
    as = 'div',
    renderless,
    namespace = 'v0:date-picker',
  } = defineProps<DatePickerContentProps>()

  const root = useDatePickerRoot(namespace)
  const atomRef = useTemplateRef<AtomExpose>('atom')

  root.popover.attach(() => {
    const node = toElement(atomRef.value?.element)

    // `HTMLElement` is not declared under Node SSR. The check would throw
    // before the popover ever has an element.
    return typeof HTMLElement !== 'undefined' && node instanceof HTMLElement ? node : null
  })

  const slotProps = toRef((): DatePickerContentSlotProps => ({
    isOpen: root.open.value,
    attrs: {
      id: root.popover.contentAttrs.value.id,
      popover: '',
      style: root.popover.contentStyles.value,
    },
  }))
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
