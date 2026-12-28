/**
 * @module createCombobox
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-combobox
 *
 * @remarks
 * Orchestrator composable that coordinates selection, popover, and virtual focus
 * for a combobox (autocomplete/typeahead) pattern. Does not extend the selection
 * chain — it composes existing primitives instead.
 *
 * Key features:
 * - Adapter-based filtering (client-side or server-side via ClientComboboxAdapter/ServerComboboxAdapter)
 * - Single or multi-select mode
 * - Virtual focus keyboard navigation (aria-activedescendant pattern)
 * - Strict mode: constrains values to registered options; non-strict commits typed text as a new value
 * - Popover-based dropdown positioning
 * - Context DI via createComboboxContext / useCombobox
 *
 * @example
 * ```ts
 * import { createCombobox } from '@vuetify/v0'
 *
 * const combobox = createCombobox({ strict: true })
 * combobox.selection.register({ value: 'Apple' })
 * combobox.selection.register({ value: 'Banana' })
 * combobox.open()
 * ```
 */

// Composables
import { useContext } from '#v0/composables/createContext'
import { createSelection } from '#v0/composables/createSelection'
import { createTrinity } from '#v0/composables/createTrinity'
import { usePopover } from '#v0/composables/usePopover'
import { useVirtualFocus } from '#v0/composables/useVirtualFocus'

// Adapters
import { ClientComboboxAdapter } from './adapters'

// Transformers
import { toArray } from '#v0/composables/toArray'
import { toElement } from '#v0/composables/toElement'

// Utilities
import { isUndefined, useId } from '#v0/utilities'
import { computed, shallowRef, toRef, toValue, watch } from 'vue'

// Types
import type { SelectionContext, SelectionTicket, SelectionTicketInput } from '#v0/composables/createSelection'
import type { ContextTrinity } from '#v0/composables/createTrinity'
import type { MaybeElementRef } from '#v0/composables/toElement'
import type { PopoverAdapter, PopoverReturn } from '#v0/composables/usePopover'
import type { VirtualFocusReturn } from '#v0/composables/useVirtualFocus'
import type { MaybeArray, ID } from '#v0/types'
import type { ComboboxAdapter } from './adapters'
import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue'

// Exports
export { ClientComboboxAdapter, ComboboxAdapter, ServerComboboxAdapter } from './adapters'
export type { ClientComboboxAdapterOptions, ComboboxAdapterContext, ComboboxAdapterResult } from './adapters'

export interface ComboboxTicketInput<V = unknown> extends SelectionTicketInput<V> {
  /** Rendered option element. Virtual focus reads this instead of querying the document. */
  el?: MaybeElementRef
}

export type ComboboxTicket<Z extends ComboboxTicketInput = ComboboxTicketInput> = SelectionTicket<Z>

export interface ComboboxOptions {
  multiple?: MaybeRefOrGetter<boolean>
  mandatory?: MaybeRefOrGetter<boolean>
  disabled?: MaybeRefOrGetter<boolean>
  strict?: MaybeRefOrGetter<boolean>
  error?: MaybeRefOrGetter<boolean>
  errorMessages?: MaybeRefOrGetter<MaybeArray<string> | undefined>
  adapter?: ComboboxAdapter
  /** Positioning engine for the dropdown. @default CSS anchor positioning (`V0PopoverAdapter`) */
  positionAdapter?: PopoverAdapter
  displayValue?: (value: unknown) => string
  /**
   * Called synchronously when virtual focus needs an option that is not
   * mounted. The highlight retries once on the next tick.
   */
  onPrepare?: (id: ID) => void
  id?: string
  name?: string
  form?: string
}

export interface ComboboxContext {
  selection: SelectionContext<ComboboxTicketInput, ComboboxTicket>
  popover: PopoverReturn
  cursor: VirtualFocusReturn
  query: ShallowRef<string>
  display: Readonly<Ref<string>>
  pristine: ShallowRef<boolean>
  filtered: Ref<Set<ID>>
  isEmpty: Ref<boolean>
  isLoading: ShallowRef<boolean>
  isOpen: ShallowRef<boolean>
  id: string
  inputId: string
  listboxId: string
  descriptionId: string
  errorId: string
  hasDescription: ShallowRef<boolean>
  hasError: ShallowRef<boolean>
  errors: Readonly<Ref<string[]>>
  isValid: Readonly<Ref<boolean | null>>
  inputEl: ShallowRef<HTMLElement | null>
  multiple: Readonly<Ref<boolean>>
  strict: MaybeRefOrGetter<boolean>
  disabled: MaybeRefOrGetter<boolean>
  name: string | undefined
  form: string | undefined
  open: () => void
  close: () => void
  toggle: () => void
  commit: () => void
  select: (id: ID) => void
  clear: () => void
}

