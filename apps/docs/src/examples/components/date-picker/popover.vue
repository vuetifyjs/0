<script setup lang="ts">
  import { DatePicker } from '@vuetify/v0'
  import { shallowRef } from 'vue'

  const value = shallowRef<string>()
</script>

<template>
  <DatePicker.Root v-slot="{ text }" v-model="value" class="flex flex-wrap items-center justify-center gap-2" month="2026-08">
    <DatePicker.Field class="w-36 h-10 px-3 rounded border border-divider bg-surface text-sm text-on-surface outline-none data-[focused]:border-primary" />

    <DatePicker.Activator class="px-3 h-10 rounded border border-divider bg-surface text-sm hover:bg-surface-tint">
      Open
    </DatePicker.Activator>

    <DatePicker.Content class="rounded border border-divider bg-surface p-3 shadow-lg">
      <div class="flex w-72 flex-col gap-1">
        <div class="flex items-center justify-between">
          <DatePicker.Prev class="px-2 h-8 rounded text-sm text-on-surface-variant hover:bg-surface-tint hover:text-on-surface">Prev</DatePicker.Prev>
          <DatePicker.Title class="text-sm font-medium" />
          <DatePicker.Next class="px-2 h-8 rounded text-sm text-on-surface-variant hover:bg-surface-tint hover:text-on-surface">Next</DatePicker.Next>
        </div>

        <DatePicker.Grid v-slot="{ weekdays, weeks }" class="group flex flex-col gap-1 outline-none">
          <div class="grid grid-cols-7" role="row">
            <span
              v-for="(name, index) in weekdays"
              :key="index"
              class="text-center text-xs text-on-surface-variant select-none"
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
              v-slot="{ day }"
              class="h-8 w-full grid text-sm tabular-nums select-none cursor-pointer data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[outside]:cursor-default data-[outside]:opacity-40 data-[weekend]:underline group-focus-visible:data-[focused]:outline group-focus-visible:data-[focused]:outline-primary group-focus-visible:data-[focused]:-outline-offset-2 [&:not([data-mark])]:data-[today]:rounded [&:not([data-mark])]:data-[today]:outline [&:not([data-mark])]:data-[today]:outline-primary [&:not([data-mark])]:data-[today]:-outline-offset-2 first:data-[mark=between]:rounded-s first:data-[mark=end]:rounded-s last:data-[mark=between]:rounded-e last:data-[mark=start]:rounded-e [&:not([data-mark]):not([data-outside]):not([data-disabled])]:hover:rounded [&:not([data-mark]):not([data-outside]):not([data-disabled])]:hover:bg-surface-tint data-[mark=day]:rounded data-[mark=day]:bg-primary data-[mark=day]:text-on-primary data-[mark=start]:rounded-s data-[mark=start]:bg-primary data-[mark=start]:text-on-primary data-[mark=end]:rounded-e data-[mark=end]:bg-primary data-[mark=end]:text-on-primary data-[mark=between]:bg-primary/20 data-[mark=between]:text-primary"
              :iso="cell.iso"
            >
              <span class="size-full grid place-items-center rounded">{{ day }}</span>
            </DatePicker.Day>
          </div>
        </DatePicker.Grid>
      </div>
    </DatePicker.Content>

    <span class="text-sm text-on-surface-variant">{{ text || 'No date' }}</span>
  </DatePicker.Root>
</template>
