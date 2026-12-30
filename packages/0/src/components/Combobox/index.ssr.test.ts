/**
 * @vitest-environment node
 *
 * happy-dom defines HTMLElement, so the unit project cannot see this throw.
 * Node does not declare the binding. A closed combobox still sets up its
 * content, and that setup used to evaluate `instanceof HTMLElement`.
 */
import { describe, expect, it } from 'vitest'
import { renderToString } from 'vue/server-renderer'

import { Combobox } from './index'

// Utilities
import { createSSRApp, defineComponent, h } from 'vue'

// Types
import type { Component } from 'vue'

describe('combobox SSR', () => {
  it('should render a closed combobox where HTMLElement is absent', async () => {
    expect(typeof HTMLElement).toBe('undefined')

    const app = createSSRApp(defineComponent({
      render: () => h(Combobox.Root as unknown as Component, () => [
        h(Combobox.Control as unknown as Component),
        h(Combobox.Content as unknown as Component, () => 'Apple'),
      ]),
    }))

    const html = await renderToString(app)

    expect(html).toContain('combobox')
  })
})