/**
 * Creates a combobox context that orchestrates selection, popover, virtual
 * focus, and adapter-based filtering into a single coordinated state.
 *
 * @param options - Configuration for selection mode, filtering adapter, and behavior.
 * @returns A combobox context with all composed systems and action methods.
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-combobox
 *
 * @example
 * ```ts
 * import { createCombobox } from '@vuetify/v0'
 *
 * const combobox = createCombobox({ strict: true })
 *
 * combobox.selection.register({ id: 'a', value: 'Apple' })
 * combobox.selection.register({ id: 'b', value: 'Banana' })
 *
 * combobox.open()
 * combobox.select('a') // display → 'Apple', dropdown closes
 * ```
 */
export function createCombobox (options: ComboboxOptions = {}): ComboboxContext {
  const {
    multiple = false,
    mandatory = false,
    disabled = false,
    strict = false,
    error = false,
    errorMessages,
    adapter,
    positionAdapter,
    displayValue = v => String(v ?? ''),
    onPrepare,
    id: _id,
    name,
    form,
  } = options

  const id = _id ?? useId()
  const inputId = `${id}-input`
  const listboxId = `${id}-listbox`
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const hasDescription = shallowRef(false)
  const hasError = shallowRef(false)

  const errors = computed(() => {
    const messages = toValue(errorMessages)
    return messages ? toArray(messages) : []
  })

  const isValid = toRef((): boolean | null => {
    if (toValue(error)) return false
    if (errors.value.length > 0) return false
    return null
  })

  const selection = createSelection<ComboboxTicketInput, ComboboxTicket>({
    multiple,
    mandatory,
    disabled: toRef(() => toValue(disabled)),
    events: true,
  })

  const query = shallowRef('')
  const pristine = shallowRef(true)
  const inputEl = shallowRef<HTMLElement | null>(null)

  // Ids of tickets minted from free-text commits (strict === false). Tracked so
  // single-select can prune a superseded value once a new one is committed,
  // instead of leaving it behind as a ghost option in the list.
  const adhoc = new Set<ID>()

  // items for the adapter — track registration events to trigger reactivity
  // since selection.values() is not natively reactive
  const version = shallowRef(0)
  selection.on('register:ticket', () => {
    version.value++
  })
  selection.on('unregister:ticket', () => {
    version.value++
  })
  const items = computed(() => {
    void version.value
    return [...selection.values()].filter(ticket => !adhoc.has(ticket.id))
  })

  // Setup adapter (defaults to ClientComboboxAdapter for local filtering)
  const { filtered, isLoading, isEmpty } = (adapter ?? new ClientComboboxAdapter()).setup({ query, items })

  const popover = usePopover({ id, adapter: positionAdapter })
  popover.attachAnchor(inputEl)
  const isOpen = popover.isOpen

  const cursor = useVirtualFocus(
    () => selection.values()
      // Ad-hoc free-text values have no rendered option, so keep them out of
      // keyboard navigation — they're committed values, not list options.
      .filter(ticket => filtered.value.has(ticket.id) && !toValue(ticket.disabled) && !adhoc.has(ticket.id))
      .map(ticket => ({
        id: ticket.id,
        el: () => {
          const node = toElement(ticket.el)
          return node instanceof HTMLElement ? node : null
        },
        disabled: ticket.disabled,
      })),
    {
      control: inputEl,
      target: () => null,
      orientation: 'vertical',
      onPrepare,
    },
  )

  const selectedId = toRef(() => selection.selectedIds.values().next().value as ID | undefined)

  const display = toRef(() => {
    if (!pristine.value) return query.value
    if (toValue(multiple)) return query.value
    const ticket = isUndefined(selectedId.value) ? undefined : selection.get(selectedId.value)
    return ticket ? displayValue(ticket.value) : ''
  })

  function open () {
    if (!isOpen.value && !toValue(disabled)) {
      isOpen.value = true
    }
  }

  function close () {
    query.value = ''
    pristine.value = true
    isOpen.value = false
  }

  function toggle () {
    if (isOpen.value) close()
    else open()
  }

  function select (itemId: ID) {
    if (toValue(multiple)) {
      selection.toggle(itemId)
      query.value = ''
      pristine.value = true
      cursor.highlight(itemId)
      inputEl.value?.focus()
      purge()
    } else {
      selection.select(itemId)
      purge()
      query.value = ''
      pristine.value = true
      close()
    }
  }

  function mint (value: string): ID {
    const id = useId()
    // Track before register so the items computed, which re-runs on
    // register:ticket, already excludes this ticket from adapter filtering.
    adhoc.add(id)
    selection.register({ id, value })
    return id
  }

  // Drop unselected ad-hoc tickets. Selected tags (multiple) and the current
  // single-select value stay registered.
  function purge () {
    for (const id of adhoc) {
      if (!selection.selectedIds.has(id)) {
        selection.unregister(id)
        adhoc.delete(id)
      }
    }
  }

  watch(() => [...selection.selectedIds], () => purge())

  function commit () {
    const text = query.value.trim()

    if (pristine.value || text === '') {
      close()
      return
    }

    const matches = selection.browse(text)
    const matchId = matches && matches.length > 0 ? matches[0] : undefined

    // Strict mode only accepts a value that maps to a registered option;
    // unmatched free text is discarded on confirm.
    if (isUndefined(matchId) && toValue(strict)) {
      close()
      return
    }

    const id = matchId ?? mint(text)

    if (toValue(multiple)) {
      if (!selection.selectedIds.has(id)) selection.select(id)
      query.value = ''
      pristine.value = true
      if (!adhoc.has(id)) cursor.highlight(id)
      inputEl.value?.focus()
      purge()
    } else {
      selection.select(id)
      purge()
      query.value = ''
      pristine.value = true
      close()
    }
  }

  function clear () {
    query.value = ''
    pristine.value = true
    if (toValue(disabled)) return
    // Clear is wholesale — drain directly so disabled selected ids still
    // empty out, preserving the mandatory floor of one.
    for (const id of Array.from(selection.selectedIds)) {
      if (toValue(mandatory) && selection.selectedIds.size === 1) break
      selection.selectedIds.delete(id)
    }
    for (const id of adhoc) {
      if (!selection.selectedIds.has(id)) {
        selection.unregister(id)
        adhoc.delete(id)
      }
    }
  }

  watch(isOpen, open => {
    if (!open) {
      cursor.clear()
    }
  })

  watch(filtered, ids => {
    const id = cursor.highlightedId.value
    if (!isUndefined(id) && !ids.has(id)) cursor.clear()
  })

  return {
    selection,
    popover,
    cursor,
    query,
    display,
    pristine,
    filtered,
    isEmpty,
    isLoading,
    isOpen,
    id,
    inputId,
    listboxId,
    descriptionId,
    errorId,
    hasDescription,
    hasError,
    errors,
    isValid,
    inputEl,
    multiple: toRef(() => toValue(multiple)),
    strict,
    disabled,
    name,
    form,
    open,
    close,
    toggle,
    commit,
    select,
    clear,
  }
}

