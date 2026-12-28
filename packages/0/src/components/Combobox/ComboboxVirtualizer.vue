<script lang="ts">
  /**
   * @module ComboboxVirtualizer
   *
   * @see https://0.vuetifyjs.com/components/forms/combobox
   *
   * @remarks
   * Virtualized option list for Combobox. Onboards every item into the
   * selection registry so filtering still sees the full list, then mounts
   * only the filtered rows inside the scroll window. Place it inside
   * `Combobox.Content` and render one `Combobox.Item` per slot item.
   *
   * The items array should stay stable. Replacing it drops and re-registers
   * any id that disappeared.
   *
   * @example
   * ```vue
   * <Combobox.Content>
   *   <ComboboxVirtualizer :items :item-height="32" height="240" v-slot="{ item }">
   *     <Combobox.Item :id="String(item.raw.id)" :value="item.raw.value">
   *       {{ item.raw.text }}
   *     </Combobox.Item>
   *   </ComboboxVirtualizer>
   * </Combobox.Content>
   * ```
   */

  // Components
  import { VirtualizerItem, VirtualizerRoot, VirtualizerSpacer } from '#v0/components/Virtualizer'

  // Context
  import { useComboboxRoot } from './ComboboxRoot.vue'

  // Transformers
  import { toElement } from '#v0/composables/toElement'

  // Utilities
  import { isUndefined } from '#v0/utilities'
  import { onBeforeUnmount, toRef, useTemplateRef, watch } from 'vue'

  // Types
  import type { VirtualizerRootExpose } from '#v0/components/Virtualizer'
  import type { VirtualItem } from '#v0/composables/createVirtual'
  import type { ID } from '#v0/types'

  export interface ComboboxVirtualizerItem {
    id: ID
    value?: unknown
    text: string
    disabled?: boolean
  }

  export interface ComboboxVirtualizerProps {
    /** Namespace for the parent combobox */
    namespace?: string
    /** Full option list. Every entry is registered, including rows the filter hides. */
    items?: readonly ComboboxVirtualizerItem[]
    /** Fixed row height, in pixels. Required so the window is not the full list. */
    itemHeight: number
    /** Height of the scroll container. Numbers are pixels. */
    height?: number | string
    /** Extra rows rendered outside the viewport */
    overscan?: number
  }

  export interface ComboboxVirtualizerSlotProps {
    item: VirtualItem<ComboboxVirtualizerItem>
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'ComboboxVirtualizer' })

  defineSlots<{
    default: (props: ComboboxVirtualizerSlotProps) => any
  }>()

  const {
    namespace = 'v0:combobox',
    items = [],
    itemHeight,
    height,
    overscan,
  } = defineProps<ComboboxVirtualizerProps>()

  const root = useComboboxRoot(namespace)
  const listRef = useTemplateRef<VirtualizerRootExpose>('list')
  const owned = new Set<ID>()
  // The window is the filtered subset. Scroll indexes have to match that
  // list, while the registry keeps every onboarded ticket.
  const rows = toRef(() => items.filter(item => root.filtered.value.has(item.id)))

  function sync (list: readonly ComboboxVirtualizerItem[]) {
    const next = new Set(list.map(item => item.id))

    for (const id of owned) {
      if (next.has(id)) continue
      root.selection.unregister(id)
      owned.delete(id)
    }

    const fresh = list.filter(item => !owned.has(item.id) && isUndefined(root.selection.get(item.id)))

    if (fresh.length === 0) return

    root.selection.onboard(fresh.map(item => ({
      id: item.id,
      value: item.value ?? item.text,
      disabled: () => item.disabled === true,
    })))

    for (const item of fresh) owned.add(item.id)
  }

  function ensure (id: ID) {
    const index = rows.value.findIndex(item => item.id === id)
    if (index === -1) return
    const ticket = root.selection.get(id)
    if (!isUndefined(ticket) && !isUndefined(toElement(ticket.el))) return
    listRef.value?.scrollTo(index, { block: 'center' })
  }

  watch(() => items, sync, { immediate: true })

  const unbind = root.bindReveal(ensure)

  onBeforeUnmount(() => {
    unbind()
    for (const id of owned) root.selection.unregister(id)
    owned.clear()
  })
</script>

<template>
  <VirtualizerRoot
    ref="list"
    v-slot="{ items: visible }"
    :height
    :item-height
    :items="rows"
    :overscan
    tabindex="-1"
  >
    <VirtualizerSpacer />

    <VirtualizerItem
      v-for="item in visible"
      :key="item.key"
      :index="item.index"
    >
      <slot :item />
    </VirtualizerItem>

    <VirtualizerSpacer edge="end" />
  </VirtualizerRoot>
</template>
