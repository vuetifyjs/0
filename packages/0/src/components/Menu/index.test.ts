import { describe, expect, it } from 'vitest'

import { Menu } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'

// Types
import type { VueWrapper } from '@vue/test-utils'

interface KeySlot {
  attrs: {
    onKeydown: (event: KeyboardEvent) => void
  }
}

describe('menu', () => {
  function press (handler: (event: KeyboardEvent) => void, key: string, modifiers: Pick<KeyboardEventInit, 'altKey' | 'ctrlKey' | 'metaKey'> = {}) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers })
    handler(event)
    return event
  }

  function openCount (wrapper: VueWrapper) {
    return wrapper.findAll('[role="menu"][data-open="true"]').length
  }

  describe('activator', () => {
    function mountActivator () {
      let activator: KeySlot | undefined

      const wrapper = mount(Menu.Root, {
        props: { openDelay: 0, closeDelay: 0 },
        slots: {
          default: () => [
            h(Menu.Activator, null, {
              default: (props: KeySlot) => {
                activator = props
                return h('button', props.attrs, 'Actions')
              },
            }),
            h(Menu.Content, null, () => h(Menu.Item, null, () => 'Copy')),
          ],
        },
      })

      return { wrapper, onKeydown: (event: KeyboardEvent) => activator!.attrs.onKeydown(event) }
    }

    it.each([
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const)('should leave arrow keys with %s to the browser', async (_name, modifiers) => {
      const { wrapper, onKeydown } = mountActivator()
      await nextTick()

      const event = press(onKeydown, 'ArrowDown', modifiers)
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(openCount(wrapper)).toBe(0)
    })

    it('should ignore a key that is not an arrow', async () => {
      const { wrapper, onKeydown } = mountActivator()
      await nextTick()

      const event = press(onKeydown, 'a')
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(openCount(wrapper)).toBe(0)
    })

    it('should still open from an unmodified arrow', async () => {
      const { wrapper, onKeydown } = mountActivator()
      await nextTick()

      const event = press(onKeydown, 'ArrowDown')
      await nextTick()

      expect(event.defaultPrevented).toBe(true)
      expect(openCount(wrapper)).toBe(1)
    })
  })

  describe('menubar', () => {
    function mountBar () {
      let bar: KeySlot | undefined

      const wrapper = mount(Menu.Root, {
        props: { openDelay: 0, closeDelay: 0 },
        slots: {
          default: () => [
            h(Menu.Bar, null, {
              default: (props: KeySlot) => {
                bar = props
                return h(Menu.Activator, { value: 'file' }, () => 'File')
              },
            }),
            h(Menu.Content, { value: 'file' }, () => h(Menu.Item, null, () => 'New')),
          ],
        },
      })

      return { wrapper, onKeydown: (event: KeyboardEvent) => bar!.attrs.onKeydown(event) }
    }

    it.each([
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const)('should leave arrow keys with %s to the browser', async (_name, modifiers) => {
      const { wrapper, onKeydown } = mountBar()
      await nextTick()

      const event = press(onKeydown, 'ArrowDown', modifiers)
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(openCount(wrapper)).toBe(0)
    })

    it('should ignore a key that is not an arrow', async () => {
      const { wrapper, onKeydown } = mountBar()
      await nextTick()

      const event = press(onKeydown, 'a')
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(openCount(wrapper)).toBe(0)
    })

    it('should still open from an unmodified arrow', async () => {
      const { wrapper, onKeydown } = mountBar()
      await nextTick()

      const button = wrapper.get('button').element
      button.focus()
      const event = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true })
      Object.defineProperty(event, 'target', { value: button })
      onKeydown(event)
      await nextTick()

      expect(event.defaultPrevented).toBe(true)
      expect(openCount(wrapper)).toBe(1)
    })
  })

  describe('content', () => {
    function mountContent () {
      let content: KeySlot | undefined

      const wrapper = mount(Menu.Root, {
        props: { openDelay: 0, closeDelay: 0 },
        slots: {
          default: () => [
            h(Menu.Activator, null, () => 'Actions'),
            h(Menu.Content, { eager: true }, {
              default: (props: KeySlot) => {
                content = props
                return h(Menu.Item, null, () => 'Copy')
              },
            }),
          ],
        },
      })

      return { wrapper, onKeydown: (event: KeyboardEvent) => content!.attrs.onKeydown(event) }
    }

    it.each([
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const)('should leave arrow keys with %s to the browser', async (_name, modifiers) => {
      const { wrapper, onKeydown } = mountContent()
      await nextTick()

      const event = press(onKeydown, 'ArrowDown', modifiers)
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(openCount(wrapper)).toBe(0)
    })

    it('should ignore a key that is not an arrow', async () => {
      const { onKeydown } = mountContent()
      await nextTick()

      const event = press(onKeydown, 'a')

      expect(event.defaultPrevented).toBe(false)
    })

    it('should still handle an unmodified arrow', async () => {
      const { onKeydown } = mountContent()
      await nextTick()

      const event = press(onKeydown, 'ArrowDown')

      expect(event.defaultPrevented).toBe(true)
    })
  })
})
