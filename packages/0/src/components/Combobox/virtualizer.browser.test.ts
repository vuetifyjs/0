import { afterEach, describe, expect, it } from 'vitest'

import { Combobox, ComboboxVirtualizer } from './index'

// Utilities
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

// Types
import type { Component } from 'vue'

interface City {
  id: string
  text: string
}

const cities: City[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `city-${index}`,
  text: `City ${index}`,
}))

function mountCombobox () {
  let open: (() => void) | undefined

  const wrapper = mount(defineComponent({
    name: 'ComboboxVirtualizerHarness',
    setup () {
      return () => h(Combobox.Root, {}, {
        default: (slot: { open: () => void }) => {
          open = slot.open
          return [
            h(Combobox.Activator, () => h(Combobox.Control)),
            h(Combobox.Content, () => h(ComboboxVirtualizer as unknown as Component, {
              items: cities,
              itemHeight: 32,
              height: 240,
            }, {
              default: (props: { item: { raw: City } }) => h(Combobox.Item as unknown as Component, {
                id: props.item.raw.id,
                value: props.item.raw.text,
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

describe('comboboxVirtualizer', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('should mount only the options inside the window', async () => {
    const mounted = mountCombobox()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const count = wrapper.findAll('[role="option"]').length
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(40)
  })

  it('should highlight an option past the first window on ArrowDown', async () => {
    const mounted = mountCombobox()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const input = wrapper.get('[role="combobox"]').element
    for (let index = 0; index < 30; index++) {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    }
    await settle()

    const highlighted = wrapper.get('[role="option"][data-highlighted]')
    expect(highlighted.attributes('id')).toMatch(/option-city-29$/)
  })

  it('should highlight the ticket element when a decoy shares its id', async () => {
    const mounted = mountCombobox()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const option = wrapper.get('[role="option"]')
    const decoy = document.createElement('div')
    decoy.id = option.attributes('id')!
    document.body.prepend(decoy)

    try {
      const input = wrapper.get('[role="combobox"]').element
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await settle()

      expect(decoy.dataset.highlighted).toBeUndefined()
      expect(wrapper.get('[role="option"][data-highlighted]').element).toBe(option.element)
    } finally {
      decoy.remove()
    }
  })

  it('should show the filtered match from the full list', async () => {
    const mounted = mountCombobox()
    wrapper = mounted.wrapper
    await nextTick()
    mounted.open()
    await settle()

    const input = wrapper.get('input').element as HTMLInputElement
    input.value = 'City 999'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await settle()

    const options = wrapper.findAll('[role="option"]')
    expect(options.length).toBeGreaterThan(0)
    expect(options.length).toBeLessThan(10)
    expect(options.some(option => option.text() === 'City 999')).toBe(true)
  })
})
