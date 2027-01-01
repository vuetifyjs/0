---
title: Palettes - Pre-built Color Systems and Generators
features:
  order: 3
  level: 2
meta:
  - name: description
    content: Use pre-built color palettes from Material, Tailwind, Bootstrap, Radix, and Ant. Generate complete themes from a single seed color with algorithmic adapters.
  - name: keywords
    content: vuetify0, palettes, color palette, material design, tailwind colors, bootstrap colors, theme generation, seed color, dynamic color
related:
  - /guide/features/theming
  - /composables/plugins/use-theme
  - /composables/registration/create-tokens
---

<script setup lang="ts">
  import DocsPaletteExplorer from '@/components/docs/DocsPaletteExplorer.vue'
</script>

# Palettes

Vuetify0 ships pre-built color data from popular design systems and generator adapters that create complete themes from a single brand color.

<DocsPageFeatures :frontmatter />

Palettes come in two forms. **Static palettes** are raw color data — a map of hues to shades — that you namespace under the `palette` option and reference from your themes. **Generator adapters** take a single seed color and hand back a ready-made `{ palette, themes }` pair by wrapping a third-party color algorithm.

Colors are wired up with token references: the `'{palette.tw.blue.500}'` string in the examples below points at a value in the `palette` map instead of hardcoding a hex, so one palette can back many theme roles. See [Theming](/guide/features/theming) for how references resolve.

Use the explorer to browse the static palettes. Click any swatch to copy its token path, then **Copy Config** for a ready-to-paste `createThemePlugin` setup seeded with the swatches you clicked. Palettes with far more shades than hues, like Material, render with their axes flipped so the grid stays readable.

<DocsPaletteExplorer />

## Static Palettes

| Import | Source | Hues | Shades |
| - | - | - | - |
| `@vuetify/v0/palettes/md1` | Material Design 1 | 16 | 50-900, A100-A700 |
| `@vuetify/v0/palettes/md2` | Material Design 2 | 19 | 50-900, A100-A700 |
| `@vuetify/v0/palettes/material` | Material Design 3 | 6 groups | tones 0-100 |
| `@vuetify/v0/palettes/tailwind` | Tailwind CSS | 22 | 50-950 |
| `@vuetify/v0/palettes/radix` | Radix Colors | 31 | 1-12 |
| `@vuetify/v0/palettes/ant` | Ant Design | 12 | 1-10 |
| `@vuetify/v0/palettes/bootstrap` | Bootstrap 6[^bootstrap-stops] | 16 | 025-975 |
| Docs themes[^bulma-scheme] | Bulma 1.0.4 | scheme roles | light, dark |

[^bulma-scheme]: The explorer's Bulma option is the `bulma-light` / `bulma-dark` scheme pair. Copy Config inlines those colors. There is no `@vuetify/v0/palettes/bulma` export.

```ts
import { tailwind } from '@vuetify/v0/palettes/tailwind'

app.use(
  createThemePlugin({
    palette: { tw: tailwind },
    themes: {
      light: {
        colors: {
          primary: '{palette.tw.blue.500}',
          secondary: '{palette.tw.slate.600}',
          error: '{palette.tw.red.500}',
        },
      },
    },
  })
)
```

> [!TIP]
> Static palettes are just data — they must be namespaced under a key in the `palette` option.

[^bootstrap-stops]: Shade keys are 025, 050, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, and 975. Each value is the sRGB hex for that Bootstrap 6 oklch stop.

## Generator Adapters

Generator adapters take a single brand color and produce a complete `palette` + `themes` object ready to pass to `createThemePlugin`. Each adapter wraps a third-party color algorithm. The color libraries are **optional peer dependencies** — install the peer for the generator you import; without it, module resolution fails at load time.

### Material

Uses Google's `@material/material-color-utilities` to generate tonal palettes following the Material Design 3 color system.

:::: code-group

```bash pnpm
pnpm add @material/material-color-utilities
```

```bash npm
npm install @material/material-color-utilities
```

```bash yarn
yarn add @material/material-color-utilities
```

```bash bun
bun add @material/material-color-utilities
```

::::

```ts
import { material } from '@vuetify/v0/palettes/material/generate'

const { palette, themes } = material('#6750A4')

app.use(createThemePlugin({ palette, themes }))
```

Options (second argument):

| Option | Type | Default | Notes |
| - | - | - | - |
| `variant` | `'tonalSpot' \| 'vibrant' \| 'expressive' \| 'fidelity' \| 'monochrome' \| 'neutral'` | `'tonalSpot'` | How the seed influences secondary and tertiary roles |
| `contrast` | `number` | `0` | Contrast preference passed through to Material's dynamic scheme |

