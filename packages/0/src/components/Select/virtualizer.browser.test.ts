import { afterEach, describe, expect, it } from 'vitest'

import { Select, SelectVirtualizer } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

// Types
import type { Component } from 'vue'

interface City {
  id: string
  text: string
  value: string
}

const cities: City[] = Array.from({ length: 1000 }, (_, index) => {
  const text = index === 900 ? 'Zebra' : `City ${index}`
  return { id: `city-${index}`, text, value: text }
})

function mountSelect (multiple = false) {
  let open: (() => void) | undefined

  const wrapper = mount(defineComponent({
    name: 'SelectVirtualizerHarness',
    setup () {
      return () => h(Select.Root, { multiple }, {
        default: (slot: { open: () => void }) => {
          open = slot.open
          return [
            h(Select.Activator),
            h(Select.Content, () => h(SelectVirtualizer as unknown as Component, {
              items: cities,
              itemHeight: 32,
              height: 240,
            }, {
              default: (props: { item: { raw: City } }) => h(Select.Item as unknown as Component, {
                id: props.item.raw.id,
                value: props.item.raw.value,
                style: { height: '32px' },
              }, () => props.item.raw.text),
            })),
          ]
        },
      })
    },
  }), { attachTo: document.body })

  return { wrapper, open: () => open!() }
}

async function settle () {
  await nextTick()
  await nextTick()
}

describe('selectVirtualizer', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('should mount only the options inside the window', async () => {
    const mounted = mountSelect()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const count = wrapper.findAll('[role="option"]').length
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(40)
  })

  it('should highlight an option past the first window on ArrowDown', async () => {
    const mounted = mountSelect()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const activator = wrapper.get('[role="combobox"]').element
    for (let index = 0; index < 30; index++) {
      activator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    }
    await settle()

    const highlighted = wrapper.get('[role="option"][data-highlighted]')
    expect(highlighted.attributes('id')).toMatch(/option-city-29$/)
  })

  it('should highlight the ticket element when a decoy shares its id', async () => {
    const mounted = mountSelect()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const option = wrapper.get('[role="option"]')
    const decoy = document.createElement('div')
    decoy.id = option.attributes('id')!
    document.body.prepend(decoy)

    try {
      const activator = wrapper.get('[role="combobox"]').element
      activator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await settle()

      expect(decoy.dataset.highlighted).toBeUndefined()
      expect(wrapper.get('[role="option"][data-highlighted]').element).toBe(option.element)
    } finally {
      decoy.remove()
    }
  })

  it('should highlight a typeahead match that starts off screen', async () => {
    const mounted = mountSelect(true)
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const activator = wrapper.get('[role="combobox"]').element
    activator.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }))
    await settle()

    const highlighted = wrapper.get('[role="option"][data-highlighted]')
    expect(highlighted.attributes('id')).toMatch(/option-city-900$/)
    expect(highlighted.text()).toBe('Zebra')
  })
})
