<script lang="ts">
  /**
   * @module SelectVirtualizer
   *
   * @see https://0.vuetifyjs.com/components/forms/select
   *
   * @remarks
   * Virtualized option list for Select. Onboards every item into the selection
   * registry, then mounts only the rows inside the scroll window. Place it
   * inside `Select.Content` and render one `Select.Item` per slot item.
   *
   * The items array should stay stable. Replacing it drops and re-registers
   * any id that disappeared.
   *
   * @example
   * ```vue
   * <Select.Content>
   *   <SelectVirtualizer :items :item-height="32" height="240" v-slot="{ item }">
   *     <Select.Item :id="String(item.raw.id)" :value="item.raw.value">
   *       {{ item.raw.text }}
   *     </Select.Item>
   *   </SelectVirtualizer>
   * </Select.Content>
   * ```
   */

  // Components
  import { VirtualizerItem, VirtualizerRoot, VirtualizerSpacer } from '#v0/components/Virtualizer'

  // Context
  import { useSelectContext } from './SelectRoot.vue'

  // Transformers
  import { toElement } from '#v0/composables/toElement'

  // Utilities
  import { isUndefined } from '#v0/utilities'
  import { onBeforeUnmount, toRef, useTemplateRef, watch } from 'vue'

  // Types
  import type { VirtualizerRootExpose } from '#v0/components/Virtualizer'
  import type { VirtualItem } from '#v0/composables/createVirtual'
  import type { ID } from '#v0/types'

  export interface SelectVirtualizerItem {
    id: ID
    value?: unknown
    text: string
    disabled?: boolean
  }

  export interface SelectVirtualizerProps {
    /** Namespace for the parent select */
    namespace?: string
    /** Full option list. Every entry is registered, including rows that are not mounted. */
    items?: readonly SelectVirtualizerItem[]
    /** Fixed row height, in pixels. Required so the window is not the full list. */
    itemHeight: number
    /** Height of the scroll container. Numbers are pixels. */
    height?: number | string
    /** Extra rows rendered outside the viewport */
    overscan?: number
  }

  export interface SelectVirtualizerSlotProps {
    item: VirtualItem<SelectVirtualizerItem>
  }
</script>

<script setup lang="ts">
  defineOptions({ name: 'SelectVirtualizer' })

  defineSlots<{
    default: (props: SelectVirtualizerSlotProps) => any
  }>()

  const {
    namespace = 'v0:select',
    items = [],
    itemHeight,
    height,
    overscan,
  } = defineProps<SelectVirtualizerProps>()

  const context = useSelectContext(namespace)
  const rows = toRef(() => items)
  const listRef = useTemplateRef<VirtualizerRootExpose>('list')
  const owned = new Set<ID>()

  function sync (list: readonly SelectVirtualizerItem[]) {
    const next = new Set(list.map(item => item.id))

    for (const id of owned) {
      if (next.has(id)) continue
      context.selection.unregister(id)
      owned.delete(id)
    }

    const fresh = list.filter(item => !owned.has(item.id) && isUndefined(context.selection.get(item.id)))

    if (fresh.length === 0) return

    context.selection.onboard(fresh.map(item => ({
      id: item.id,
      value: item.value,
      disabled: () => item.disabled === true,
      text: () => item.text,
    })))

    for (const item of fresh) owned.add(item.id)
  }

  function ensure (id: ID) {
    const index = rows.value.findIndex(item => item.id === id)
    if (index === -1) return
    const ticket = context.selection.get(id)
    if (!isUndefined(ticket) && !isUndefined(toElement(ticket.el))) return
    listRef.value?.scrollTo(index, { block: 'center' })
  }

  watch(rows, sync, { immediate: true })

  const unbind = context.bindReveal(ensure)

  onBeforeUnmount(() => {
    unbind()
    for (const id of owned) context.selection.unregister(id)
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
