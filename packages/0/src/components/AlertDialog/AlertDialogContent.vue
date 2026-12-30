/**
 * @module AlertDialogContent
 *
 * @see https://0.vuetifyjs.com/components/disclosure/alert-dialog
 *
 * @remarks
 * Content component for alert dialogs. Renders the dialog panel using the
 * native dialog element with `showModal()` for proper modal behavior.
 * Defaults to blocking escape and click-outside dismissal.
 *
 * The dialog element mounts on the first open and stays mounted, so a closed
 * alert dialog that has never opened is absent from the document. `eager`
 * mounts it immediately.
 *
 * Integrates with createStack for z-index coordination when multiple
 * dialogs are open simultaneously.
 */

<script lang="ts">
  // Types
  import type { AtomProps } from '#v0/components/Atom'

  export interface AlertDialogContentProps extends AtomProps {
    /** Namespace for dependency injection */
    namespace?: string
    /** Render the dialog element before the first open */
    eager?: boolean
    /** Close dialog when clicking outside content @default false */
    closeOnClickOutside?: boolean
    /** Close dialog when pressing Escape @default false */
    closeOnEscape?: boolean
    /**
     * Whether this dialog blocks scrim dismissal
     *
     * @default false
     */
    blocking?: boolean
    /**
     * Whether the global Scrim should paint a backdrop for this dialog
     *
     * @default true
     * @remarks When false, this dialog still stacks for z-index but `Scrim` skips it.
     * Use when the consumer owns its own backdrop (e.g. a design-system modal background).
     */
    scrim?: boolean
  }

  export interface AlertDialogContentEmits {
    cancel: [e: Event]
    close: [e: Event]
  }

  export interface AlertDialogContentSlotProps {
    /** Whether the alert dialog is currently open */
    isOpen: boolean
    /** Whether this dialog is the topmost in the global stack */
    globalTop: boolean
    /** Calculated z-index for the dialog */
    zIndex: number
    /** Attributes to bind to the dialog element */
    attrs: {
      'id': string
      'role': 'alertdialog'
      'aria-modal': 'true'
      'aria-labelledby': string | undefined
      'aria-describedby': string | undefined
      'style': { zIndex: number }
      'onCancel': (e: Event) => void
      'onClose': (e: Event) => void
    }
  }
</script>

<script setup lang="ts">
  // Components
  import { Atom } from '#v0/components/Atom'

  // Context
  import { useAlertDialogContext } from './AlertDialogRoot.vue'

  // Composables
  import { useClickOutside } from '#v0/composables/useClickOutside'
  import { useLazy } from '#v0/composables/useLazy'
  import { useStack } from '#v0/composables/useStack'
  import { useToggleScope } from '#v0/composables/useToggleScope'

  // Utilities
  import { onMounted, toRef, useTemplateRef, watch } from 'vue'

  defineOptions({ name: 'AlertDialogContent' })

  defineSlots<{
    default: (props: AlertDialogContentSlotProps) => any
  }>()

  const {
    as = 'dialog',
    namespace = 'v0:alert-dialog',
    eager = false,
    closeOnClickOutside = false,
    closeOnEscape = false,
    blocking = false,
    scrim = true,
    renderless,
  } = defineProps<AlertDialogContentProps>()

  const emit = defineEmits<AlertDialogContentEmits>()

  const context = useAlertDialogContext(namespace)
  const { hasContent } = useLazy(context.isOpen, { eager })

  const contentRef = useTemplateRef('content')

  // Register with global stack for z-index coordination
  const stack = useStack()
  const ticket = stack.register({
    onDismiss: () => context.close(),
    blocking: () => blocking,
    scrim: () => scrim,
    el: () => contentRef.value?.element,
  })

  watch(context.isOpen, isOpen => {
    if (isOpen) {
      ticket.select()
    } else {
      ticket.unselect()
    }
  }, { immediate: true })

  function focusCancel () {
    context.cancelEl.value?.focus()
  }

  // Cancel writes its element in onMounted, which runs after this component's
  // post-flush open watch on the first open. Focus again once that element exists.
  watch(context.cancelEl, element => {
    if (element && context.isOpen.value) element.focus()
  })

  watch(context.isOpen, isOpen => {
    const element = contentRef.value?.element as HTMLDialogElement | undefined
    if (!element) return

    if (isOpen) {
      element.showModal?.()
      focusCancel()
    } else {
      element.close?.()
    }
  }, { flush: 'post' })

  onMounted(() => {
    if (context.isOpen.value) {
      (contentRef.value?.element as HTMLDialogElement | undefined)?.showModal()
      focusCancel()
    }
  })

  useToggleScope(
    () => closeOnClickOutside && context.isOpen.value,
    /* v8 ignore start -- callback tested via useClickOutside */
    () => {
      useClickOutside(
        () => contentRef.value?.element,
        () => context.close(),
        { bounds: true },
      )
    },
    /* v8 ignore stop */
  )

  function onCancel (e: Event) {
    if (!closeOnEscape) {
      e.preventDefault()
      return
    }
    context.close()
    emit('cancel', e)
  }

  function onClose (e: Event) {
    context.close()
    emit('close', e)
  }

  const slotProps = toRef((): AlertDialogContentSlotProps => ({
    isOpen: context.isOpen.value,
    globalTop: ticket.globalTop.value,
    zIndex: ticket.zIndex.value,
    attrs: {
      'id': context.id,
      'role': 'alertdialog',
      'aria-modal': 'true',
      'aria-labelledby': context.hasTitle.value ? context.titleId : undefined,
      'aria-describedby': context.hasDescription.value ? context.descriptionId : undefined,
      'style': { zIndex: ticket.zIndex.value },
      'onCancel': onCancel,
      'onClose': onClose,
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
