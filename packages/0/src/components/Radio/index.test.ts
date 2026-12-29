import { describe, expect, it } from 'vitest'

import { Radio } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'

describe('radio', () => {
  describe('modifier keys', () => {
    function mountGroup () {
      const model = ref<string | undefined>('item-1')
      const itemProps: Record<string, { attrs: { onKeydown: (event: KeyboardEvent) => void } }> = {}

      mount(Radio.Group, {
        props: {
          'modelValue': model.value,
          'onUpdate:modelValue': (value: unknown) => {
            model.value = value as string | undefined
          },
        },
        slots: {
          default: () => ['item-1', 'item-2'].map(value =>
            h(Radio.Root as never, { value }, {
              default: (props: { attrs: { onKeydown: (event: KeyboardEvent) => void } }) => {
                itemProps[value] = props
                return h('span', props.attrs, value)
              },
            }),
          ),
        },
      })

      return { model, itemProps }
    }

    function press (handler: (event: KeyboardEvent) => void, key: string, modifiers: Pick<KeyboardEventInit, 'altKey' | 'ctrlKey' | 'metaKey'> = {}) {
      const event = new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers })
      handler(event)
      return event
    }

    it.each([
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const)('should leave arrow keys with %s to the browser', async (_name, modifiers) => {
      const { model, itemProps } = mountGroup()
      await nextTick()

      const event = press(itemProps['item-1']!.attrs.onKeydown, 'ArrowRight', modifiers)
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(model.value).toBe('item-1')
    })

    it('should ignore a key that is not an arrow', async () => {
      const { model, itemProps } = mountGroup()
      await nextTick()

      const event = press(itemProps['item-1']!.attrs.onKeydown, 'a')
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(model.value).toBe('item-1')
    })

    it('should still move selection on an unmodified arrow', async () => {
      const { model, itemProps } = mountGroup()
      await nextTick()

      const event = press(itemProps['item-1']!.attrs.onKeydown, 'ArrowRight')
      await nextTick()

      expect(event.defaultPrevented).toBe(true)
      expect(model.value).toBe('item-2')
    })
  })
})
