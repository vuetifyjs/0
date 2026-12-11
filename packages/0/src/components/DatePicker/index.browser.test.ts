import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Context
import { useDatePickerRoot } from './DatePickerRoot.vue'

import { DatePicker } from './index'

// Utilities
import { isUndefined } from '#v0/utilities'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

// Types
import type { CalendarValue } from '#v0/composables/createCalendar'
import type { DatePickerGridSlotProps, DatePickerRootSlotProps } from './index'
import type { VueWrapper } from '@vue/test-utils'

const wrappers: VueWrapper[] = []

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 2, 12, 0, 0))
})

afterEach(() => {
  vi.useRealTimers()

  while (wrappers.length > 0) {
    wrappers.pop()!.unmount()
  }
})

function cells (grid: DatePickerGridSlotProps) {
  return grid.weeks.flat().map(cell => h(DatePicker.Day, { iso: cell.iso, key: cell.iso }))
}

function mountPicker (props: Record<string, unknown> = {}) {
  const model = shallowRef<CalendarValue>(props.modelValue as CalendarValue)

  const Host = defineComponent({
    setup () {
      return () => h(DatePicker.Root, {
        'month': '2026-08',
        ...props,
        'modelValue': model.value,
        'onUpdate:modelValue': (value: CalendarValue) => {
          model.value = value
        },
      }, {
        default: () => h(DatePicker.Grid, null, { default: cells }),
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

describe('datePicker', () => {
  it('should restore a rejected start draft on reset', async () => {
    const model = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })

    function noop () {}

    let reset = noop

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        function onReset () {
          root.input.reset()
        }

        reset = onReset

        return () => null
      },
    })

    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'mode': 'range',
          'month': '2026-08',
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => [
            h(DatePicker.Field, { side: 'start' }, {
              default: (slot: { attrs: Record<string, unknown> }) => h('input', slot.attrs),
            }),
            h(Probe),
          ],
        })
      },
    })

    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const input = wrapper.get('input')

    await input.setValue('nope')
    await input.trigger('blur')
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('nope')

    reset()
    await nextTick()

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('2026-08-02')
  })

  it('should drop an uncommitted start edit on reset', async () => {
    const model = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })

    function noop () {}

    let reset = noop

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        function onReset () {
          root.input.reset()
        }

        reset = onReset

        return () => null
      },
    })

    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'mode': 'range',
          'month': '2026-08',
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => [
            h(DatePicker.Field, { side: 'start' }, {
              default: (slot: { attrs: Record<string, unknown> }) => h('input', slot.attrs),
            }),
            h(Probe),
          ],
        })
      },
    })

    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const input = wrapper.get('input')

    await input.setValue('2026-08-09')
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('2026-08-09')

    reset()
    await nextTick()

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('2026-08-02')
    expect(model.value).toEqual({ start: '2026-08-02', end: '2026-08-10' })
  })

  it('should show a swapped end when focus moves there in the same turn', async () => {
    const model = shallowRef<CalendarValue>({ start: '2026-08-10', end: '2026-08-20' })

    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'mode': 'range',
          'month': '2026-08',
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => [
            h(DatePicker.Field, { side: 'start' }, {
              default: (slot: { attrs: Record<string, unknown> }) => h('input', slot.attrs),
            }),
            h(DatePicker.Field, { side: 'end' }, {
              default: (slot: { attrs: Record<string, unknown> }) => h('input', slot.attrs),
            }),
          ],
        })
      },
    })

    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const start = wrapper.get('[id$="-start"]')
    const end = wrapper.get('[id$="-end"]')

    await start.setValue('2026-08-25')
    await start.trigger('blur')
    await end.trigger('focus')
    await nextTick()

    expect((start.element as HTMLInputElement).value).toBe('2026-08-20')
    expect((end.element as HTMLInputElement).value).toBe('2026-08-25')
    expect(model.value).toEqual({ start: '2026-08-20', end: '2026-08-25' })

    await end.trigger('blur')
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-20', end: '2026-08-25' })
  })

  it('should select a day from the grid', async () => {
    const { model, wrapper } = mountPicker()

    await nextTick()
    await day(wrapper, '12')!.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-08-12')
  })

  it('should move the focused day with the arrow keys', async () => {
    const { wrapper } = mountPicker()

    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    expect(grid.attributes('aria-activedescendant')).toContain('2026-08-01')

    await grid.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-02')
  })

  it('should keep the month when Home lands on a spill day', async () => {
    const { wrapper } = mountPicker()

    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    expect(grid.attributes('aria-label')).toContain('August')

    await grid.trigger('keydown', { key: 'Home' })
    await nextTick()

    const next = wrapper.get('[role="grid"]')

    expect(next.attributes('aria-activedescendant')).toContain('2026-07-26')
    expect(next.attributes('aria-label')).toContain('August')
  })

  it('should keep the month when an arrow stays on a visible spill day', async () => {
    const { wrapper } = mountPicker()

    await nextTick()

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Home' })
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    expect(grid.attributes('aria-activedescendant')).toContain('2026-07-27')
    expect(grid.attributes('aria-label')).toContain('August')
  })

  it('should not select a spill day', async () => {
    const { model, wrapper } = mountPicker()

    await nextTick()

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Home' })
    await nextTick()

    const cell = wrapper.get('[id$="-day-2026-07-26"]')

    expect(cell.attributes('aria-disabled')).toBe('true')
    expect(cell.attributes('data-disabled')).toBeUndefined()
    expect(cell.attributes('data-outside')).toBe('true')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Enter' })
    await cell.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should not reuse the group id on the field', async () => {
    const model = shallowRef<CalendarValue>()
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'month': '2026-08',
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => h(DatePicker.Field),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const group = wrapper.get('[role="group"]')
    const field = wrapper.get('input')

    expect(field.attributes('id')).toBe(`${group.attributes('id')}-field`)
  })

  it('should mark weekend days from the locale', async () => {
    const english = mountPicker({ locale: 'en-US' })

    await nextTick()

    expect(english.wrapper.get('[id$="-day-2026-08-01"]').attributes('data-weekend')).toBe('true')
    expect(english.wrapper.get('[id$="-day-2026-08-02"]').attributes('data-weekend')).toBe('true')
    expect(english.wrapper.get('[id$="-day-2026-08-03"]').attributes('data-weekend')).toBeUndefined()

    const egypt = mountPicker({ locale: 'ar-EG' })

    await nextTick()

    expect(egypt.wrapper.get('[id$="-day-2026-08-02"]').attributes('data-weekend')).toBeUndefined()
    expect(egypt.wrapper.get('[id$="-day-2026-08-07"]').attributes('data-weekend')).toBe('true')
    expect(egypt.wrapper.get('[id$="-day-2026-08-01"]').attributes('data-weekend')).toBe('true')
  })

  it('should not select a day outside min and max', async () => {
    const { model, wrapper } = mountPicker({ min: '2026-08-10', max: '2026-08-20' })

    await nextTick()

    const early = wrapper.get('[id$="-day-2026-08-09"]')

    expect(early.attributes('data-disabled')).toBe('true')
    expect(early.attributes('aria-disabled')).toBe('true')

    await early.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()

    await day(wrapper, '10')!.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-08-10')

    const late = wrapper.get('[id$="-day-2026-08-21"]')

    expect(late.attributes('data-disabled')).toBe('true')

    await late.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-08-10')
  })

  it('should not select a day the grid disables', async () => {
    const { model, wrapper } = mountPicker({ days: ['2026-08-12'] })

    await nextTick()

    const closed = day(wrapper, '12')!

    expect(closed.attributes('data-disabled')).toBe('true')
    expect(closed.attributes('aria-disabled')).toBe('true')

    await closed.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()

    await day(wrapper, '13')!.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-08-13')
  })

  it('should not select a day while disabled', async () => {
    const { model, wrapper } = mountPicker({ disabled: true })

    await nextTick()
    await day(wrapper, '12')!.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toBeUndefined()
  })

  it('should render Today when presets are omitted', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: (slot: DatePickerRootSlotProps) => slot.presets.map(preset => {
            return h(DatePicker.Preset, { id: preset.id, key: preset.id })
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.text()).toContain('Today')
  })

  it('should mark the start, the days between, and the end', async () => {
    const { wrapper } = mountPicker({
      mode: 'range',
      modelValue: { start: '2026-08-10', end: '2026-08-12' },
    })

    await nextTick()

    expect(day(wrapper, '10')!.attributes('data-mark')).toBe('start')
    expect(day(wrapper, '11')!.attributes('data-mark')).toBe('between')
    expect(day(wrapper, '12')!.attributes('data-mark')).toBe('end')
    expect(day(wrapper, '9')!.attributes('data-mark')).toBeUndefined()
  })

  it('should open from a non-button activator', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => h(DatePicker.Activator, { as: 'div' }, () => 'Open'),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const trigger = wrapper.get('[role="button"]')

    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')
  })
})
