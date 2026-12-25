---
"@vuetify/v0": patch
---

fix(CarouselIndicator, Menu, Radio, Tabs, Treeview, useRovingFocus, useVirtualFocus): leave navigation keys with Alt, Ctrl or Meta to the browser

Alt+Left moved the focus, switched the tab, radio or slide, collapsed a tree item or closed a submenu, and blocked going back in history. Ctrl+Home and Ctrl+End still jump to the first and last item in grid mode.
