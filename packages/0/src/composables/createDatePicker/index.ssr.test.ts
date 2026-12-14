/**
 * SSR tests for createDatePicker.
 *
 * `vi.mock` is file-wide, so the `IN_BROWSER` stub stays out of the browser tests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Utilities
import { effectScope } from 'vue'

vi.mock('#v0/constants/globals', async () => ({
  ...await vi.importActual('#v0/constants/globals'),
  IN_BROWSER: false,
}))

import { createDatePicker } from './index'

describe('createDatePicker SSR', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should not schedule a midnight timer during server render', () => {
    const pending = vi.getTimerCount()
    const scope = effectScope()

    scope.run(() => {
      const picker = createDatePicker({ month: '2026-08' })

      expect(picker.text.value).toBe('')
    })

    expect(vi.getTimerCount()).toBe(pending)

    scope.stop()
  })
})
