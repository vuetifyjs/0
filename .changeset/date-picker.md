---
"@vuetify/v0": minor
---

feat(DatePicker): select a day or a range from a month grid

DatePicker and DateRangePicker open a month grid. The value is a `YYYY-MM-DD` day, or `{ start, end }` for a range. Presets write a named selection. Day cells set `data-weekend` from the locale's weekend. Saturday and Sunday is the default. Set `months` to show that many adjacent months on one grid. The first month stays `month`. Prev and Next still move one month. Two calendars can share one range. `showAdjacentMonths` hides spill days. `noAutoNavigation` emits `boundary` from the grid instead of paging.
