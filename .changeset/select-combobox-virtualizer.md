---
"@vuetify/v0": minor
---

feat(Select): virtualize long Select and Combobox option lists

`SelectVirtualizer` and `ComboboxVirtualizer` mount only the options in view. Pass the items, a fixed item height, and the list height. Menus that render each option directly are unchanged.
