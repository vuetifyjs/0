import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Context
import { useDatePickerRoot } from './DatePickerRoot.vue'

// Composables
import { createLocalePlugin } from '#v0/composables/useLocale'
import { createRtlPlugin } from '#v0/composables/useRtl'

import en from '#v0/locale/messages/en'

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

  it('should select an in-month day on the second month', async () => {
    const model = shallowRef<CalendarValue>()

    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'month': '2026-08',
          'months': 2,
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => h(DatePicker.Grid, null, {
            default: (grid: DatePickerGridSlotProps) => grid.pages.flatMap(page => {
              return page.weeks.flat().map(cell => h(DatePicker.Day, {
                iso: cell.iso,
                page: page.anchor,
                key: `${page.anchor}-${cell.iso}`,
              }))
            }),
          }),
        })
      },
    })

    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const ids = wrapper.findAll('[id$="-day-2026-09-01"]')

    expect(ids).toHaveLength(1)
    expect(ids[0]!.attributes('data-outside')).toBeUndefined()

    const spill = wrapper.findAll('[role="gridcell"]').find(node => {
      return node.text() === '1' && node.attributes('data-outside') === 'true' && isUndefined(node.attributes('id'))
    })

    expect(spill).toBeDefined()
    expect(spill!.attributes('aria-disabled')).toBe('false')

    await spill!.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-09-01')

    await wrapper.get('[id$="-day-2026-09-15"]').trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-09-15')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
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

  it('should name the grid from the title and describe the field', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          month: '2026-08',
          ariaDescribedby: 'help',
          name: 'when',
          form: 'schedule',
          error: true,
          errorMessages: 'Choose a day',
        }, {
          default: () => [
            h(DatePicker.Title),
            h(DatePicker.Description, () => 'Trip date'),
            h(DatePicker.Error),
            h(DatePicker.Field),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const title = wrapper.get('[id$="-title"]')
    const grid = wrapper.get('[role="grid"]')
    const group = wrapper.get('[role="group"]')
    const described = wrapper.get('[id$="-description"]')
    const field = wrapper.get('[id$="-field"]')
    const hidden = wrapper.get('input[type="hidden"]')
    const root = wrapper.getComponent(DatePicker.Root)

    expect(title.text()).toContain('August')
    expect(grid.attributes('aria-labelledby')).toBe(title.attributes('id'))
    expect(grid.attributes('aria-label')).toBeUndefined()
    expect(described.text()).toBe('Trip date')
    expect(group.attributes('aria-describedby')).toContain('help')
    expect(group.attributes('aria-describedby')).toContain(described.attributes('id'))
    expect(field.attributes('aria-describedby')).toBe(described.attributes('id'))
    expect(wrapper.get('[id$="-error"]').attributes('data-state')).toBe('visible')

    const quiet = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => h(DatePicker.Error),
        })
      },
    })
    const empty = mount(quiet, { attachTo: document.body })

    wrappers.push(empty)
    await nextTick()

    expect(empty.get('[aria-live="polite"]').attributes('data-state')).toBe('hidden')
    expect(field.attributes('aria-errormessage')).toBe(wrapper.get('[id$="-error"]').attributes('id'))
    expect(hidden.attributes('name')).toBe('when')
    expect(hidden.attributes('form')).toBe('schedule')
    expect((hidden.element as HTMLInputElement).value).toBe('')
    expect((root.vm as { element: HTMLElement | null }).element).toBe(group.element)

    const bare = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', renderless: true })
      },
    })
    const renderless = mount(bare, { attachTo: document.body })

    wrappers.push(renderless)
    await nextTick()

    expect((renderless.getComponent(DatePicker.Root).vm as { element: HTMLElement | null }).element).toBeNull()
  })

  it('should clear the title and description when they unmount', async () => {
    const shown = shallowRef(true)
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => [
            shown.value ? h(DatePicker.Title) : null,
            shown.value ? h(DatePicker.Description, () => 'Trip date') : null,
            h(DatePicker.Field),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-labelledby')).toBeDefined()
    expect(wrapper.get('[id$="-field"]').attributes('aria-describedby')).toBeDefined()

    shown.value = false
    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    expect(grid.attributes('aria-labelledby')).toBeUndefined()
    expect(grid.attributes('aria-label')).toContain('August')
    expect(wrapper.get('[id$="-field"]').attributes('aria-describedby')).toBeUndefined()
  })

  it('should submit the selected day and disable the hidden input', async () => {
    const { model, wrapper } = mountPicker({ name: 'when', disabled: true })

    await nextTick()

    const hidden = wrapper.get('input[type="hidden"]')

    expect(hidden.attributes('disabled')).toBe('')
    expect((hidden.element as HTMLInputElement).value).toBe('')

    const enabled = mountPicker({ name: 'when' })

    await nextTick()
    await day(enabled.wrapper, '12')!.trigger('click')
    await nextTick()

    expect(enabled.model.value).toBe('2026-08-12')
    expect((enabled.wrapper.get('input[type="hidden"]').element as HTMLInputElement).value).toBe('2026-08-12')
    expect(model.value).toBeUndefined()
  })

  it('should page the month from next and previous', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => [
            h(DatePicker.Prev),
            h(DatePicker.Next),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')

    await wrapper.get('[aria-label="Next month"]').trigger('click')
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('September')

    await wrapper.get('[aria-label="Previous month"]').trigger('click')
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should not page past the first or last month', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', min: '2026-08-01', max: '2026-08-31' }, {
          default: () => [
            h(DatePicker.Prev),
            h(DatePicker.Next),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const prev = wrapper.get('[aria-label="Previous month"]')
    const next = wrapper.get('[aria-label="Next month"]')

    expect(prev.attributes('disabled')).toBe('')
    expect(next.attributes('disabled')).toBe('')

    const soft = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', min: '2026-08-01', max: '2026-08-31' }, {
          default: () => [
            h(DatePicker.Prev, { as: 'div' }, () => 'Previous'),
            h(DatePicker.Next, { as: 'div' }, () => 'Next'),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const loose = mount(soft, { attachTo: document.body })

    wrappers.push(loose)
    await nextTick()

    const previous = loose.get('[aria-label="Previous month"]')

    await previous.trigger('click')
    await previous.trigger('keydown', { key: 'Enter' })
    await previous.trigger('keydown', { key: 'a' })
    await loose.get('[aria-label="Next month"]').trigger('keydown', { key: ' ' })
    await nextTick()

    expect(loose.get('[role="grid"]').attributes('aria-label')).toContain('August')

    await prev.trigger('click')
    await next.trigger('click')
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should not page while disabled and should still page while readonly', async () => {
    const disabled = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true }, {
          default: () => [
            h(DatePicker.Next, { as: 'div' }, () => 'Next'),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const blocked = mount(disabled, { attachTo: document.body })

    wrappers.push(blocked)
    await nextTick()

    const next = blocked.get('[aria-label="Next month"]')

    expect(next.attributes('aria-disabled')).toBe('true')
    expect(next.attributes('data-disabled')).toBe('true')

    await next.trigger('click')
    await next.trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(blocked.get('[role="grid"]').attributes('aria-label')).toContain('August')

    const quiet = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', readonly: true }, {
          default: () => [
            h(DatePicker.Next),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(quiet, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()
    await wrapper.get('[aria-label="Next month"]').trigger('click')
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('September')
  })

  it('should page from the keyboard on a non-button control', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => [
            h(DatePicker.Next, { as: 'div' }, () => 'Next'),
            h(DatePicker.Prev, { as: 'div' }, () => 'Previous'),
            h(DatePicker.Grid, null, { default: cells }),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const next = wrapper.get('[aria-label="Next month"]')

    expect(next.attributes('role')).toBe('button')
    expect(next.attributes('type')).toBeUndefined()

    await next.trigger('keydown', { key: 'a' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')

    await wrapper.get('[aria-label="Previous month"]').trigger('keydown', { key: 'a' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')

    await next.trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('September')

    await wrapper.get('[aria-label="Previous month"]').trigger('keydown', { key: ' ' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should walk the focused day with the grid keys', async () => {
    const { wrapper } = mountPicker()

    await nextTick()

    const grid = wrapper.get('[role="grid"]')

    await grid.trigger('keydown', { key: 'ArrowLeft' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-07-31')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-01')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-08')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Home' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-02')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'End' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-08')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowUp' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-01')
  })

  it('should page by month and year from the grid', async () => {
    const { wrapper } = mountPicker()

    await nextTick()

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'PageDown' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('September')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'PageUp' })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'PageDown', shiftKey: true })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('2027')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'PageUp', shiftKey: true })
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('2026')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should close on escape and select with space', async () => {
    const open = shallowRef(true)
    const model = shallowRef<CalendarValue>()
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'month': '2026-08',
          'open': open.value,
          'onUpdate:open': (...args: unknown[]) => {
            open.value = args[0] === true
          },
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
    await nextTick()

    expect(wrapper.get('[role="group"]').attributes('data-open')).toBe('true')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Escape' })
    await nextTick()

    expect(open.value).toBe(false)

    open.value = true
    await nextTick()

    await wrapper.get('[role="grid"]').trigger('keydown', { key: ' ' })
    await nextTick()

    expect(model.value).toBe('2026-08-01')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Escape' })
    await nextTick()

    expect(open.value).toBe(false)
    expect(wrapper.get('[role="group"]').attributes('data-open')).toBeUndefined()
  })

  it('should not move a disabled grid', async () => {
    const { wrapper } = mountPicker({ disabled: true })

    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toBeUndefined()
  })

  it('should move to the previous day on ArrowRight when the direction is right to left', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => h(DatePicker.Grid, null, { default: cells }),
        })
      },
    })
    const wrapper = mount(Host, {
      attachTo: document.body,
      global: { plugins: [createRtlPlugin({ default: true })] },
    })

    wrappers.push(wrapper)
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-07-31')
  })

  it('should step off the grid when the arrow has no neighbor', async () => {
    const { wrapper } = mountPicker()

    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Home' })
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowLeft' })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-07-25')

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        root.focus('2026-09-15')

        return () => null
      },
    })
    const outside = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => [
            h(DatePicker.Grid, null, { default: cells }),
            h(Probe),
          ],
        })
      },
    })
    const moved = mount(outside, { attachTo: document.body })

    wrappers.push(moved)
    await nextTick()

    expect(moved.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-09-15')

    await moved.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(moved.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-09-16')

    const last = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        root.focus('2026-09-05')

        return () => null
      },
    })
    const edge = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08' }, {
          default: () => [
            h(DatePicker.Grid, null, { default: cells }),
            h(last),
          ],
        })
      },
    })
    const down = mount(edge, { attachTo: document.body })

    wrappers.push(down)
    await nextTick()
    await down.get('[role="grid"]').trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(down.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-09-12')

    const tail = mount(edge, { attachTo: document.body })

    wrappers.push(tail)
    await nextTick()

    await tail.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(tail.get('[role="grid"]').attributes('aria-label')).toContain('September')

    const up = mountPicker()

    await nextTick()
    await up.wrapper.get('[role="grid"]').trigger('keydown', { key: 'Home' })
    await nextTick()
    await up.wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowUp' })
    await nextTick()
    expect(up.wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-07-19')

    await up.wrapper.get('[role="grid"]').trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(up.wrapper.get('[role="grid"]').attributes('aria-label')).toContain('July')
  })

  it('should emit boundary instead of paging when navigation is off', async () => {
    let boundary: { direction: string, target: string } | undefined

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        root.focus('2026-08-31')

        return () => null
      },
    })
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          month: '2026-08',
          showAdjacentMonths: false,
          noAutoNavigation: true,
        }, {
          default: () => [
            h(DatePicker.Grid, {
              onBoundary: (value: { direction: string, target: string }) => {
                boundary = value
              },
            }, { default: cells }),
            h(Probe),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const spill = wrapper.get('[id$="-day-2026-09-01"]')

    expect(spill.attributes('aria-hidden')).toBe('true')
    expect(spill.text()).toBe('')

    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(boundary).toEqual({ direction: 'right', target: '2026-09-01' })
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-08-31')
  })

  it('should focus the next visible month without paging', async () => {
    let boundary: { direction: string, target: string } | undefined

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        root.focus('2026-08-31')

        return () => null
      },
    })
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          month: '2026-08',
          months: 2,
          showAdjacentMonths: false,
          noAutoNavigation: true,
        }, {
          default: () => [
            h(DatePicker.Grid, {
              onBoundary: (value: { direction: string, target: string }) => {
                boundary = value
              },
            }, { default: cells }),
            h(Probe),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' })
    await nextTick()

    expect(boundary).toBeUndefined()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-09-01')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should focus a later visible month when the row ends', async () => {
    let boundary: { direction: string, target: string } | undefined

    const Probe = defineComponent({
      setup () {
        const root = useDatePickerRoot('v0:date-picker')

        root.focus('2026-08-30')

        return () => null
      },
    })
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          month: '2026-08',
          months: 2,
          showAdjacentMonths: false,
          noAutoNavigation: true,
        }, {
          default: () => [
            h(DatePicker.Grid, {
              onBoundary: (value: { direction: string, target: string }) => {
                boundary = value
              },
            }, { default: cells }),
            h(Probe),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()
    await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowDown' })
    await nextTick()

    expect(boundary).toBeUndefined()
    expect(wrapper.get('[role="grid"]').attributes('aria-activedescendant')).toContain('2026-09-06')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toContain('August')
  })

  it('should not select a day that is not in the month', async () => {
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
          default: () => h(DatePicker.Grid, null, {
            default: (grid: DatePickerGridSlotProps) => [
              ...cells(grid),
              h(DatePicker.Day, { iso: '2026-09-15' }),
            ],
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const missing = wrapper.get('[id$="-day-2026-09-15"]')

    expect(missing.text()).toBe('15')
    expect(missing.attributes('aria-disabled')).toBe('true')

    await missing.trigger('click')
    await nextTick()

    expect(model.value).toBeUndefined()
  })

  it('should apply a preset and ignore one that is blocked', async () => {
    const model = shallowRef<CalendarValue>()
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'month': '2026-08',
          'presets': [
            { id: 'today', label: 'Not the catalog', value: '2026-12-02' },
            { id: 'trip', label: 'Trip week', value: '2026-08-18' },
          ],
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => [
            h(DatePicker.Preset, { id: 'today' }),
            h(DatePicker.Preset, { id: 'trip' }),
            h(DatePicker.Preset, { id: 'mystery' }),
          ],
        })
      },
    })
    const wrapper = mount(Host, {
      attachTo: document.body,
      global: { plugins: [createLocalePlugin({ default: 'en', messages: { en } })] },
    })

    wrappers.push(wrapper)
    await nextTick()

    const buttons = wrapper.findAll('button')

    expect(buttons[0]!.text()).toBe('Today')
    expect(buttons[1]!.text()).toBe('Trip week')
    expect(buttons[2]!.text()).toBe('mystery')

    await buttons[1]!.trigger('click')
    await nextTick()

    expect(model.value).toBe('2026-08-18')

    const blocked = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true }, {
          default: () => h(DatePicker.Preset, { id: 'today', as: 'div' }, () => 'Today'),
        })
      },
    })
    const quiet = mount(blocked, { attachTo: document.body })

    wrappers.push(quiet)
    await nextTick()

    const control = quiet.get('[role="button"]')

    expect(control.attributes('aria-disabled')).toBe('true')

    await control.trigger('click')
    await control.trigger('keydown', { key: 'Enter' })
    await control.trigger('keydown', { key: 'a' })
    await nextTick()

    expect(quiet.text()).toContain('Today')

    const buttoned = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true }, {
          default: () => h(DatePicker.Preset, { id: 'today' }),
        })
      },
    })
    const shut = mount(buttoned, { attachTo: document.body })

    wrappers.push(shut)
    await nextTick()

    expect(shut.get('button').attributes('disabled')).toBe('')
  })

  it('should apply a preset from the keyboard', async () => {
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
          default: () => h(DatePicker.Preset, { id: 'today', as: 'div' }, () => 'Today'),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const control = wrapper.get('[role="button"]')

    await control.trigger('keydown', { key: 'a' })
    await nextTick()
    expect(model.value).toBeUndefined()

    await control.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(model.value).toBe('2026-12-02')

    model.value = undefined
    await nextTick()
    await control.trigger('keydown', { key: ' ' })
    await nextTick()

    expect(model.value).toBe('2026-12-02')
  })

  it('should toggle from the keyboard on a non-button activator', async () => {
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

    await trigger.trigger('keydown', { key: 'a' })
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')

    await trigger.trigger('keydown', { key: ' ' })
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('should not open a disabled activator', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true }, {
          default: () => [
            h(DatePicker.Activator, () => 'Open'),
            h(DatePicker.Activator, { as: 'div' }, () => 'Open too'),
          ],
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const button = wrapper.get('button')
    const div = wrapper.get('[role="button"]')

    expect(button.attributes('disabled')).toBe('')
    expect(button.attributes('tabindex')).toBe('-1')
    expect(div.attributes('aria-disabled')).toBe('true')
    expect(div.attributes('tabindex')).toBe('-1')

    await div.trigger('click')
    await div.trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(div.attributes('aria-expanded')).toBe('false')
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('should mark a disabled button root', async () => {
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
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

  it('should commit a typed day and ignore a readonly field', async () => {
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

    const input = wrapper.get('input')

    await input.setValue('2026-08-18')
    await input.trigger('blur')
    await nextTick()

    expect(model.value).toBe('2026-08-18')

    const quiet = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', readonly: true }, {
          default: () => h(DatePicker.Field),
        })
      },
    })
    const lockedHost = mount(quiet, { attachTo: document.body })

    wrappers.push(lockedHost)
    await nextTick()

    const locked = lockedHost.get('input')

    await locked.setValue('2026-08-19')
    await locked.trigger('blur')
    await nextTick()

    expect((locked.element as HTMLInputElement).value).not.toBe('2026-08-19')
  })

  it('should keep a focused edit when the other side changes', async () => {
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
          default: () => h(DatePicker.Field, { side: 'start' }, {
            default: (slot: { attrs: Record<string, unknown> }) => h('input', slot.attrs),
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    const input = wrapper.get('input')

    await input.trigger('focus')
    await input.setValue('2026-08-15')
    await nextTick()

    model.value = { start: '2026-08-01', end: '2026-08-20' }
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('2026-08-15')
  })

  it('should ignore a field event that has no element and a blur while disabled', async () => {
    let onInput: ((event: Event) => void) | undefined
    const model = shallowRef<CalendarValue>('2026-08-04')
    const Host = defineComponent({
      setup () {
        return () => h(DatePicker.Root, {
          'month': '2026-08',
          'modelValue': model.value,
          'onUpdate:modelValue': (value: CalendarValue) => {
            model.value = value
          },
        }, {
          default: () => h(DatePicker.Field, { renderless: true }, {
            default: (slot: { attrs: { onInput: (event: Event) => void, value: string } }) => {
              onInput = slot.attrs.onInput

              return h('input', slot.attrs)
            },
          }),
        })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    wrappers.push(wrapper)
    await nextTick()

    onInput?.(new Event('input'))
    await nextTick()

    expect(model.value).toBe('2026-08-04')

    let onBlur: (() => void) | undefined
    const Blocked = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true, modelValue: '2026-08-04' }, {
          default: () => h(DatePicker.Field, { renderless: true }, {
            default: (slot: { attrs: { onBlur: () => void, value: string } }) => {
              onBlur = slot.attrs.onBlur

              return h('input', slot.attrs)
            },
          }),
        })
      },
    })
    const disabledField = mount(Blocked, { attachTo: document.body })

    wrappers.push(disabledField)
    await nextTick()

    onBlur?.()
    await nextTick()

    expect((disabledField.get('input').element as HTMLInputElement).value).toBe('2026-08-04')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('2026-08-04')

    const blocked = defineComponent({
      setup () {
        return () => h(DatePicker.Root, { month: '2026-08', disabled: true, modelValue: '2026-08-04' }, {
          default: () => h(DatePicker.Field),
        })
      },
    })
    const quiet = mount(blocked, { attachTo: document.body })

    wrappers.push(quiet)
    await nextTick()

    const input = quiet.get('input')

    await input.trigger('focus')
    await input.trigger('blur')
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('2026-08-04')
  })
})
