/**
 * @module RadioRoot
 *
 * @see https://0.vuetifyjs.com/components/forms/radio
 *
 * @remarks
 * Root component for individual radio buttons. Must be used within a
 * Radio.Group component which provides the single-selection context.
 * Provides radio context to child Radio.Indicator components.
 */

<script lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Composables
  import { createContext } from '#v0/composables/createContext'

  // Transformers
  import { toElement } from '#v0/composables/toElement'

  // Types
  import type { AtomExpose, AtomProps } from '#v0/components/Atom'
  import type { ID } from '#v0/types'
  import type { MaybeRefOrGetter, Ref } from 'vue'

  /** Visual state of the radio for styling purposes */
  export type RadioState = 'checked' | 'unchecked'

  export interface RadioRootContext {
    /** Unique identifier */
    readonly id: ID
    /** Optional display label */
    readonly label?: string
    /** Value associated with this radio */
    readonly value: unknown
    /** Form field name (triggers auto hidden input when provided) */
    readonly name?: string
    /** Associate with form by ID */
    readonly form?: string
    /** Whether this radio is currently checked */
    isChecked: Readonly<Ref<boolean>>
    /** Whether this radio is disabled */
    isDisabled: Readonly<Ref<boolean>>
    /** Check this radio */
    select: () => void
  }

  export interface RadioRootProps<V = unknown> extends AtomProps {
    /** Unique identifier (auto-generated if not provided) */
    id?: ID
    /** Optional display label (passed through to slot) */
    label?: string
    /**
     * Value associated with this radio for group selection and form submission
     *
     * @example
     * ```vue
     * <template>
     *   <Radio.Group v-model="size">
     *     <Radio.Root value="small">Small</Radio.Root>
     *     <Radio.Root value="large">Large</Radio.Root>
     *   </Radio.Group>
     * </template>
     * ```
     */
    value?: V
    /** Form field name - triggers auto hidden input when provided */
    name?: string
    /**
     * Associate with a form by ID (for radios outside the form element)
     *
     * @example
     * ```vue
     * <template>
     *   <form id="my-form">...</form>
     *   <Radio.Root value="a" form="my-form">Option</Radio.Root>
     * </template>
     * ```
     */
    form?: string
    /**
     * Disables this radio (prevents selection and keyboard focus)
     *
     * @example
     * ```vue
     * <template>
     *   <Radio.Root value="premium" disabled>
     *     Premium (Coming soon)
     *   </Radio.Root>
     * </template>
     * ```
     */
    disabled?: boolean | MaybeRefOrGetter<boolean>
    /** Namespace for context provision to children (Indicator, HiddenInput) */
    namespace?: string
    /** Namespace for connecting to parent Radio.Group */
    groupNamespace?: string
    /** ID of element that labels this radio */
    ariaLabelledby?: string
    /** ID of element that describes this radio */
    ariaDescribedby?: string
    /**
     * Marks the radio as invalid for form validation
     *
     * @example
     * ```vue
     * <template>
     *   <Radio.Root :aria-invalid="hasError" value="a">
     *     Option A
     *   </Radio.Root>
     * </template>
     * ```
     */
    ariaInvalid?: boolean
  }

  export interface RadioRootSlotProps<V = unknown> {
    /** Unique identifier */
    id: ID
    /** Optional display label */
    label?: string
    /** Value associated with this radio */
    value: V | undefined
    /** Whether this radio is currently checked */
    isChecked: boolean
    /** Whether this radio is disabled */
    isDisabled: boolean
    /** Check this radio */
    select: () => void
    /** Attributes to bind to the radio element */
    attrs: {
      'type': 'button' | undefined
      'role': 'radio'
      'aria-checked': boolean
      'aria-disabled': boolean
      'aria-label': string | undefined
      'aria-labelledby': string | undefined
      'aria-describedby': string | undefined
      'aria-invalid': boolean | undefined
      'tabindex': 0 | -1
      'data-state': RadioState
      'data-disabled': true | undefined
      'data-radio-id': ID
      'onClick': () => void
      'onKeydown': (e: KeyboardEvent) => void
    }
  }

  export const [useRadioRoot, provideRadioRoot] = /* @__PURE__ */ createContext<RadioRootContext>()
</script>

