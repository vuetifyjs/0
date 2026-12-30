import { describe, expect, it, vi, beforeEach } from 'vitest'

// Composables
import { createStackPlugin } from '#v0/composables/useStack'

import { hydrate } from '#v0/test-utils/hydrate'

import { Dialog } from './index'

// Utilities
import { h } from 'vue'

// Types
import type { Component } from 'vue'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn()
  HTMLDialogElement.prototype.close = vi.fn()
})

describe('dialog SSR hydration', () => {
  it('hydrates a closed Dialog without mismatch warnings', async () => {
    const { html, mismatches } = await hydrate(
      () =>
        h(Dialog.Root as unknown as Component, { id: 'test-dialog' }, () => [
          h(Dialog.Activator as unknown as Component, {}, () => 'Open'),
          h(Dialog.Content as unknown as Component, {}, () => [
            h(Dialog.Title as unknown as Component, {}, () => 'Dialog Title'),
            h(Dialog.Description as unknown as Component, {}, () => 'Dialog description.'),
            h(Dialog.Close as unknown as Component, {}, () => 'Close'),
          ]),
        ]),
      {
        setup: app => app.use(createStackPlugin()),
      },
    )

    expect(html).toContain('Open')
    expect(html).not.toContain('Dialog Title')
    expect(mismatches).toEqual([])
  })

  it('should hydrate an open Dialog with its content', async () => {
    const { html, mismatches } = await hydrate(
      () =>
        h(Dialog.Root as unknown as Component, { id: 'test-dialog', modelValue: true }, () => [
          h(Dialog.Activator as unknown as Component, {}, () => 'Open'),
          h(Dialog.Content as unknown as Component, {}, () => [
            h(Dialog.Title as unknown as Component, {}, () => 'Dialog Title'),
            h(Dialog.Description as unknown as Component, {}, () => 'Dialog description.'),
            h(Dialog.Close as unknown as Component, {}, () => 'Close'),
          ]),
        ]),
      {
        setup: app => app.use(createStackPlugin()),
      },
    )

    expect(html).toContain('Dialog Title')
    expect(mismatches).toEqual([])
  })
})
