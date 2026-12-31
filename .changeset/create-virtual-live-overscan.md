---
"@vuetify/v0": minor
---

feat(createVirtual): overscan follows a ref, and a keyed list keeps the visible rows when items change

`overscan` accepts a number or a getter. Pass a ref when the extra row count changes while the list is mounted; the next scroll reads it.

With `itemKey` set, the default anchor keeps the visible rows in place when items are prepended, appended, or removed. A list scrolled to the top stays at the top. A `scrollTo` in the same turn, after that change, keeps the position it just set. `anchor: 'start'`, `anchor: 'end'`, and a custom function are unchanged. Without `itemKey`, the scroll position is left alone.
