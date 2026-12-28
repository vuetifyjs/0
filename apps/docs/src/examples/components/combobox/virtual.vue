<script setup lang="ts">
  import { Combobox, ComboboxVirtualizer } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const city = shallowRef<string>()

  const cities = Array.from({ length: 1000 }, (_, index) => ({
    id: `city-${index}`,
    text: `City ${index}`,
  }))
</script>

<template>
  <div class="flex flex-col gap-4 max-w-xs mx-auto">
    <Combobox.Root v-model="city">
      <Combobox.Activator class="flex items-center gap-1 w-full px-3 py-2 rounded-lg border border-divider bg-surface text-on-surface text-sm">
        <Combobox.Control
          class="flex-1 bg-transparent outline-none text-on-surface placeholder:text-on-surface-variant"
          placeholder="Search cities…"
        />

        <Combobox.Cue class="opacity-50 cursor-pointer"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" /></svg></Combobox.Cue>
      </Combobox.Activator>

      <Combobox.Content class="rounded-lg border border-divider bg-surface shadow-lg" :style="{ minWidth: 'anchor-size(width)' }">
        <ComboboxVirtualizer
          v-slot="{ item }"
          height="240"
          :item-height="32"
          :items="cities"
        >
          <Combobox.Item
            :id="String(item.raw.id)"
            class="h-8 flex items-center px-3 text-sm text-on-surface data-[highlighted]:bg-primary data-[highlighted]:text-on-primary data-[selected]:font-medium"
            :value="item.raw.text"
          >
            {{ item.raw.text }}
          </Combobox.Item>
        </ComboboxVirtualizer>

        <Combobox.Empty class="px-3 py-2 text-sm text-on-surface-variant">
          No matches
        </Combobox.Empty>
      </Combobox.Content>
    </Combobox.Root>

    <p class="text-sm text-on-surface-variant">
      Selected: {{ city ?? 'None' }}
    </p>
  </div>
</template>
