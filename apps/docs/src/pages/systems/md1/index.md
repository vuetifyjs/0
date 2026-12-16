---
title: Material Design 1 - Vue design system on Vuetify0
meta:
- name: description
  content: Material Design 1 builds a Vue design system on Vuetify0. It includes CSS tokens, Material icons, and Md1* components that wrap v0's headless compounds.
- name: keywords
  content: md1, material design 1, vuetify 10th anniversary edition, material design 2014, vue design system, vuetify0, paper, paper md1, design tokens, md1 components, material icons
features:
  category: Guide
  label: 'Material Design 1'
  level: 2
  order: 0
related:
  - /systems/md1/edition
  - /systems/md1/tokens
  - /systems/md1/button
---

# Material Design 1

<DocsPageFeatures :frontmatter />

Material Design 1 is the Vuetify 10th Anniversary Edition of the 2014 guidelines, as a design system for Vue on [Vuetify0](/). It ships tokens, CSS, and `Md1*` components. v0 handles behavior and accessibility. Material Design 1 handles appearance.

<DocsSystemActivator palette="md1" />

<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
  <DocsCard href="/demo/md1/" hoverable>
    <div class="text-lg font-semibold mb-2">Dashboard</div>
    <div class="text-sm text-on-surface-variant">A demo of these components, including the navigation drawer, inbox, and orders.</div>
  </DocsCard>
</div>

> [!NOTE]
> Reference: [m1.material.io](https://m1.material.io/). The Vue package is MIT.

::: ds-example no-resize
/systems/md1/overview
:::

## Installation

::: code-group no-filename

```bash pnpm
pnpm add @paper/md1
```

```bash npm
npm install @paper/md1
```

```bash yarn
yarn add @paper/md1
```

```bash bun
bun add @paper/md1
```

:::

The plugin registers the theme adapter, the two themes, the icon set, and reduced-motion detection:

```ts main.ts
import { createApp } from 'vue'
import { createMd1Plugin } from '@paper/md1'

import '@paper/md1/theme.css'
import '@paper/md1/style.css'

import App from './App.vue'

createApp(App)
  .use(createMd1Plugin())
  .mount('#app')
```

Use `createMd1Plugin()`. It registers `md1-light` as the default and follows the operating system into `md1-dark`.

The [tokens](/systems/md1/tokens) page covers options that skip the theme, the icon registry, or reduced-motion detection, importing the stylesheets without the plugin, and the `--v0-*` color bridge. The [edition](/systems/md1/edition) page covers the pinned spec and how much of the archive this package implements.

## Components

`@paper/md1` exports every component below, and each one has its own page.

| Component | What it wraps | Page |
|-----------|---------------|------|
| `Md1Autocomplete` | v0 `Combobox` | [Autocomplete](/systems/md1/autocomplete) |
| `Md1BottomNavigation` | v0 `createSingle` | [Bottom navigation](/systems/md1/bottom-navigation) |
| `Md1BottomSheet` | v0 `Dialog` | [Bottom sheet](/systems/md1/bottom-sheet) |
| `Md1Button` | v0 `Button` | [Button](/systems/md1/button) |
| `Md1Card` | v0 `Atom` | [Card](/systems/md1/card) |
| `Md1Checkbox` | v0 `Checkbox` | [Checkbox](/systems/md1/checkbox) |
| `Md1Chip` | v0 `Atom` or `Button` | [Chip](/systems/md1/chip) |
| `Md1DataTable` | v0 `DataTable` | [Data table](/systems/md1/data-table) |
| `Md1DatePicker` | a Material Design 1 grid on v0 `useRovingFocus` | [Date picker](/systems/md1/date-picker) |
| `Md1Dialog` | v0 `Dialog` | [Dialog](/systems/md1/dialog) |
| `Md1Divider` | v0 `Atom` | [Divider](/systems/md1/divider) |
| `Md1DropdownButton` | v0 `Menu` | [Dropdown button](/systems/md1/dropdown-button) |
| `Md1ExpansionPanel` | v0 `ExpansionPanel` | [Expansion panel](/systems/md1/expansion-panel) |
| `Md1Fab` | v0 `Button` | [FAB](/systems/md1/fab) |
| `Md1FeatureDiscovery` | v0 `Tour` | [Feature discovery](/systems/md1/feature-discovery) |
| `Md1GridList` | v0 `Atom` | [Grid list](/systems/md1/grid-list) |
| `Md1Icon` | v0 `createTokens` | [Icon](/systems/md1/icon) |
| `Md1IconToggle` | v0 `Toggle` | [Icon toggle](/systems/md1/icon-toggle) |
| `Md1List` | v0 `createSelection` | [List](/systems/md1/list) |
| `Md1Menu` | v0 `Menu` | [Menu](/systems/md1/menu) |
| `Md1NavigationDrawer` | v0 `Dialog` when temporary | [Navigation drawer](/systems/md1/navigation-drawer) |
| `Md1ProgressCircular` | v0 `Progress` | [Progress circular](/systems/md1/progress-circular) |
| `Md1ProgressLinear` | v0 `Progress` | [Progress linear](/systems/md1/progress-linear) |
| `Md1Radio` | v0 `Radio` | [Radio](/systems/md1/radio) |
| `Md1Ripple` | v0 `useEventListener` | [Ripple](/systems/md1/ripple) |
| `Md1SearchBar` | v0 `Combobox` | [Search bar](/systems/md1/search-bar) |
| `Md1Slider` | v0 `Slider` | [Slider](/systems/md1/slider) |
| `Md1Snackbar` | v0 `Snackbar` | [Snackbar](/systems/md1/snackbar) |
| `Md1Stepper` | v0 `Step` | [Stepper](/systems/md1/stepper) |
| `Md1Subheader` | v0 `Atom` | [Subheader](/systems/md1/subheader) |
| `Md1Switch` | v0 `Switch` | [Switch](/systems/md1/switch) |
| `Md1Tabs` | v0 `Tabs` | [Tabs](/systems/md1/tabs) |
| `Md1TextField` | v0 `Input` | [Text field](/systems/md1/text-field) |
| `Md1TimePicker` | a Material Design 1 clock on v0 `Radio` | [Time picker](/systems/md1/time-picker) |
| `Md1ToggleButtons` | v0 `Toggle` | [Toggle buttons](/systems/md1/toggle-buttons) |
| `Md1Toolbar` | v0 `Atom` | [Toolbar](/systems/md1/toolbar) |
| `Md1Tooltip` | v0 `Tooltip` | [Tooltip](/systems/md1/tooltip) |

These components have no named slots. Each region is its own component. Pass `namespace` only when you nest two of the same compound.

Style and pattern guides are listed in the navigation. A pattern page composes these components and adds no `Md1*` export.

> [!NOTE]
> Material Design 1 is in preview. Component APIs can change between minor versions. These pages write their prop tables by hand until the generated API reference covers `@paper/*`.
