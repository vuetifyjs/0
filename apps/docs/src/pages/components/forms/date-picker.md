---
title: DatePicker - Month grid for one day
meta:
- name: description
  content: Headless month grid for choosing one day. The value is a YYYY-MM-DD string, and the field uses that same text.
- name: keywords
  content: date picker, calendar, month grid, YYYY-MM-DD, presets, Vue 3, headless, accessible
features:
  category: Component
  label: 'C: DatePicker'
  github: /components/DatePicker/
  renderless: false
  level: 2
related:
  - /composables/forms/create-date-picker
  - /composables/forms/create-calendar
  - /components/forms/date-range-picker
---

# DatePicker

<DocsPageFeatures :frontmatter />

Choose one day from a month grid. The value is a `YYYY-MM-DD` string. The field uses that same text.

## Usage

Type a day into the field, or click a cell. Today is the built-in preset. Arrow keys move the focused day. Enter or Space selects it. Set `months` and render `pages` to show adjacent months. The title stays on the first one. The [date range picker](/components/forms/date-range-picker) example does this.

::: gn-example
/components/date-picker/basic
:::

## Anatomy

```vue Anatomy no-filename
<script setup lang="ts">
  import { DatePicker } from '@vuetify/v0'
</script>

<template>
  <DatePicker.Root>
    <DatePicker.Field />

    <DatePicker.Activator />

    <DatePicker.Content>
      <DatePicker.Prev />

      <DatePicker.Title />

      <DatePicker.Next />

      <DatePicker.Grid>
        <DatePicker.Day />
      </DatePicker.Grid>

      <DatePicker.Preset />
    </DatePicker.Content>

    <DatePicker.Description />

    <DatePicker.Error />

    <DatePicker.HiddenInput />
  </DatePicker.Root>
</template>
```

## Architecture

Root owns the value, the field text, and whether the popover is open. Grid is one tab stop. Day is one cell, and you render one for each day Grid gives you. Title names the grid. Prev and Next page the month. Preset writes a named selection. Field edits the canonical text. Description and Error hold help text and validation messages. Set `name` and Root renders HiddenInput for you. Do not also place `DatePicker.HiddenInput` yourself. With `name`, both inputs submit the text. Without `name`, the placed input submits nothing.

```mermaid "DatePicker Architecture"
flowchart TD
  Picker["createDatePicker"]
  Root["DatePicker.Root"]:::primary
  Field["DatePicker.Field"]
  Grid["DatePicker.Grid"]
  Day["DatePicker.Day"]
  Preset["DatePicker.Preset"]

  Picker --> Root
  Root --> Field
  Root --> Grid
  Grid --> Day
  Root --> Preset
```

## Examples

::: gn-example
/components/date-picker/popover

### Open the month

The grid sits in the popover. Activator toggles it with the native `popovertarget`, so the button has no click handler of its own. A click handler would toggle the popover twice. Choosing a day closes the popover. Clearing the field, and paging the month, leave it open.

The field is a text input, not `<input type="date">`. Blur writes `YYYY-MM-DD`. A day the grid would refuse stays in the field and the control becomes invalid. An empty field clears the selection, unless `mandatory` is set.
:::

## Accessibility

Root is `role="group"`. Grid is `role="grid"` and one tab stop. Put the weekday names in a row of `columnheader`, and each week in a row. Each Day is `role="gridcell"` and is not in the tab order. The grid points at the focused day with `aria-activedescendant`. When Title is mounted, the grid is named by that caption. Otherwise the accessible name is the month label. A readonly grid sets `aria-readonly`.

### Keyboard

The keys apply while Grid is focused. A disabled grid ignores them and leaves the browser default in place.

| Key | Action |
| --- | --- |
| `ArrowLeft` / `ArrowRight` | Move one day inside the visible grid, including a spill day. Left and right swap under RTL. The month changes when the day leaves the grid |
| `ArrowUp` / `ArrowDown` | Move one week inside the visible grid. The month changes when the week leaves the grid |
| `Home` / `End` | Move to the first or last day of the focused week. A spill day in that week keeps the visible month |
| `PageUp` / `PageDown` | Previous or next month |
| `Shift+PageUp` / `Shift+PageDown` | Previous or next year |
| `Enter` / `Space` | Select the focused day when it belongs to the visible month. A spill day is not a selection |
| `Escape` | Close the popover when it is open |

`showAdjacentMonths` defaults to true, so spill days stay in the grid. `noAutoNavigation` makes Grid emit `boundary` when an arrow leaves the visible months, instead of changing the month.

`readonly` still moves focus. Enter and Space do not change the selection. Prev and Next stay available. `disabled` takes the grid out of the tab order, disables Prev, Next, Preset, and Activator, and closes an open popover.

### Locale keys

Names come from [useLocale](/composables/plugins/use-locale). Without a translation, the control uses the English default.

| Key | Default | Used for |
| --- | --- | --- |
| `DatePicker.label` | `Date` | Root and the single field |
| `DatePicker.start` | `Start date` | The start field when `mode` is `range` |
| `DatePicker.end` | `End date` | The end field when `mode` is `range` |
| `DatePicker.previous` | `Previous month` | Prev |
| `DatePicker.next` | `Next month` | Next |
| `DatePicker.invalid` | `Invalid date` | A typed day the grid refused |
| `DatePicker.preset.today` | `Today` | The built-in today preset |
| `Input.required` | `Required` | The `required` rule |

## FAQ

::: faq

??? What does v-model hold?

A `YYYY-MM-DD` string, or nothing. The field shows that string. There is no format token. Set `mode="range"` on Root when you want `{ start, end }` on this same compound. [DateRangePicker](/components/forms/date-range-picker) is that mode with its own start and end fields.

??? How do I style weekends?

Day sets `data-weekend` when that day is a weekend in the active locale. The date adapter's `weekendDays` reads CLDR week data for the locale. Saturday and Sunday is the default, including `en-US`. `ar-EG` uses Friday and Saturday, `fa-IR` uses Friday, and `en-IN` uses Sunday. The attribute is absent on every other day, so `[data-weekend]` styles only the weekend. Changing `firstDayOfWeek` moves the columns and leaves the weekend days where they are.

??? What is the difference between disabled and days?

`disabled` blocks the control. It does not open, and it does not commit, apply, or select. `days` is the grid. `true` refuses every day, an array refuses those `YYYY-MM-DD` days, and a function refuses the days it returns true for. Paging still runs. `readonly` blocks commit, apply, and select, and the popover can still open.

??? When does the popover close?

After the selection becomes complete, while the popover is already open. The value present at creation does not close it. Clearing the day does not close it. Paging does not close it. Set `close` to `false` to keep it open. `disabled` closes it.

??? What do the presets do?

With `presets` omitted, single mode offers Today. An array replaces that set. `[]` offers none. A preset writes the selection in one step, including a day that is not on the visible month, then pages to it. A preset is refused when an endpoint is outside `min`, `max`, or `days`. The preset button shows the catalog string for `DatePicker.preset.<id>` when that key exists. The preset's own label is used only when the key is missing, so an id of `today`, `last-7`, or `month` shows Today, Last 7 days, or This month.

??? How does the field validate?

Blur parses the field. A refused day sets the invalid error and leaves the selection unchanged. `required` and `rules` are read when Root is set up. Description and Error register with Root while they are mounted.

??? Can two pickers share a page?

Yes. Give each Root its own `namespace`, and pass that same value to every part of that picker. The default is `v0:date-picker`.

:::

<DocsApi />
