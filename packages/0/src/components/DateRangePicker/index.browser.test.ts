import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
  return grid.weeks.flat().map(cell => h(DateRangePicker.Day, { iso: cell.iso, key: cell.iso }))
}

function mountRange (props: Record<string, unknown> = {}) {
  const model = shallowRef<CalendarValue>(undefined)

  const Host = defineComponent({
    setup () {
      return () => h(DateRangePicker.Root, {
        'month': '2026-08',
        ...props,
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

  it('should move the focused day with the arrow keys', async () => {
    const { wrapper } = mountRange()

    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    expect(grid.attributes('aria-activedescendant')).toContain('2026-08-01')

    await grid.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-02')
  })

  it('should complete a range from the keyboard', async () => {
    const { model, wrapper } = mountRange()

    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    await grid.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-02' })

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-02', end: '2026-08-03' })
  })

  it('should mark weekend days from the locale', async () => {
    const { wrapper } = mountRange({ locale: 'ar-EG' })

    await nextTick()

    expect(wrapper.get('[id$="-day-2026-08-02"]').attributes('data-weekend')).toBeUndefined()
    expect(wrapper.get('[id$="-day-2026-08-07"]').attributes('data-weekend')).toBe('true')
  })

  it('should not select an endpoint outside min and max', async () => {
    const { model, wrapper } = mountRange({ min: '2026-08-10', max: '2026-08-20', days: ['2026-08-12'] })

    await nextTick()

    const early = wrapper.get('[id$="-day-2026-08-09"]')
    const closed = wrapper.get('[id$="-day-2026-08-12"]')
    const late = wrapper.get('[id$="-day-2026-08-21"]')

    expect(early.attributes('data-disabled')).toBe('true')
    expect(closed.attributes('data-disabled')).toBe('true')
    expect(late.attributes('data-disabled')).toBe('true')

    await early.trigger('click')
    await closed.trigger('click')
    await late.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()

    await day(wrapper, '10')!.trigger('click')
    await nextTick()
    await day(wrapper, '14')!.trigger('click')
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-10', end: '2026-08-14' })
    expect(wrapper.get('[id$="-day-2026-08-12"]').attributes('data-selected')).toBe('true')
    expect(wrapper.get('[id$="-day-2026-08-12"]').attributes('data-disabled')).toBe('true')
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

  it('should render the end field from its slot', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, { month: '2026-08' }, {
          default: () => h(DateRangePicker.End, { renderless: true }, {
            default: (slot: DatePickerFieldSlotProps) => h('input', { ...slot.attrs, id: 'custom-end' }),
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('#custom-end').attributes('aria-label')).toBeDefined()
    expect(wrapper.get('#custom-end').attributes('id')).toBe('custom-end')
  })

  it('should submit the range and expose the group', async () => {
    const { model, wrapper } = mountRange({
      name: 'span',
      form: 'schedule',
      mandatory: true,
    })

    await nextTick()

    const hidden = wrapper.get('input[type="hidden"]')
    const group = wrapper.get('[role="group"]')
    const root = wrapper.getComponent(DateRangePicker.Root)

    expect(hidden.attributes('name')).toBe('span')
    expect(hidden.attributes('form')).toBe('schedule')
    expect((root.vm as { element: HTMLElement | null }).element).toBe(group.element)

    const bare = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, { month: '2026-08', renderless: true })
      },
    })
    const renderless = mount(bare, { attachTo: document.body })

    wrappers.push(renderless)
    await nextTick()

    expect((renderless.getComponent(DateRangePicker.Root).vm as { element: HTMLElement | null }).element).toBeNull()

    await day(wrapper, '10')!.trigger('click')
    await nextTick()
    await day(wrapper, '12')!.trigger('click')
    await nextTick()

    expect(model.value).toEqual({ start: '2026-08-10', end: '2026-08-12' })
    expect((wrapper.get('input[type="hidden"]').element as HTMLInputElement).value).toBe('2026-08-10/2026-08-12')
  })

  it('should mark a disabled button root', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, {
          as: 'button',
          disabled: true,
          month: '2026-08',
          ariaLabelledby: 'caption',
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const root = wrapper.get('button')

    expect(root.attributes('disabled')).toBe('')
    expect(root.attributes('aria-disabled')).toBeUndefined()
    expect(root.attributes('aria-labelledby')).toBe('caption')
    expect(root.attributes('aria-label')).toBeUndefined()
  })

  it('should describe the group from the mounted description', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DateRangePicker.Root, { month: '2026-08', ariaDescribedby: 'help' }, {
          default: () => h(DateRangePicker.Description, () => 'Choose a span'),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const group = wrapper.get('[role="group"]')

    expect(group.attributes('aria-describedby')).toContain('help')
    expect(group.attributes('aria-describedby')).toContain(wrapper.get('[id$="-description"]').attributes('id'))
    expect(wrapper.text()).toContain('Choose a span')
  })
})
