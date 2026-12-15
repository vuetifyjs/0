<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'
  import TagScrollbar from './TagScrollbar.vue'
  import { tags } from './tags'
</script>

<template>
  <ScrollArea.Root
    v-slot="{ scrollTo }"
    class="h-64 w-56 border border-divider rounded-lg bg-surface"
  >
    <ScrollArea.Viewport class="size-full">
      <div class="sticky top-0 flex gap-2 border-b border-divider bg-surface px-3 py-2">
        <button
          class="px-2 py-1 text-xs rounded-md border border-divider"
          type="button"
          @click="scrollTo('vertical', 0)"
        >
          Start
        </button>

        <button
          class="px-2 py-1 text-xs rounded-md border border-divider"
          type="button"
          @click="scrollTo('vertical', Infinity)"
        >
          End
        </button>
      </div>

      <div class="px-4 pb-4">
        <h4 class="mb-3 mt-3 text-sm font-medium text-on-surface">Tags</h4>

        <div
          v-for="tag in tags"
          :key="tag"
          class="py-1.5 text-sm text-on-surface-variant border-b border-divider last:border-b-0"
        >
          {{ tag }}
        </div>
      </div>
    </ScrollArea.Viewport>

    <TagScrollbar orientation="vertical" />
  </ScrollArea.Root>
</template>