### Ant Design

Uses `@ant-design/colors` to generate 10-shade ramps from a seed color.

:::: code-group

```bash pnpm
pnpm add @ant-design/colors
```

```bash npm
npm install @ant-design/colors
```

```bash yarn
yarn add @ant-design/colors
```

```bash bun
bun add @ant-design/colors
```

::::

```ts
import { ant } from '@vuetify/v0/palettes/ant/generate'

const { palette, themes } = ant('#1677ff')

app.use(createThemePlugin({ palette, themes }))
```

Options (second argument):

| Option | Type | Default | Notes |
| - | - | - | - |
| `background` | `string` | `'#141414'` | Background hex used when generating the dark ramp |

### Leonardo

Uses Adobe's `@adobe/leonardo-contrast-colors` to generate perceptually uniform ramps based on target contrast ratios against a background.

:::: code-group

```bash pnpm
pnpm add @adobe/leonardo-contrast-colors
```

```bash npm
npm install @adobe/leonardo-contrast-colors
```

```bash yarn
yarn add @adobe/leonardo-contrast-colors
```

```bash bun
bun add @adobe/leonardo-contrast-colors
```

::::

```ts
import { leonardo } from '@vuetify/v0/palettes/leonardo/generate'

const { palette, themes } = leonardo('#0ea5e9')

app.use(createThemePlugin({ palette, themes }))
```

Options (second argument):

| Option | Type | Default | Notes |
| - | - | - | - |
| `ratios` | `number[]` | `[1.25, 1.5, 2, 3, 4.5, 7, 11]` | Target contrast ratios against the background |
| `colorSpace` | `'CAM02' \| 'CAM02p' \| 'HSL' \| 'HSLuv' \| 'HSV' \| 'LAB' \| 'LCH' \| 'OKLAB' \| 'OKLCH' \| 'RGB'` | Leonardo's default | Color space for ramp generation |

## Overriding Colors

Use `mergeDeep` to override specific colors from a generated theme:

```ts
import { mergeDeep } from '@vuetify/v0'
import { material } from '@vuetify/v0/palettes/material/generate'

const { palette, themes } = material('#6750A4', { variant: 'vibrant' })

app.use(
  createThemePlugin({
    palette,
    themes: mergeDeep(themes, {
      light: {
        colors: {
          error: '#B00020',
        },
      },
    }),
  })
)
```

## Mixing Palettes

Combine generated palettes with static palette data by spreading them together:

```ts
import { mergeDeep } from '@vuetify/v0'
import { material } from '@vuetify/v0/palettes/material/generate'
import { tailwind } from '@vuetify/v0/palettes/tailwind'

const { palette: generated, themes } = material('#1B6EF3')

app.use(
  createThemePlugin({
    palette: { ...generated, tw: tailwind },
    themes: mergeDeep(themes, {
      light: {
        colors: {
          accent: '{palette.tw.amber.500}',
        },
      },
    }),
  })
)
```

## Custom Adapters

The `PaletteGenerator` type is exported from `@vuetify/v0/palettes` for building custom adapters that conform to the same `{ palette, themes }` return shape.

```ts
import type { PaletteGenerator } from '@vuetify/v0/palettes'

const myGenerator: PaletteGenerator<{ variant?: 'vibrant' | 'muted' }> = (seed, options) => {
  // ... derive palette + themes from seed
  return { palette, themes }
}
```

## FAQ

::: faq

??? What seed format do generators accept?

A CSS hex string with a leading `#` — 3, 6, or 8 hex digits (e.g. `#6750A4`, `#0ea`, `#6750A4FF`). Anything else throws `V0_PALETTE_INVALID_SEED`. Use `isV0Error(err, 'V0_PALETTE_INVALID_SEED')` when asserting in tests — see [Testing](/guide/tooling/testing).

??? What happens if I pass an unknown Material `variant`?

`material()` throws `V0_PALETTE_UNKNOWN_VARIANT`. Stick to `tonalSpot`, `vibrant`, `expressive`, `fidelity`, `monochrome`, or `neutral`.

??? Do I need every palette peer dependency installed?

No. Peers are optional until you import a `/generate` entry. Install only the library for the generator you use (`@material/material-color-utilities`, `@ant-design/colors`, or `@adobe/leonardo-contrast-colors`). Static palette imports need no peers.

:::
