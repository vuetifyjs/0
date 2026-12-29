/**
 * @module SelectContent
 *
 * @see https://0.vuetifyjs.com/components/forms/select
 *
 * @remarks
 * Dropdown content for the select. Uses the popover composable from Root
 * context for native popover API, CSS anchor positioning, and light dismiss.
 * Single element — renders an Atom with popover attrs, positioning styles,
 * and listbox ARIA.
 *
 * The listbox element mounts on the first open and stays mounted, so a closed
 * select that has never opened is absent from the document. `eager` mounts it
 * immediately.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useSelectContext } from './SelectRoot.vue'

  // Composables
  import { useLazy } from '#v0/composables/useLazy'

  // Utilities
  import { toRef, useTemplateRef } from 'vue'

  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface SelectContentProps extends AtomProps {
    /** Namespace for dependency injection */
    namespace?: string
    /** Render content immediately without waiting for first open */
    eager?: boolean
  }

  export interface SelectContentSlotProps {
    /** Whether the dropdown is open */
    isOpen: boolean
    /** Attributes to bind to the content element */
    attrs: {
      'id': string
      'popover': ''
      'role': 'listbox'
      'aria-labelledby': string
      'aria-multiselectable': true | undefined
      'tabindex': -1
      'style': Record<string, string>
    }
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'SelectContent' })

  defineSlots<{
    default: (props: SelectContentSlotProps) => any
  }>()

  const {
    as = 'div',
    namespace = 'v0:select',
    renderless,
    eager = false,
  } = defineProps<SelectContentProps>()

  const context = useSelectContext(namespace)
  const content = useTemplateRef('content')

  context.popover.attach(() => content.value?.element)

  const { hasContent } = useLazy(context.isOpen, { eager })

  const slotProps = toRef((): SelectContentSlotProps => ({
    isOpen: context.isOpen.value,
    attrs: {
      ...context.popover.contentAttrs.value,
      'id': context.listboxId,
      'role': 'listbox',
      'aria-labelledby': context.activatorId,
      'aria-multiselectable': context.multiple || undefined,
      'tabindex': -1,
      'style': context.popover.contentStyles.value,
    },
  }))
</script>

<template>
  <Atom
    v-if="hasContent"
    ref="content"
    :as
    :renderless
    v-bind="slotProps.attrs"
  >
    <slot v-bind="slotProps" />
  </Atom>
</template>