/**
 * Creates a combobox context with dependency injection support.
 *
 * @param options - Combobox options plus an optional namespace for DI.
 * @returns A context trinity: `[useCombobox, provideCombobox, defaultCombobox]`.
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-combobox
 *
 * @example
 * ```ts
 * import { createComboboxContext } from '@vuetify/v0'
 *
 * const [useCombobox, provideCombobox, combobox] = createComboboxContext({
 *   namespace: 'my-combobox',
 *   strict: true,
 * })
 * ```
 */
export function createComboboxContext (
  _options: ComboboxOptions & { namespace?: string } = {},
): ContextTrinity<ComboboxContext> {
  const { namespace = 'v0:combobox', ...options } = _options
  const context = createCombobox(options)

  return createTrinity<ComboboxContext>(namespace, context)
}

/**
 * Injects the current combobox context from a parent provider.
 *
 * @param namespace - DI namespace. Defaults to `'v0:combobox'`.
 * @returns The combobox context from the nearest provider.
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-combobox
 *
 * @example
 * ```ts
 * import { useCombobox } from '@vuetify/v0'
 *
 * const combobox = useCombobox()
 * combobox.query.value = 'search term'
 * ```
 */
export function useCombobox (namespace = 'v0:combobox'): ComboboxContext {
  return useContext<ComboboxContext>(namespace)
}
