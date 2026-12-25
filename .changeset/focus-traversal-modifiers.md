---
"@vuetify/v0": patch
---

fix(Menu, Treeview, useRovingFocus, useVirtualFocus): leave navigation keys with Alt, Ctrl or Meta to the browser

Alt+Left moved the focus, collapsed a tree item or closed a submenu, and blocked going back in history. Ctrl+Home and Ctrl+End still jump to the first and last item in grid mode.
