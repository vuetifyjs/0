<script setup lang="ts">
  import { createDatePicker } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const value = shallowRef<string>()

  const picker = createDatePicker({
    month: '2026-08',
    value,
  })

  const { apply, label, month, next, presets, prev, select, text, weekdays } = picker
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-wrap gap-2">
      <button
        v-for="preset in presets"
        :key="preset.id"
        class="px-3 h-8 border border-divider rounded hover:bg-surface-tint"
        type="button"
        @click="apply(preset.id)"
      >
        {{ preset.label }}
      </button>
    </div>

    <div class="flex items-center justify-between">
      <button class="px-2 h-8 rounded hover:bg-surface-tint" type="button" @click="prev()">Previous</button>
      <span class="text-sm">{{ label }}</span>
      <button class="px-2 h-8 rounded hover:bg-surface-tint" type="button" @click="next()">Next</button>
    </div>

    <div class="grid grid-cols-7 gap-1">
      <span
        v-for="(name, index) in weekdays"
        :key="index"
        class="text-center text-xs text-on-surface-variant"
      >
        {{ name }}
      </span>

      <button
        v-for="cell in month.weeks.flat()"
        :key="cell.iso"
        class="size-8 rounded text-sm disabled:opacity-40 data-[outside]:opacity-40 data-[selected]:bg-primary data-[selected]:text-on-primary"
        :data-outside="cell.outside || undefined"
        :data-selected="cell.selected || undefined"
        :disabled="cell.disabled"
        type="button"
        @click="select(cell.iso)"
      >
        {{ cell.day }}
      </button>
    </div>

    <p class="text-sm text-on-surface-variant">
      {{ text || 'No date' }}
    </p>
  </div>
</template>
