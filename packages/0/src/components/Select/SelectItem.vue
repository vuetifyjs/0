/**
 * @module SelectItem
 *
 * @see https://0.vuetifyjs.com/components/forms/select
 *
 * @remarks
 * Option component for the select dropdown. Registers with the parent selection
 * context (including the rendered element) and provides selection state via
 * scoped slots. Element ID follows `${rootId}-option-${ticketId}` for
 * `aria-activedescendant`.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useSelectContext } from './SelectRoot.vue'

  // Transformers
  import { toElement } from '#v0/composables/toElement'

  // Utilities
  import { isUndefined } from '#v0/utilities'
  import { onBeforeUnmount, toRef, toValue, useTemplateRef } from 'vue'

  // Types
  import type { AtomExpose, AtomProps } from '#v0/components/Atom'
  import type { MaybeElementRef } from '#v0/composables/toElement'
  import type { MaybeRefOrGetter } from 'vue'

  export interface SelectItemProps<V = unknown> extends AtomProps {
    /** Namespace for dependency injection */
    namespace?: string
    /** Unique identifier (auto-generated if not provided) */
    id?: string
    /** Value associated with this option */
    value?: V
    /** Disables this specific option */
    disabled?: boolean | MaybeRefOrGetter<boolean>
    /** Host element when renderless. Virtual focus uses this instead of the Atom node. */
    el?: MaybeElementRef
  }

  export interface SelectItemSlotProps<V = unknown> {
    /** Value associated with this option */
    value: V | undefined
    /** Whether this option is currently selected */
    isSelected: boolean
    /** Whether this option is currently highlighted via virtual focus */
    isHighlighted: boolean
    /** Whether this option is disabled */
    isDisabled: boolean
    /** Select this option */
    select: () => void
    /** Attributes to bind to the option element */
    attrs: {
      'id': string
      'role': 'option'
      'aria-selected': boolean
      'aria-disabled': boolean
      'data-selected': true | undefined
      'data-highlighted': '' | undefined
      'data-disabled': true | undefined
      'data-id': string
      'onClick': () => void
    }
  }
</script>

<script lang="ts" setup generic="V = unknown">
  defineOptions({ name: 'SelectItem' })

  defineSlots<{
    default: (props: SelectItemSlotProps<V>) => any
  }>()

  const {
    as = 'div',
    namespace = 'v0:select',
    renderless,
    id,
    value,
    disabled,
    el: _el,
  } = defineProps<SelectItemProps<V>>()

  const context = useSelectContext(namespace)

  const atomRef = useTemplateRef<AtomExpose>('atom')
  const el = toRef(() => toElement(_el) ?? toElement(atomRef.value?.element) ?? null)

  const found = isUndefined(id) ? undefined : context.selection.get(id)
  // A virtualizer onboards the full list and keeps those tickets when rows
  // unmount. The live element has to land on that ticket or virtual focus
  // still sees the empty one from onboard.
  const adopted = !isUndefined(found)
  const ticket = isUndefined(found)
    ? context.selection.register({
      id,
      value,
      disabled: () => toValue(disabled) ?? false,
      text: () => el.value?.textContent?.trim() ?? '',
      el,
    })
    : found

  if (adopted) ticket.el = el

  const elementId = `${context.id}-option-${ticket.id}`
  const isSelected = toRef(() => toValue(ticket.isSelected))
  const isDisabled = toRef(() => toValue(ticket.disabled) || toValue(context.disabled))
  const isHighlighted = toRef(() => context.virtualFocus.highlightedId.value === ticket.id)

  function onClick () {
    if (!toValue(isDisabled)) context.select(ticket.id)
  }

  onBeforeUnmount(() => {
    if (adopted) {
      ticket.el = undefined
      return
    }
    context.selection.unregister(ticket.id)
  })

  const slotProps = toRef((): SelectItemSlotProps<V> => ({
    value,
    isSelected: isSelected.value,
    isHighlighted: isHighlighted.value,
    isDisabled: isDisabled.value,
    select: () => context.select(ticket.id),
    attrs: {
      'id': elementId,
      'role': 'option',
      'aria-selected': isSelected.value,
      'aria-disabled': isDisabled.value,
      'data-selected': isSelected.value || undefined,
      'data-highlighted': isHighlighted.value ? '' : undefined,
      'data-disabled': isDisabled.value || undefined,
      'data-id': String(ticket.id),
      'onClick': onClick,
    },
  }))
</script>

<template>
  <Atom
    ref="atom"
    :as
    :renderless
    v-bind="slotProps.attrs"
  >
    <slot v-bind="slotProps" />
  </Atom>
</template>
