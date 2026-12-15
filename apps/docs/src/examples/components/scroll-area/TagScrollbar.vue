<script setup lang="ts">
  import { ScrollArea } from '@vuetify/v0'

  const { orientation = 'vertical' } = defineProps<{
    orientation?: 'vertical' | 'horizontal'
  }>()
</script>

<template>
  <ScrollArea.Scrollbar
    :class="[
      'transition-opacity duration-300 data-[state=hidden]:opacity-0',
      orientation === 'vertical' ? 'w-[10px] py-2' : 'h-[10px] px-2',
    ]"
    :orientation
  >
    <ScrollArea.Thumb
      class="rounded-full bg-on-surface/30 transition-colors hover:bg-on-surface/50 data-[dragging]:bg-primary"
    />
  </ScrollArea.Scrollbar>
</template>
