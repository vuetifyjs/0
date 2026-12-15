<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
  import { shallowRef, toRef } from 'vue'
  import ModeScrollbar from './ModeScrollbar.vue'
  import { columns, modes, rows } from './modes'

  import type { ScrollAreaVisibility } from '@vuetify/v0'

  const visibility = shallowRef<ScrollAreaVisibility>('hover')

  const detail = toRef(() => modes.find(mode => mode.id === visibility.value)?.detail)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col gap-2">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="mode in modes"
          :key="mode.id"
          class="px-3 py-1 text-sm rounded-md border border-divider data-[active]:bg-primary data-[active]:text-on-primary"
          :data-active="mode.id === visibility || undefined"
          type="button"
          @click="visibility = mode.id"
        >
          {{ mode.id }}
        </button>
      </div>

      <p class="text-sm text-on-surface-variant">{{ detail }}</p>
    </div>

    <ScrollArea.Root
      class="h-72 w-full max-w-md border border-divider rounded-lg bg-surface"
      :delay="800"
      :visibility
    >
      <ScrollArea.Viewport class="size-full">
        <table class="text-sm text-on-surface-variant">
          <tbody>
            <tr v-for="row in rows" :key="row" class="border-b border-divider">
              <td
                v-for="column in columns"
                :key="column"
                class="px-4 py-2 whitespace-nowrap"
              >
                {{ column }}{{ row }}
              </td>
            </tr>
          </tbody>
        </table>
      </ScrollArea.Viewport>

      <ModeScrollbar orientation="vertical" />

      <ModeScrollbar orientation="horizontal" />

      <ScrollArea.Corner class="bg-surface-variant/40" />
    </ScrollArea.Root>
  </div>
</template>
