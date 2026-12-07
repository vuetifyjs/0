<script setup lang="ts">
  import { DatePicker } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const value = shallowRef<string>()
</script>

<template>
  <DatePicker.Root v-slot="{ presets, text }" v-model="value" class="flex flex-col gap-3" month="2026-08">
    <DatePicker.Field class="h-10 px-3 border border-divider rounded" />

    <div class="flex flex-wrap gap-2">
      <DatePicker.Preset
        v-for="preset in presets"
        :id="preset.id"
        :key="preset.id"
        class="px-3 h-8 border border-divider rounded hover:bg-surface-tint"
      />
    </div>

    <div class="flex items-center justify-between">
      <DatePicker.Prev class="px-2 h-8 rounded hover:bg-surface-tint">Previous</DatePicker.Prev>
      <DatePicker.Title class="text-sm" />
      <DatePicker.Next class="px-2 h-8 rounded hover:bg-surface-tint">Next</DatePicker.Next>
    </div>

    <DatePicker.Grid v-slot="{ weekdays, weeks }" class="flex flex-col gap-1">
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
        <DatePicker.Day
          v-for="cell in week"
          :key="cell.iso"
          class="size-8 rounded text-sm data-[disabled]:opacity-40 data-[focused]:outline data-[focused]:outline-primary data-[outside]:opacity-40 data-[selected]:bg-primary data-[selected]:text-on-primary data-[today]:outline data-[weekend]:underline"
          :iso="cell.iso"
        />
      </div>
    </DatePicker.Grid>

    <p class="text-sm text-on-surface-variant">
      {{ text || 'No date' }}
    </p>
  </DatePicker.Root>
</template>
