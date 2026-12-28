/**
 * @module useLocale/consumer
 *
 * @internal
 * Injection reader for a component that only needs `locale.ti(key) ?? english`.
 * The `useLocale` entry also loads the message catalog. `createLocalePlugin`
 * still provides under `v0:locale`. This reads that key and nothing else.
 */

// Utilities
import { isUndefined } from '#v0/utilities'
import { hasInjectionContext, inject } from 'vue'

// Types
import type { LocaleContext } from './index'

const DEFAULT_NAMESPACE = 'v0:locale'

export function createLocaleFallback (): LocaleContext {
  return {
    size: 0,
    t: (key: string) => key,
    ti: () => undefined,
    n: String,
  } as unknown as LocaleContext
}

/**
 * Read the installed locale, or a catalog-free fallback when none is installed.
 *
 * @example
 * ```ts
 * import { useLocale } from '@vuetify/v0'
 *
 * const locale = useLocale()
 * locale.ti('Slider.label') ?? 'Slider'
 * ```
 */
export function useLocale (namespace = DEFAULT_NAMESPACE): LocaleContext {
  if (!hasInjectionContext()) return createLocaleFallback()

  // eslint-disable-next-line no-restricted-syntax -- reads the injection createLocalePlugin installed (PHILOSOPHY §6.5)
  const provided = inject<LocaleContext | undefined>(namespace, undefined)
  if (!isUndefined(provided)) return provided

  return createLocaleFallback()
}
