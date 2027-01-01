import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createLocaleFallback, useLocale } from './consumer'

describe('useLocale consumer', () => {
  it('should echo a key and return undefined from ti() without a plugin', () => {
    const locale = useLocale()

    expect(locale.t('Slider.label')).toBe('Slider.label')
    expect(locale.ti('Slider.label')).toBeUndefined()
    expect(locale.n(2)).toBe('2')
    expect(locale.size).toBe(0)
  })

  it('should return a new fallback on each call', () => {
    expect(createLocaleFallback()).not.toBe(createLocaleFallback())
  })

  it('should not import the locale catalog', () => {
    const source = readFileSync(join(import.meta.dirname, 'consumer.ts'), 'utf8')
    const runtime = source
      .split('\n')
      .filter(line => line.startsWith('import ') && !line.startsWith('import type '))
      .join('\n')

    expect(runtime).not.toContain('createTokens')
    expect(runtime).not.toContain('createPlugin')
    expect(runtime).not.toContain('createSingle')
    expect(runtime).not.toContain('./index')
  })

  it('should be the locale import SliderThumb uses', () => {
    const thumb = readFileSync(join(import.meta.dirname, '../../components/Slider/SliderThumb.vue'), 'utf8')

    expect(thumb).toContain('#v0/composables/useLocale/consumer')
    expect(thumb).not.toMatch(/#v0\/composables\/useLocale['"]/)
  })
})
