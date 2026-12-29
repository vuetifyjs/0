---
"@vuetify/v0": minor
---

feat(Dialog): keep a closed dialog, select, or combobox panel out of the document until it opens

The panel mounts on the first open and then stays mounted. Pass `eager` on the content component to render it immediately. `Select.Content` and `Combobox.Content` already accept `eager`. `Dialog.Content` and `AlertDialog.Content` do too.
