<script setup lang="ts">
  import { Select, SelectVirtualizer } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const city = shallowRef<string>()

  const cities = Array.from({ length: 1000 }, (_, index) => ({
    id: `city-${index}`,
    text: `City ${index}`,
  }))
</script>

<template>
  <div class="flex flex-col gap-4 max-w-xs mx-auto">
    <Select.Root v-model="city">
      <Select.Activator class="flex items-center justify-between w-full px-3 py-2 rounded-lg border border-divider bg-surface text-on-surface text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
        <Select.Value v-slot="{ selectedValue }">
          {{ selectedValue }}
        </Select.Value>

        <Select.Placeholder class="text-on-surface-variant">Choose a city…</Select.Placeholder>

        <Select.Cue v-slot="{ isOpen }" class="text-xs opacity-50">
          {{ isOpen ? '&#x25B4;' : '&#x25BE;' }}
        </Select.Cue>
      </Select.Activator>

      <Select.Content class="rounded-lg border border-divider bg-surface shadow-lg" :style="{ minWidth: 'anchor-size(width)' }">
        <SelectVirtualizer
          v-slot="{ item }"
          height="240"
          :item-height="32"
          :items="cities"
        >
          <Select.Item
            :id="String(item.raw.id)"
            class="h-8 flex items-center px-3 text-sm text-on-surface data-[highlighted]:bg-primary data-[highlighted]:text-on-primary data-[selected]:font-medium"
            :value="item.raw.text"
          >
            {{ item.raw.text }}
          </Select.Item>
        </SelectVirtualizer>
      </Select.Content>
    </Select.Root>

    <p class="text-sm text-on-surface-variant">
      Selected: {{ city ?? 'None' }}
    </p>
  </div>
</template>