<script lang="ts" setup generic="V = unknown">
  // Context
  import { useRadioGroup } from './RadioGroup.vue'
  import RadioHiddenInput from './RadioHiddenInput.vue'

  // Utilities
  import { useId } from '#v0/utilities'
  import { mergeProps, onBeforeUnmount, toRef, toValue, useAttrs, useTemplateRef } from 'vue'

  defineOptions({ name: 'RadioRoot', inheritAttrs: false })

  const attrs = useAttrs()
  const rootRef = useTemplateRef<AtomExpose>('root')

  defineSlots<{
    /**
     * Default slot with radio state, actions, and ARIA attributes
     *
     * @example
     * ```vue
     * <template>
     *   <Radio.Root v-slot="{ isChecked, attrs }" value="a" renderless>
     *     <div v-bind="attrs">
     *       <span :class="{ 'font-bold': isChecked }">Option A</span>
     *     </div>
     *   </Radio.Root>
     * </template>
     * ```
     */
    default: (props: RadioRootSlotProps<V>) => any
  }>()

  const {
    as = 'button',
    renderless,
    id = useId(),
    ariaLabelledby,
    ariaDescribedby,
    ariaInvalid,
    label,
    value,
    name: _name,
    form,
    disabled = false,
    namespace = 'v0:radio:root',
    groupNamespace = 'v0:radio:group',
  } = defineProps<RadioRootProps<V>>()

  const group = useRadioGroup(groupNamespace)

  const name = _name ?? group.name

  // Register with parent group (el ref for focus management)
  const el = toRef(() => toElement(rootRef.value?.element) ?? undefined)
  const ticket = group.register({ id, value, disabled: () => toValue(disabled) ?? false, el })

  const isChecked = toRef(() => toValue(ticket.isSelected))
  const isDisabled = toRef(() => toValue(ticket.disabled) || toValue(group.disabled))
  const dataState = toRef((): RadioState => isChecked.value ? 'checked' : 'unchecked')
  // Roving tabindex: tabbable if selected, or first non-disabled when none selected
  const isTabbable = toRef(() => {
    if (toValue(group.disabled)) return false
    if (toValue(ticket.disabled)) return false
    if (toValue(ticket.isSelected)) return true
    if (group.selectedIds.size > 0) return false
    // First non-disabled item is tabbable when none selected
    for (const item of group.values()) {
      if (!toValue(item.disabled)) return item.id === id
    }
    return false
  })

  function select () {
    if (isDisabled.value) return

    ticket.select()
  }

  function onClick () {
    select()
  }

  function onKeydown (e: KeyboardEvent) {
    // Enter/Space always selects (both activation modes)
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      select()
      return
    }

    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
    if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return

    e.preventDefault()

    const items = [...group.values()].filter(item => !toValue(item.disabled))
    const currentIndex = items.findIndex(item => item.id === id)
    if (currentIndex === -1) return

    let nextIndex: number
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = currentIndex === 0 ? items.length - 1 : currentIndex - 1
    } else {
      nextIndex = currentIndex === items.length - 1 ? 0 : currentIndex + 1
    }

    const nextItem = items[nextIndex]
    if (!nextItem) return

    // Automatic: select on arrow key navigation (ARIA standard)
    // Manual: only focus, require Enter/Space to select
    if (group.activation.value === 'automatic') {
      nextItem.select()
    }
    (toValue(nextItem.el) as HTMLElement | undefined)?.focus()
  }

  onBeforeUnmount(() => {
    group.unregister(ticket.id)
  })

  const context: RadioRootContext = {
    id,
    label,
    value,
    name,
    form,
    isChecked,
    isDisabled,
    select,
  }

  provideRadioRoot(namespace, context)

  const slotProps = toRef((): RadioRootSlotProps<V> => ({
    id,
    label,
    value,
    isChecked: isChecked.value,
    isDisabled: isDisabled.value,
    select,
    attrs: {
      'type': as === 'button' ? 'button' : undefined,
      'role': 'radio',
      'aria-checked': isChecked.value,
      'aria-disabled': isDisabled.value,
      'aria-label': label || undefined,
      'aria-labelledby': ariaLabelledby || undefined,
      'aria-describedby': ariaDescribedby || undefined,
      'aria-invalid': ariaInvalid || undefined,
      'tabindex': isTabbable.value ? 0 : -1,
      'data-state': dataState.value,
      'data-disabled': isDisabled.value ? true : undefined,
      'data-radio-id': id,
      'onClick': onClick,
      'onKeydown': onKeydown,
    },
  }))

  defineExpose<AtomExpose>({
    get element () {
      return (rootRef.value?.element ?? null) as AtomExpose['element']
    },
  })
</script>

<template>
  <Atom
    ref="root"
    v-bind="mergeProps(attrs, slotProps.attrs)"
    :as
    :renderless
  >
    <slot v-bind="slotProps" />
  </Atom>

  <RadioHiddenInput v-if="name" />
</template>
