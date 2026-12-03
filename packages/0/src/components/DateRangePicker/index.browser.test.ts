import { afterEach, describe, expect, it } from 'vitest'

import { DateRangePicker } from './index'

// Utilities
import { isUndefined } from '#v0/utilities'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

// Types
import type { DatePickerFieldSlotProps, DatePickerGridSlotProps } from '#v0/components/DatePicker'
import type { CalendarValue } from '#v0/composables/createCalendar'
import type { VueWrapper } from '@vue/test-utils'

const wrappers: VueWrapper[] = []

afterEach(() => {
  while (wrappers.length > 0) {
    wrappers.pop()!.unmount()
  }
})

function cells (grid: DatePickerGridSlotProps) {
  return grid.weeks.flat().map(cell => h(DateRangePicker.Day, { iso: cell.iso, key: cell.iso }))
}

function mountRange () {
  const model = shallowRef<CalendarValue>(undefined)

  const Host = defineComponent({
    setup () {
      return () => h(DateRangePicker.Root, {
        'month': '2026-08',
        'modelValue': model.value,
        'onUpdate:modelValue': (value: CalendarValue) => {
          model.value = value
        },
      }, {
        default: () => h(DateRangePicker.Grid, null, { default: cells }),
      })
    },
  })

  const wrapper = mount(Host, { attachTo: document.body })

  wrappers.push(wrapper)

  return { model, wrapper }
}

function day (wrapper: VueWrapper, text: string) {
  return wrapper.findAll('[role="gridcell"]').find(node => {
    return node.text() === text && isUndefined(node.attributes('data-outside'))
  })
}

describe('dateRangePicker', () => {
  it('should complete a range on the second click', async () => {
    const { model, wrapper } = mountRange()

    await nextTick()
    await day(wrapper, '10')!.trigger('click')
    await nextTick()
    await day(wrapper, '12')!.trigger('click')
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-10', end: '2026-08-12' })
  })

  it('should render the start field', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, { month: '2026-08' }, {
          default: () => h(DateRangePicker.Start),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('input').attributes('id')).toContain('-start')
  })

  it('should render a renderless start field', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, { month: '2026-08' }, {
          default: () => h(DateRangePicker.Start, { renderless: true }, {
            default: (slot: DatePickerFieldSlotProps) => h('input', { ...slot.attrs, id: 'custom-start' }),
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('#custom-start').attributes('aria-label')).toBeDefined()
  })
})
