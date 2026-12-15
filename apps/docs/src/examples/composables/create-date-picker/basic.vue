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
  <div class="mx-auto flex w-fit max-w-full flex-col items-center gap-3">
    <div class="flex flex-wrap justify-center gap-2">
      <button
        v-for="preset in presets"
        :key="preset.id"
        class="px-3 h-8 rounded border border-divider bg-surface text-sm hover:bg-surface-tint"
        type="button"
        @click="apply(preset.id)"
      >
        {{ preset.label }}
      </button>
    </div>

    <div class="flex w-72 flex-col gap-1">
      <div class="flex items-center justify-between">
        <button class="px-2 h-8 rounded text-sm text-on-surface-variant hover:bg-surface-tint hover:text-on-surface" type="button" @click="prev()">Prev</button>
        <span class="text-sm font-medium">{{ label }}</span>
        <button class="px-2 h-8 rounded text-sm text-on-surface-variant hover:bg-surface-tint hover:text-on-surface" type="button" @click="next()">Next</button>
      </div>

      <div class="grid grid-cols-7">
        <span
          v-for="(name, index) in weekdays"
          :key="index"
          class="text-center text-xs text-on-surface-variant select-none"
        >
          {{ name }}
        </span>
      </div>

      <div
        v-for="(week, index) in month.weeks"
        :key="index"
        class="grid grid-cols-7"
      >
        <button
          v-for="cell in week"
          :key="cell.iso"
          class="h-8 w-full grid place-items-center text-sm tabular-nums select-none cursor-pointer data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[outside]:cursor-default data-[outside]:opacity-40 data-[weekend]:underline focus-visible:outline focus-visible:outline-primary focus-visible:-outline-offset-2 [&:not([data-mark])]:data-[today]:rounded [&:not([data-mark])]:data-[today]:outline [&:not([data-mark])]:data-[today]:outline-primary [&:not([data-mark])]:data-[today]:-outline-offset-2 first:data-[mark=between]:rounded-s first:data-[mark=end]:rounded-s last:data-[mark=between]:rounded-e last:data-[mark=start]:rounded-e [&:not([data-mark]):not([data-outside]):not([data-disabled])]:hover:rounded [&:not([data-mark]):not([data-outside]):not([data-disabled])]:hover:bg-surface-tint data-[mark=day]:rounded data-[mark=day]:bg-primary data-[mark=day]:text-on-primary data-[mark=start]:rounded-s data-[mark=start]:bg-primary data-[mark=start]:text-on-primary data-[mark=end]:rounded-e data-[mark=end]:bg-primary data-[mark=end]:text-on-primary data-[mark=between]:bg-primary/20 data-[mark=between]:text-primary"
          :data-disabled="cell.disabled || undefined"
          :data-mark="cell.mark"
          :data-outside="cell.outside || undefined"
          :data-today="cell.today || undefined"
          :data-weekend="cell.weekend || undefined"
          :disabled="cell.disabled || cell.outside"
          type="button"
          @click="select(cell.iso)"
        >
          {{ cell.day }}
        </button>
      </div>
    </div>

    <p class="max-w-full text-center text-sm text-on-surface-variant">
      {{ text || 'No date' }}
    </p>
  </div>
</template>
