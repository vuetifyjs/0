---
title: Tokens - Material Design 1 CSS variables and theme setup
meta:
- name: description
  content: Material Design 1 names its tokens as CSS custom properties, --md1-*. The plugin installs the theme, the icon set, and reduced-motion detection. Pass flags to skip any of them, or import the stylesheets alone.
- name: keywords
  content: md1 tokens, css variables, md1 theme, createMd1Plugin, v0 aliases, design tokens, material design 1
features:
  category: Guide
  label: 'Tokens'
  level: 2
  order: 0
related:
  - /systems/md1
  - /systems/md1/edition
  - /systems/md1/color
  - /systems/md1/icon
---

# Tokens

<DocsPageFeatures :frontmatter />

Material Design 1 stores visual values in `--md1-*` custom properties. The theme plugin writes the color roles. The palette, spacing, type, and motion sit on `:root`.

The [Material Design 1](/systems/md1) page shows the install commands and the default `createMd1Plugin()` call. This page covers the rest of that setup. Icon roles, aliases, and mirroring are on the [Md1Icon](/systems/md1/icon) page.

## Plugin

Three options turn parts of the default setup off. Each key also accepts that plugin's own options when you want to configure it.

| Option | Effect |
|--------|--------|
| `{ theme: false }` | Skips the theme plugin. Use this when the app already calls `createThemePlugin` and will attach `Md1StyleSheetAdapter`, `md1Colors` and `md1DarkColors` itself |
| `{ icons: false }` | Skips installing the icon registry on the app. `Md1Icon` still draws from the built-in set[^icons-bundle] |
| `{ reducedMotion: false }` | Skips `createReducedMotionPlugin`. Use this when the host installs it itself. `Md1Ripple` reads it; with no plugin installed, `Md1Ripple` follows the operating system's `prefers-reduced-motion` setting, and the CSS stays gated on it either way |

[^icons-bundle]: `{ icons: false }` skips installation. It does not remove the glyph map from the bundle, because the plugin entry imports that map statically. Components that draw a glyph import `Md1Icon`, so an app using Material Design 1 controls already includes the map. To leave the map out, call `createMd1IconsPlugin` yourself and skip `createMd1Plugin`.

### Without the plugin

`theme.css` sets the light theme on `:root` and on `[data-theme="md1-light"]`. Import the stylesheets alone when the app uses only the light theme:

```ts main.ts
import '@paper/md1/theme.css'
import '@paper/md1/style.css'
```

Set `data-theme="md1-dark"` on an element and the `--md1-*` colors inside it switch to the dark surfaces and ink. Light stays the default. The attribute works on `<html>` or on a smaller subtree, such as a drawer.

## Custom properties

`colors.ts` and `design-system.ts` generate the values. Colors, ink, state overlays, and the elevation and shadow tokens sit on the theme attribute. The palette, spacing, keylines, radius, type, and motion sit on `:root`.

| Family | Examples |
|--------|----------|
| Palette | `--md1-indigo-500`, `--md1-grey-50`, `--md1-black`, `--md1-white`. The 2014 palette, 19 hues by 50 to 900 plus the A100 to A700 accents, from `@vuetify/v0/palettes/md1` |
| Roles | `--md1-primary`, `--md1-primary-dark`, `--md1-primary-light`, `--md1-primary-ink`, `--md1-accent`, `--md1-accent-light`, `--md1-accent-control`, `--md1-on-primary`, `--md1-error`, `--md1-app-bar`, `--md1-background`, `--md1-surface` |
| Ink and state | `--md1-text-primary`, `--md1-text-secondary`, `--md1-text-disabled`, `--md1-divider`, `--md1-icon-active`, `--md1-focus`, `--md1-pressed`, `--md1-hover`, `--md1-scrim` |
| Typography | `--md1-font-family`, `--md1-type-title-size`, `--md1-type-body-1-leading`, `--md1-type-button-weight`, `--md1-type-button-transform` |
| Elevation | `--md1-elevation-0` to `--md1-elevation-24`, `--md1-shadow-umbra` |
| Motion | `--md1-duration-standard`, `--md1-duration-enter`, `--md1-easing-decelerate`, `--md1-stagger`, `--md1-ripple-duration` |
| Layout | `--md1-spacing-1` to `--md1-spacing-5`, `--md1-keyline-margin`, `--md1-keyline-content`, `--md1-increment`, `--md1-touch-target`, `--md1-radius`, `--md1-icon-size` |

The [Color](/systems/md1/color), [Typography](/systems/md1/typography), [Elevation](/systems/md1/elevation), [Motion](/systems/md1/motion), and [Layout](/systems/md1/layout) guides list every token in each family.

The theme emits each color as its value and as space-separated RGB channels. Use `--md1-primary-channels` in `rgb(... / 0.4)` when you need a translucent overlay. The ink tokens are already translucent: black at 87%, 54%, 38%, and 12% on the light theme, white at 100%, 70%, 50%, and 12% on the dark one.

### Breakpoints

Breakpoints are not custom properties. They ship as `md1Breakpoints`, the documented dp table in JS: 480, 600, 840, 960, 1280, 1440, 1600, and 1920, keyed by the nominal width, with the 16 px desktop reduction on 1280 and above. The 1024 row, 1008 px effective, is in the documented table only. Vuetify0's `useBreakpoints` has its own named breakpoints and takes no Material Design 1 input, so map the table onto those names when a layout needs the spec's widths.

## The v0 bridge

A behavior fix in a wrapped Vuetify0 component reaches the Material Design 1 component without a separate Material Design 1 release. Where Material Design 1 has no prop for a behavior, use the Vuetify0 component the [catalog](/systems/md1#components) lists. Keyboard behavior comes from v0 too, except the date and time pickers, whose grids live in Material Design 1 until v0 has them.

Material Design 1 also writes its color roles onto the `--v0-*` names that Vuetify0 kits read, so a kit written against those names picks up Material Design 1's colors.

Most names match: `--v0-primary` copies `--md1-primary` and `--v0-background` copies `--md1-background`. The rest are translations into the kit vocabulary. `--v0-secondary` and `--v0-accent` read the accent, `--v0-surface-variant` and `--v0-pre` read the app bar color, `--v0-surface-tint` reads a bridge-only tint (the primary's 100 on the light theme, its 700 on the dark one, so code chips and table headers keep their contrast under white ink), `--v0-on-surface` reads the primary ink, `--v0-on-surface-variant` the secondary ink, and `--v0-border` the divider. Material Design 1 defines no info, success, or warning roles, so the bridge supplies the Vuetify 1.5 defaults (Blue 500, Green 500, Orange 600) for `--v0-info`, `--v0-success`, and `--v0-warning`. No Material Design 1 component reads them.[^bridge-severities]

Pass `{ v0Aliases: false }` to the adapter to skip the `--v0-*` names.

[^bridge-severities]: Vuetify 1.5.24, components/Vuetify/mixins/theme.ts:9-11 and stylus/settings/_theme.styl:25. The info, success, and warning colours are the defaults. The white ink on them is Vuetify's `text.theme`.
