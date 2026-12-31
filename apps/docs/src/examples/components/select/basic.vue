<script setup lang="ts">
  import { Select } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const color = shallowRef<string>()

  const colors = [
    { id: 'red', label: 'Red' },
    { id: 'orange', label: 'Orange' },
    { id: 'green', label: 'Green' },
    { id: 'blue', label: 'Blue' },
    { id: 'purple', label: 'Purple' },
  ]
</script>

<template>
  <div class="flex flex-col gap-4 max-w-xs mx-auto">
    <div class="flex flex-col gap-1">
      <label id="color-label" class="text-sm font-medium text-on-surface">Color</label>

      <Select.Root v-model="color">
        <Select.Activator
          aria-labelledby="color-label"
          class="flex items-center justify-between w-full px-3 py-2 rounded-lg border border-divider bg-surface text-on-surface text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
        >
          <Select.Value v-slot="{ selectedValue }">
            {{ selectedValue }}
          </Select.Value>

          <Select.Placeholder class="text-on-surface-variant">Choose a color…</Select.Placeholder>

          <Select.Cue v-slot="{ isOpen }" class="text-xs opacity-50">
            {{ isOpen ? '&#x25B4;' : '&#x25BE;' }}
          </Select.Cue>
        </Select.Activator>

        <Select.Content class="p-1 rounded-lg border border-divider bg-surface shadow-lg" :style="{ minWidth: 'anchor-size(width)' }">
          <Select.Item
            v-for="item in colors"
            :id="item.id"
            :key="item.id"
            :value="item.label"
          >
            <template #default="{ isSelected, isHighlighted }">
              <div
                class="px-3 py-2 rounded-md cursor-default select-none text-sm"
                :class="[
                  isHighlighted
                    ? 'bg-primary text-on-primary'
                    : isSelected
                      ? 'text-primary font-medium'
                      : 'text-on-surface hover:bg-surface-variant',
                ]"
              >
                {{ item.label }}
              </div>
            </template>
          </Select.Item>
        </Select.Content>
      </Select.Root>
    </div>

    <p class="text-sm text-on-surface-variant">
      Selected: {{ color ?? 'None' }}
    </p>
  </div>
</template>
