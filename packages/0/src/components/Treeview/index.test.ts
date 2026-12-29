import { describe, expect, it } from 'vitest'

import { Treeview } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'

describe('treeview', () => {
  describe('modifier keys', () => {
    function mountTree () {
      let list: { attrs: { onKeydown: (event: KeyboardEvent) => void } } | undefined

      const wrapper = mount(Treeview.Root, {
        slots: {
          default: () => h(Treeview.List as never, null, {
            default: (props: { attrs: { onKeydown: (event: KeyboardEvent) => void } }) => {
              list = props
              return [
                h(Treeview.Item as never, { value: 'parent' }, {
                  default: () => [
                    h('span', 'Parent'),
                    h(Treeview.Content as never, () =>
                      h(Treeview.Group as never, () =>
                        h(Treeview.Item as never, { value: 'child' }, () => 'Child'),
                      ),
                    ),
                  ],
                }),
                h(Treeview.Item as never, { value: 'sibling' }, () => 'Sibling'),
              ]
            },
          }),
        },
      })

      return {
        wrapper,
        press (key: string, modifiers: Pick<KeyboardEventInit, 'altKey' | 'ctrlKey' | 'metaKey'> = {}) {
          const event = new KeyboardEvent('keydown', {
            key,
            cancelable: true,
            bubbles: true,
            ...modifiers,
          })
          Object.defineProperty(event, 'target', { value: wrapper.get('[role="tree"]').element })
          Object.defineProperty(event, 'currentTarget', { value: wrapper.get('[role="tree"]').element })
          list!.attrs.onKeydown(event)
          return event
        },
      }
    }

    it.each([
      ['Alt', { altKey: true }],
      ['Ctrl', { ctrlKey: true }],
      ['Meta', { metaKey: true }],
    ] as const)('should leave navigation keys with %s to the browser', async (_name, modifiers) => {
      const { wrapper, press } = mountTree()
      await nextTick()

      press('ArrowDown')
      press('ArrowRight')
      await nextTick()
      expect(wrapper.text()).toContain('Child')

      for (const key of ['ArrowLeft', 'ArrowDown', 'Home', 'End']) {
        const event = press(key, modifiers)
        expect(event.defaultPrevented).toBe(false)
      }

      expect(wrapper.findAll('[role="treeitem"]')[0]?.attributes('tabindex')).toBe('0')
    })

    it('should ignore a key that is not navigation', async () => {
      const { press } = mountTree()
      await nextTick()

      const event = press('a')

      expect(event.defaultPrevented).toBe(false)
    })
  })
})
