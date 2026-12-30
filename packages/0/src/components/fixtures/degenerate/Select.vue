<script setup lang="ts">
  // Utilities
  import { shallowRef } from 'vue'

  import { Select } from '../../Select/index'

  const selected = shallowRef()
  const items = [
    { id: 'apple', label: 'Apple' },
    { id: 'banana', label: 'Banana' },
    { id: 'cherry', label: 'Cherry' },
  ]
</script>

<template>
  <!-- Degenerate: visible label and aria-labelledby omitted. Placeholder stays. -->
  <Select.Root v-model="selected">
    <Select.Activator>
      <Select.Value v-slot="{ selectedValue }">{{ selectedValue }}</Select.Value>
      <Select.Placeholder>Pick a fruit</Select.Placeholder>
    </Select.Activator>

    <Select.Content>
      <Select.Item
        v-for="item in items"
        :id="item.id"
        :key="item.id"
        :value="item.label"
      >
        {{ item.label }}
      </Select.Item>
    </Select.Content>
  </Select.Root>
</template>
