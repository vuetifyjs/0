# @paper/bootstrap

Vue behavior for [Bootstrap 6](https://getbootstrap.com/)'s markup. Bootstrap ships the CSS; this package is the JavaScript — real Bootstrap 6 classes, driven by [Vuetify0](https://0.vuetifyjs.com).

Nothing about your stylesheet changes. There is no `theme.css` and no CSS in the package. Components render with no plugin. `createBootstrapPlugin()` is optional: it sets `data-bs-theme` and, when you pass a color, the matching `--bs-*` variable.

The Tier 1 catalog is implemented against the commit in `harness/PIN.md`. `BDatepicker` waits on `createDatePicker`. `BTable` is Tier 2 and is not in this package. The pin is Bootstrap `6.0.0-alpha.2`.

## Install

```bash
pnpm add @paper/bootstrap
```

Bootstrap itself is an **optional** peer (`bootstrap@>=6.0.0-0`). Load the pinned stylesheet:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/bootstrap@6.0.0-alpha.2/dist/css/bootstrap.min.css"
>
```

The package never imports it. Do not load `bootstrap.bundle.js`.
