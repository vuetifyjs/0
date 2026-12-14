---
title: DateRangePicker - Month grid for a start and an end
meta:
- name: description
  content: Headless month grid for a start and an end. The value is an object with start and end as YYYY-MM-DD strings.
- name: keywords
  content: date range picker, calendar, start, end, month grid, Vue 3, headless, accessible
features:
  category: Component
  label: 'C: DateRangePicker'
  github: /components/DateRangePicker/
  renderless: false
  level: 2
related:
  - /components/forms/date-picker
  - /composables/forms/create-date-picker
  - /composables/forms/create-calendar
---

# DateRangePicker

<DocsPageFeatures :frontmatter />

Choose a start and an end from a month grid. The value is `{ start, end }`. Each end is a `YYYY-MM-DD` string.

## Usage

The first click sets the start and clears an end. While the end is open, a click on or after the start sets the end. A click before the start replaces the start. A click after both ends exist starts a new range. Start and End are separate fields, so the two ends do not share one draft. The built-in presets are Today, Last 7 days, and This month. Omit `presets` for those three, or pass `[]` for none. A selected cell sets `data-mark` to `day`, `start`, `end`, or `between`.

::: gn-example
/components/date-range-picker/basic
:::

A day that `days` disables can sit between the ends. It cannot be an endpoint. A complete range closes the popover when the grid lives in Content.

## Anatomy

```vue Anatomy no-filename
<script setup lang="ts">
  import { DateRangePicker } from '@vuetify/v0'
</script>

<template>
  <DateRangePicker.Root>
    <DateRangePicker.Start />

    <DateRangePicker.End />

    <DateRangePicker.Activator />

    <DateRangePicker.Content>
      <DateRangePicker.Prev />

      <DateRangePicker.Title />

      <DateRangePicker.Next />

      <DateRangePicker.Grid>
        <DateRangePicker.Day />
      </DateRangePicker.Grid>

      <DateRangePicker.Preset />
    </DateRangePicker.Content>

    <DateRangePicker.Description />

    <DateRangePicker.Error />

    <DateRangePicker.HiddenInput />
  </DateRangePicker.Root>
</template>
```

## Architecture

Root is its own provider. It does not render [DatePicker](/components/forms/date-picker) around the slot, because a provider inside that slot cannot see the slot's contents. The grid parts are the DatePicker parts, reached as `DateRangePicker.Grid` and the rest. Start and End are Field with the side fixed. Set `name` and Root renders HiddenInput for you. Do not also place `DateRangePicker.HiddenInput` yourself. With `name`, both inputs submit the text. Without `name`, the placed input submits nothing.

```mermaid "DateRangePicker Architecture"
flowchart TD
  Picker["createDatePicker mode range"]
  Root["DateRangePicker.Root"]:::primary
  Start["DateRangePicker.Start"]
  End["DateRangePicker.End"]
  Grid["DateRangePicker.Grid"]

  Picker --> Root
  Root --> Start
  Root --> End
  Root --> Grid
```

## Examples

::: gn-example
/components/date-range-picker/months

### Two months

`months` shows that many adjacent months from one anchor. Prev and Next still move one month. An arrow keeps September beside August until the focused day leaves the pair. Each page has its own label. The grid slot's `pages` list is every page, and `weeks` is still only the first.

A day that spills into the next month is the same day as the in-month cell beside it. That spill stays outside. The in-month cell keeps the id, so the focus ring lands there. A click on either copy selects the day. A day that is only a spill, with no in-month copy, still cannot be selected.

Pass `page` as the page anchor on each day. That tells the spill copy from the in-month copy when both are on screen.

The linked pair is `months` on one grid. An independent pair is two roots on the same range. Give each its own `month`, set `showAdjacentMonths` to false, and set `noAutoNavigation`. Grid emits `boundary`. The parent focuses the other grid or sets `month`.

:::

## Accessibility

Root is `role="group"` with the accessible name Date range. The grid, the day cells, and the keys are the same as [DatePicker](/components/forms/date-picker#keyboard). Start and End are text fields named Start date and End date.

| Key | Default | Used for |
| --- | --- | --- |
| `DateRangePicker.label` | `Date range` | Root |
| `DatePicker.start` | `Start date` | Start |
| `DatePicker.end` | `End date` | End |
| `DatePicker.preset.last-7` | `Last 7 days` | The built-in week preset |
| `DatePicker.preset.month` | `This month` | The built-in month preset |
| `DatePicker.preset.today` | `Today` | A range whose start and end are today |

## FAQ

::: faq

??? What does the field text look like?

`YYYY-MM-DD/YYYY-MM-DD` for both ends. `YYYY-MM-DD/` while the end is still open. `/YYYY-MM-DD` while only the end is set. Start edits the text before the slash. End edits the text after it. Blur writes that side. An empty side clears that day, and clearing the last day clears the range unless `mandatory` is set. If the end is earlier than the start, the two swap.

??? Why is there no mode prop?

This root is range only. A single day and a range on one control is [DatePicker](/components/forms/date-picker) with `mode`. Changing mode clears the selection.

??? Do the two fields share a draft?

No. Each side keeps the text it is editing. The other field updates when the selection changes and that field is not focused.

??? Which days can sit inside the range?

A disabled day can sit between the ends. It cannot be an endpoint. A preset is refused when either endpoint is outside `min`, `max`, or `days`. The preset button shows the catalog string for `DatePicker.preset.<id>` when that key exists. The preset's own label is used only when the key is missing.

:::

<DocsApi />
