<script setup lang="ts">
  import { DateRangePicker } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const value = shallowRef<{ start?: string, end?: string }>()
</script>

<template>
  <DateRangePicker.Root v-slot="{ presets, text }" v-model="value" class="flex flex-col gap-3" month="2026-08">
    <div class="flex flex-wrap gap-2">
      <DateRangePicker.Start class="h-10 px-3 border border-divider rounded" />
      <DateRangePicker.End class="h-10 px-3 border border-divider rounded" />
    </div>

    <div class="flex flex-wrap gap-2">
      <DateRangePicker.Preset
        v-for="preset in presets"
        :id="preset.id"
        :key="preset.id"
        class="px-3 h-8 border border-divider rounded hover:bg-surface-tint"
      />
    </div>

    <div class="flex items-center justify-between">
      <DateRangePicker.Prev class="px-2 h-8 rounded hover:bg-surface-tint">Previous</DateRangePicker.Prev>
      <DateRangePicker.Title class="text-sm" />
      <DateRangePicker.Next class="px-2 h-8 rounded hover:bg-surface-tint">Next</DateRangePicker.Next>
    </div>

    <DateRangePicker.Grid v-slot="{ weekdays, weeks }" class="flex flex-col gap-1">
      <div class="grid grid-cols-7" role="row">
        <span
          v-for="(name, index) in weekdays"
          :key="index"
          class="text-center text-xs text-on-surface-variant"
          role="columnheader"
        >
          {{ name }}
        </span>
      </div>

      <div
        v-for="(week, index) in weeks"
        :key="index"
        class="grid grid-cols-7"
        role="row"
      >
        <DateRangePicker.Day
          v-for="cell in week"
          :key="cell.iso"
          class="size-8 rounded text-sm data-[disabled]:opacity-40 data-[focused]:outline data-[focused]:outline-primary data-[outside]:opacity-40 data-[selected]:bg-primary data-[selected]:text-on-primary data-[weekend]:underline"
          :iso="cell.iso"
        />
      </div>
    </DateRangePicker.Grid>

    <p class="text-sm text-on-surface-variant">
      {{ text || 'No range' }}
    </p>
  </DateRangePicker.Root>
</template>
