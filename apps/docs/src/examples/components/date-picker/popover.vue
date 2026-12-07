<script setup lang="ts">
  import { DatePicker } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const value = shallowRef<string>()
</script>

<template>
  <DatePicker.Root v-slot="{ text }" v-model="value" class="flex items-center gap-2" month="2026-08">
    <DatePicker.Field class="h-10 px-3 border border-divider rounded" />

    <DatePicker.Trigger class="px-3 h-10 border border-divider rounded hover:bg-surface-tint">
      Open
    </DatePicker.Trigger>

    <DatePicker.Content class="border border-divider rounded bg-surface p-3">
      <div class="flex items-center justify-between mb-2">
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
            class="size-8 rounded text-sm data-[disabled]:opacity-40 data-[focused]:outline data-[focused]:outline-primary data-[outside]:opacity-40 data-[selected]:bg-primary data-[selected]:text-on-primary data-[weekend]:underline"
            :iso="cell.iso"
          />
        </div>
      </DatePicker.Grid>
    </DatePicker.Content>

    <span class="text-sm text-on-surface-variant">{{ text || 'No date' }}</span>
  </DatePicker.Root>
</template>
