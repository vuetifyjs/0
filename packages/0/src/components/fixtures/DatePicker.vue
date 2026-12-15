<script setup lang="ts">
  // Utilities
  import { shallowRef } from 'vue'

  import { DatePicker } from '../DatePicker/index'

  const value = shallowRef<string>()
</script>

<template>
  <DatePicker.Root v-model="value" month="2026-08">
    <DatePicker.Field />
    <DatePicker.Activator>Open</DatePicker.Activator>

    <DatePicker.Content>
      <DatePicker.Grid v-slot="{ weekdays, weeks }">
        <div role="row">
          <span v-for="(name, index) in weekdays" :key="index" role="columnheader">{{ name }}</span>
        </div>

        <div v-for="(week, index) in weeks" :key="index" role="row">
          <DatePicker.Day v-for="cell in week" :key="cell.iso" :iso="cell.iso" />
        </div>
      </DatePicker.Grid>
    </DatePicker.Content>
  </DatePicker.Root>
</template>
