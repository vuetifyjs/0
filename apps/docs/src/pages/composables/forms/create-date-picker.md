---
title: createDatePicker - Field, open state, and presets around a month grid
meta:
- name: description
  content: Text field, open state, and named presets around a Gregorian month grid. The grid is createCalendar. The value is a day or a range.
- name: keywords
  content: createDatePicker, date picker, presets, YYYY-MM-DD, range, composable, Vue 3, headless
features:
  category: Composable
  label: 'E: createDatePicker'
  github: /composables/createDatePicker/
  level: 2
related:
  - /components/forms/date-picker
  - /components/forms/date-range-picker
  - /composables/forms/create-calendar
---

# createDatePicker

<DocsPageFeatures :frontmatter />

A text field, an open flag, and named presets around a month grid. The grid is [createCalendar](/composables/forms/create-calendar). This composable does not build a second one.

## Usage

```ts collapse
import { shallowRef } from 'vue'
import { createDatePicker } from '@vuetify/v0'

const value = shallowRef<string>()
const picker = createDatePicker({ value, month: '2026-08' })

picker.edit('2026-08-12')
picker.commit()
picker.text.value // '2026-08-12'

picker.apply('today')
picker.show()
```

`months` is forwarded to the grid. The first month stays `month`. Prev and next still move one month.

Call it inside a component `setup` or an `effectScope`. The grid's watchers belong to that scope. Outside one, writing the value does not update the selection.

The field text is canonical. Single mode is `YYYY-MM-DD`. Range mode is `YYYY-MM-DD/YYYY-MM-DD`, `YYYY-MM-DD/` while the end is open, or `/YYYY-MM-DD` while only the end is set. There is no format string.

## Adapters

An omitted `adapter` is the installed [date plugin](/composables/plugins/use-date) when this call runs inside a component, and a new [V0PlainDateAdapter](/composables/plugins/use-date#adapters) otherwise. Pass an adapter only when you already hold the one the grid should use. An adapter this call constructed and then passed in does not follow a live `locale`. `namespace` names the date plugin, and it defaults to `v0:date`. That is not the component namespace.

Built-in preset spans count Gregorian civil days. A non-Gregorian adapter needs your own presets.

## Architecture

The grid owns the month, the focused day, and the selection. This composable owns the draft, the open flag, the preset list, and validation through [createInput](/composables/forms/create-input). [DatePicker](/components/forms/date-picker) binds a popover to `open`. The composable does not.

```mermaid "createDatePicker Architecture"
flowchart TD
  Calendar["createCalendar"]
  Input["createInput"]
  Picker["createDatePicker"]:::primary
  Root["DatePicker.Root"]

  Calendar --> Picker
  Input --> Picker
  Picker --> Root
```

## Reactivity

| Property | Reactive | Notes |
| --- | --- | --- |
| `value` | yes | The selection. A string, or `{ start, end }` |
| `text` | yes | Canonical field text for that selection |
| `draft` | yes | Text `commit` parses |
| `open` | yes | Popover flag. `show`, `hide`, and `toggle` write it |
| `presets` | yes | The built-in set, your list, or none |
| `isDisabled` / `isReadonly` | yes | The control flags. `days` is the grid |
| `month` / `focused` / `label` | yes | From the grid |

`commit` parses `draft`. An empty draft clears, unless `mandatory` is set or the control is blocked. A day the grid would refuse does not write, and the invalid message is `DatePicker.invalid`. `edge` writes one side of a range. `apply` writes a preset onto the model, then pages to its start. `select` only accepts a day that is in month on a visible page, and a second click on the selected day clears it, so a preset does not call `select`.

`disabled` blocks open, commit, apply, and select. `readonly` blocks commit, apply, and select. The popover can still open. `days` is forwarded as the grid's `disabled`.

Omit `presets` for the built-in set. Single mode is Today. Range mode is Today, Last 7 days (`last-7`), and This month (`month`). `false` or `[]` means none. An array replaces the built-in set. A function preset receives today's `YYYY-MM-DD` when `apply` runs.

`close` defaults to true. The open flag turns off when a transition reaches a complete value while it is already open. Mount, a clear, and paging do not close it.

## Examples

::: gn-example
/composables/create-date-picker/basic

### A day from the grid

The grid opens on August 2026. A click selects that day and `text` becomes its `YYYY-MM-DD`. A second click on the same day clears it. Today writes the current day and pages to its month, even when that month is not August. Previous and Next only page.

The buttons call `apply` with the preset id. They do not call `select`. `select` cannot reach a day that is off the visible page, and it would clear a day that is already selected.
:::

## FAQ

::: faq

??? Does this build the month grid?

No. [createCalendar](/composables/forms/create-calendar) is the grid. This composable adds the field text, the open flag, presets, and validation.

??? Why does apply not call select?

`select` accepts a day that is in month on a visible page and is not disabled. A range of seven days is not two such calls. A second `select` on the selected day clears it. An end with no start is completed by the click, and a click after that end swaps the two. `apply` writes the model, then pages to the start.

??? What does days do?

It is the grid's disabled days. `true` refuses every day. An array refuses those dates. A function refuses the days it returns true for. The control's own `disabled` is a separate flag.

??? What if the preset id is unknown?

`apply` returns false and writes nothing. A preset whose endpoint is outside `min`, `max`, or `days` does the same. A string preset in range mode, or an object preset in single mode, is refused.

:::

<DocsApi />
