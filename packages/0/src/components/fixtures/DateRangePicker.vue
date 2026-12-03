<script setup lang="ts">
  // Utilities
  import { shallowRef } from 'vue'

  import { DateRangePicker } from '../DateRangePicker/index'

  const value = shallowRef<{ start?: string, end?: string }>()
</script>

<template>
  <DateRangePicker.Root v-model="value" month="2026-08">
    <DateRangePicker.Start />
    <DateRangePicker.End />

    <DateRangePicker.Grid v-slot="{ weekdays, weeks }">
      <div role="row">
        <span v-for="(name, index) in weekdays" :key="index" role="columnheader">{{ name }}</span>
      </div>

      <div v-for="(week, index) in weeks" :key="index" role="row">
        <DateRangePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
      </div>
    </DateRangePicker.Grid>
  </DateRangePicker.Root>
</template>
