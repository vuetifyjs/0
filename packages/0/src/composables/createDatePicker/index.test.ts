import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Composables
import { provideContext } from '#v0/composables/createContext'

// Adapters
import { V0PlainDateAdapter } from '#v0/composables/useDate/adapters/plain'

import { createDatePicker } from './index'

/**
 * Tomorrow's midnight resolves 30 minutes behind the clock. Matches the
 * calendar timer: a fall-back repeats the hour, and `startOfDay` keeps the
 * earlier offset.
 */
class RepeatHourAdapter extends V0PlainDateAdapter {
  override startOfDay (date: Date): Date {
    if (
      date.getFullYear() === 2000
      && date.getMonth() === 9
      && date.getDate() === 5
      && date.getHours() === 0
      && date.getMinutes() === 0
      && date.getSeconds() === 0
      && date.getMilliseconds() === 0
    ) {
      return new Date(2000, 9, 4, 23, 0, 0, 0)
    }

    return super.startOfDay(date)
  }
}

/**
 * The stamped next midnight is a day away, but `toISO` falls back to the
 * previous day after 30 seconds. Matches the calendar timer.
 */
/** `toISO` is never a calendar day, so the midnight scan cannot see a next day. */
class StuckIsoAdapter extends V0PlainDateAdapter {
  override toISO (_date: Date): string {
    return 'not-a-day'
  }
}

/** No current instant. */
class NullDateAdapter extends V0PlainDateAdapter {
  override date (_value?: unknown): Date | null {
    return null
  }
}

/** 15 September is not a day the grid can open. */
class RejectSeptemberAdapter extends V0PlainDateAdapter {
  override isValid (date: unknown): date is Date {
    if (date === '2026-09-15') return false

    return super.isValid(date)
  }
}

class FoldBackAdapter extends V0PlainDateAdapter {
  override startOfDay (date: Date): Date {
    if (
      date.getFullYear() === 2000
      && date.getMonth() === 9
      && date.getDate() === 5
      && date.getHours() === 0
      && date.getMinutes() === 0
      && date.getSeconds() === 0
      && date.getMilliseconds() === 0
    ) {
      return new Date(2000, 9, 6, 0, 0, 0, 0)
    }

    return super.startOfDay(date)
  }

  override toISO (date: Date): string {
    const mark = new Date(2000, 9, 4, 23, 30, 0, 0).getTime()
    const t = date.getTime()

    if (t >= mark + 30_000 && t < mark + 90_000) return '2000-10-03'

    return super.toISO(date)
  }
}

// Utilities
import { isString } from '#v0/utilities'
import { mount } from '@vue/test-utils'
import { computed, defineComponent, effectScope, nextTick, reactive, readonly, shallowRef, toRef, watchEffect } from 'vue'

// Types
import type { CalendarValue } from '#v0/composables/createCalendar'
import type { DatePickerContext, DatePickerOptions } from './index'

describe('createDatePicker', () => {
  let stop: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 7, 4, 12, 0, 0))
  })

  afterEach(() => {
    stop?.()
    stop = undefined
    vi.useRealTimers()
  })

  function setup (options: DatePickerOptions = {}) {
    stop?.()

    let picker!: DatePickerContext
    const scope = effectScope()

    scope.run(() => {
      picker = createDatePicker(options)
    })

    stop = () => scope.stop()

    return picker
  }

  it('should commit a typed day', async () => {
    const picker = setup({ month: '2026-08' })

    picker.edit('2026-08-12')

    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(picker.value.value).toBe('2026-08-12')
    expect(picker.text.value).toBe('2026-08-12')
  })

  it('should refuse a day the grid would refuse', () => {
    const picker = setup({ month: '2026-08', days: ['2026-08-12'] })

    picker.edit('2026-02-31')
    expect(picker.commit()).toBe(false)
    expect(picker.value.value).toBeUndefined()
    expect(picker.input.errors.value).toContain('Invalid date')

    picker.edit('2026-08-12')
    expect(picker.commit()).toBe(false)
    expect(picker.value.value).toBeUndefined()
  })

  it('should clear on an empty commit', async () => {
    const value = shallowRef<CalendarValue>('2026-08-12')
    const picker = setup({ value, month: '2026-08' })

    expect(picker.value.value).toBe('2026-08-12')
    picker.edit('')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(value.value).toBeUndefined()
    expect(picker.text.value).toBe('')
  })

  it('should keep a mandatory day on an empty commit', async () => {
    const value = shallowRef<CalendarValue>('2026-08-12')
    const picker = setup({ value, month: '2026-08', mandatory: true })

    picker.edit('')
    expect(picker.commit()).toBe(false)
    await nextTick()
    expect(value.value).toBe('2026-08-12')
  })

  it('should commit a range string and swap reversed ends', async () => {
    const picker = setup({ mode: 'range', month: '2026-08' })

    picker.edit('2026-08-10/2026-08-02')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-02', end: '2026-08-10' })
    expect(picker.text.value).toBe('2026-08-02/2026-08-10')
  })

  it('should apply a preset that spans months', async () => {
    const picker = setup({ mode: 'range', month: '2026-08' })

    expect(picker.apply('last-7')).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-07-29', end: '2026-08-04' })
    expect(picker.anchor.value).toBe('2026-07')
  })

  it('should accept a day in year 99', async () => {
    const today = new Date(0)

    today.setUTCFullYear(99, 5, 15)
    today.setUTCHours(12, 0, 0, 0)
    vi.setSystemTime(today)

    const picker = setup({ month: '0099-06' })

    picker.edit('0099-06-15')
    expect(picker.commit()).toBe(true)
    expect(picker.value.value).toBe('0099-06-15')

    const range = setup({ mode: 'range', month: '0099-06' })

    expect(range.apply('last-7')).toBe(true)
    await nextTick()
    expect(range.value.value).toEqual({ start: '0099-06-09', end: '0099-06-15' })
    expect(range.apply('month')).toBe(true)
    await nextTick()
    expect(range.value.value).toEqual({ start: '0099-06-01', end: '0099-06-30' })
  })

  it('should select against the side committed in the same turn', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-10' })
    const picker = setup({ mode: 'range', month: '2026-08', value })

    await nextTick()
    expect(picker.edge('start', '2026-08-20')).toBe(true)
    picker.select('2026-08-12')
    await nextTick()

    expect(picker.value.value).toEqual({ start: '2026-08-12' })
    expect(value.value).toEqual({ start: '2026-08-12' })
  })

  it('should keep an end committed in the same turn as the other click', async () => {
    const value = shallowRef<CalendarValue>({ end: '2026-08-20' })
    const picker = setup({ mode: 'range', month: '2026-08', value })

    await nextTick()
    expect(picker.edge('end', '2026-08-25')).toBe(true)
    picker.select('2026-08-10')
    await nextTick()

    expect(picker.value.value).toEqual({ start: '2026-08-10', end: '2026-08-25' })
  })

  it('should page to an end-only preset and store reversed ends in order', async () => {
    const picker = setup({
      mode: 'range',
      month: '2026-08',
      presets: [
        { id: 'end', label: 'End', value: { end: '2026-09-15' } },
        { id: 'flip', label: 'Flip', value: { start: '2026-08-20', end: '2026-08-10' } },
      ],
    })

    expect(picker.apply('end')).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ end: '2026-09-15' })
    expect(picker.text.value).toBe('/2026-09-15')
    expect(picker.anchor.value).toBe('2026-09')

    expect(picker.apply('flip')).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-10', end: '2026-08-20' })
    expect(picker.text.value).toBe('2026-08-10/2026-08-20')
    expect(picker.anchor.value).toBe('2026-08')
  })

  it('should not open while disabled', () => {
    const picker = setup({ disabled: true, month: '2026-08' })

    picker.show()
    expect(picker.open.value).toBe(false)
    picker.toggle()
    expect(picker.open.value).toBe(false)
    picker.select('2026-08-12')
    expect(picker.value.value).toBeUndefined()
  })

  it('should clear the model when mode changes while disabled', async () => {
    const mode = shallowRef<'single' | 'range'>('single')
    const value = shallowRef<CalendarValue>('2026-08-12')
    const picker = setup({ mode, value, disabled: true, month: '2026-08' })

    expect(picker.value.value).toBe('2026-08-12')

    mode.value = 'range'
    await nextTick()

    expect(value.value).toEqual({})
    expect(picker.value.value).toEqual({})
    expect(picker.text.value).toBe('')
  })

  it('should close when created disabled and open', () => {
    const open = shallowRef(true)
    const picker = setup({ disabled: true, open, month: '2026-08' })

    expect(open.value).toBe(false)
    expect(picker.open.value).toBe(false)
  })

  it('should close when disabled becomes true', async () => {
    const disabled = shallowRef(false)
    const open = shallowRef(true)
    const picker = setup({ disabled, open, month: '2026-08' })

    expect(open.value).toBe(true)
    disabled.value = true
    await nextTick()
    expect(open.value).toBe(false)
    expect(picker.open.value).toBe(false)
  })

  it('should stay closed when opened while disabled', async () => {
    const open = shallowRef(false)
    const picker = setup({ disabled: true, open, month: '2026-08' })

    open.value = true
    await nextTick()

    expect(open.value).toBe(false)
    expect(picker.open.value).toBe(false)
  })

  it('should stay closed when disabled settles true in the same turn', async () => {
    const disabled = shallowRef(true)
    const open = shallowRef(false)
    const picker = setup({ disabled, open, month: '2026-08' })

    disabled.value = false
    open.value = true
    disabled.value = true
    await nextTick()

    expect(open.value).toBe(false)
    expect(picker.open.value).toBe(false)
  })

  it('should close when open is linked to a readonly prop', () => {
    const props = readonly({ open: true })
    const open = toRef(props, 'open')

    using spy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const picker = setup({ disabled: true, open, month: '2026-08' })

    expect(picker.open.value).toBe(false)
    expect(props.open).toBe(true)
    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('should keep a reactive open ref shared when it closes', () => {
    const state = reactive({ open: true })
    const open = toRef(state, 'open')
    const picker = setup({ disabled: true, open, month: '2026-08' })

    expect(picker.open).toBe(open)
    expect(state.open).toBe(false)
  })

  it('should commit when value is linked to a readonly prop', () => {
    const props = readonly({ day: '2026-08-01' })
    const value = toRef(props, 'day')

    using spy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const picker = setup({ value, month: '2026-08' })

    picker.edit('2026-08-12')

    expect(picker.commit()).toBe(true)
    expect(picker.value.value).toBe('2026-08-12')
    expect(props.day).toBe('2026-08-01')
    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('should roll a today preset when the next midnight resolves behind the clock', () => {
    vi.setSystemTime(new Date(2000, 9, 4, 23, 30, 0, 0))

    const picker = setup({ month: '2000-10', adapter: new RepeatHourAdapter() })
    const today = picker.presets.value.find(item => item.id === 'today')

    expect(today?.value).toBe('2000-10-04')

    vi.advanceTimersByTime(30 * 60 * 1000)

    const next = picker.presets.value.find(item => item.id === 'today')

    expect(next?.value).toBe('2000-10-05')
  })

  it('should roll a today preset when the local date falls back before the next midnight', () => {
    vi.setSystemTime(new Date(2000, 9, 4, 23, 30, 0, 0))

    const picker = setup({ month: '2000-10', adapter: new FoldBackAdapter() })
    const today = picker.presets.value.find(item => item.id === 'today')

    expect(today?.value).toBe('2000-10-04')

    vi.advanceTimersByTime(30_000)

    const next = picker.presets.value.find(item => item.id === 'today')

    expect(next?.value).toBe('2000-10-03')
  })

  it('should offer no presets when presets is false', () => {
    const picker = setup({ presets: false, month: '2026-08' })

    expect(picker.presets.value).toEqual([])
    expect(picker.apply('today')).toBe(false)
  })

  it('should swap range ends from edge', async () => {
    const picker = setup({ mode: 'range', month: '2026-08' })

    picker.edit('2026-08-10/2026-08-20')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(picker.edge('start', '2026-08-28')).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-20', end: '2026-08-28' })
    expect(picker.edge('end', 'nope')).toBe(false)
  })

  it('should clear one side and keep the other', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })
    const picker = setup({ mode: 'range', value, month: '2026-08' })

    expect(picker.edge('end', '')).toBe(true)
    await nextTick()
    expect(value.value).toEqual({ start: '2026-08-02' })
    expect(picker.text.value).toBe('2026-08-02/')
    expect(picker.input.isValid.value).not.toBe(false)

    expect(picker.edge('start', '   ')).toBe(true)
    await nextTick()
    expect(value.value).toEqual({})
    expect(picker.text.value).toBe('')
    expect(picker.input.errors.value).not.toContain('Invalid date')
  })

  it('should keep a lone end when the start is cleared', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })
    const picker = setup({ mode: 'range', value, month: '2026-08' })

    expect(picker.edge('start', '')).toBe(true)
    await nextTick()
    expect(value.value).toEqual({ end: '2026-08-10' })
    expect(picker.text.value).toBe('/2026-08-10')
    expect(picker.month.value.weeks.flat().some(cell => cell.iso === '2026-08-10' && cell.selected)).toBe(true)
  })

  it('should not mark an empty side invalid', () => {
    const picker = setup({ mode: 'range', month: '2026-08' })

    expect(picker.edge('start', '')).toBe(true)
    expect(picker.text.value).toBe('')
    expect(picker.input.errors.value).not.toContain('Invalid date')
  })

  it('should keep a mandatory range when its last side is cleared', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-02' })
    const picker = setup({ mode: 'range', value, mandatory: true, month: '2026-08' })

    expect(picker.edge('start', '')).toBe(false)
    await nextTick()
    expect(value.value).toEqual({ start: '2026-08-02' })
    expect(picker.input.isValid.value).toBe(false)
  })

  it('should refuse edge in single mode', () => {
    const picker = setup({ month: '2026-08' })

    expect(picker.edge('start', '2026-08-12')).toBe(false)
    expect(picker.value.value).toBeUndefined()
  })

  it('should close when a selection becomes complete', async () => {
    const open = shallowRef(true)
    const picker = setup({ open, month: '2026-08' })

    await nextTick()
    expect(open.value).toBe(true)
    picker.edit('2026-08-12')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(open.value).toBe(false)
  })

  it('should not close on the value it was created with', async () => {
    const open = shallowRef(true)
    const value = shallowRef<CalendarValue>('2026-08-04')
    const picker = setup({ open, value, month: '2026-08' })

    await nextTick()
    expect(open.value).toBe(true)
    expect(picker.value.value).toBe('2026-08-04')
  })

  it('should not close when a range is still open', async () => {
    const open = shallowRef(true)
    const picker = setup({ open, mode: 'range', month: '2026-08' })

    picker.edit('2026-08-10/')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-10' })
    expect(open.value).toBe(true)
    picker.edit('2026-08-10/2026-08-12')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(open.value).toBe(false)
  })

  it('should not commit while readonly', () => {
    const picker = setup({ readonly: true, month: '2026-08' })

    picker.show()
    expect(picker.open.value).toBe(true)
    picker.select('2026-08-12')
    expect(picker.value.value).toBeUndefined()
    picker.edit('2026-08-12')
    expect(picker.commit()).toBe(false)
    expect(picker.value.value).toBeUndefined()
    expect(picker.apply('today')).toBe(false)
  })

  it('should stay open when close is false', async () => {
    const open = shallowRef(true)
    const picker = setup({ open, close: false, month: '2026-08' })

    await nextTick()
    picker.edit('2026-08-12')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(open.value).toBe(true)
    expect(picker.value.value).toBe('2026-08-12')
  })

  it('should keep a range when a day between the ends is disabled', async () => {
    const picker = setup({ mode: 'range', month: '2026-08', days: ['2026-08-11'] })

    picker.edit('2026-08-10/2026-08-12')
    expect(picker.commit()).toBe(true)
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-10', end: '2026-08-12' })
    expect(picker.month.value.weeks.flat().some(cell => cell.iso === '2026-08-11' && cell.selected && cell.disabled)).toBe(true)
  })

  it('should refuse a preset whose endpoint is disabled', () => {
    const picker = setup({ month: '2026-08', days: ['2026-08-04'] })

    expect(picker.apply('today')).toBe(false)
    expect(picker.value.value).toBeUndefined()
  })

  it('should keep a typed day that is already selected', async () => {
    const value = shallowRef<CalendarValue>('2026-08-12')
    const picker = setup({ value, month: '2026-08' })

    picker.edit('  2026-08-12')
    expect(picker.commit()).toBe(true)
    expect(picker.draft.value).toBe('2026-08-12')
    await nextTick()
    expect(value.value).toBe('2026-08-12')
    expect(picker.value.value).toBe('2026-08-12')
  })

  it('should rewrite a draft that repeats the current range', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })
    const picker = setup({ mode: 'range', value, month: '2026-08' })

    picker.edit('2026-08-10/2026-08-02')
    expect(picker.commit()).toBe(true)
    expect(picker.draft.value).toBe('2026-08-02/2026-08-10')
    await nextTick()
    expect(picker.value.value).toEqual({ start: '2026-08-02', end: '2026-08-10' })
  })

  it('should clear a parse error when the preset is already selected', () => {
    const value = shallowRef<CalendarValue>('2026-08-04')
    const picker = setup({ value, month: '2026-08' })

    picker.edit('nope')
    expect(picker.commit()).toBe(false)
    expect(picker.input.isValid.value).toBe(false)
    expect(picker.apply('today')).toBe(true)
    expect(picker.draft.value).toBe('2026-08-04')
    expect(picker.input.isValid.value).not.toBe(false)
  })

  it('should fail required when a range is cleared', async () => {
    const value = shallowRef<CalendarValue>({ start: '2026-08-02', end: '2026-08-10' })
    const picker = setup({ mode: 'range', value, required: true, month: '2026-08' })

    picker.edit('')
    expect(picker.commit()).toBe(true)
    expect(picker.text.value).toBe('')
    await picker.input.validate()
    expect(picker.input.isValid.value).toBe(false)
  })

  it('should follow a live installed locale', async () => {
    const adapter = new V0PlainDateAdapter('de-DE')
    const locale = shallowRef<string | undefined>('de-DE')
    const firstDayOfWeek = computed(() => locale.value === 'en-US' ? 0 : 1)
    let picker: DatePickerContext | undefined

    const Child = defineComponent({
      setup () {
        picker = createDatePicker({ month: '2026-02' })
      },
      template: '<span />',
    })

    const Parent = defineComponent({
      components: { Child },
      setup () {
        // Same sync the date plugin does: the grid reads `adapter.locale`
        // when it rebuilds, and the rebuild is keyed off `context.locale`.
        watchEffect(() => {
          const next = locale.value

          if (isString(next) && adapter.locale !== next) adapter.locale = next

          adapter.firstDayOfWeek = firstDayOfWeek.value
        })

        provideContext('v0:date', { adapter, locale, firstDayOfWeek })
      },
      template: '<Child />',
    })

    const wrapper = mount(Parent)

    expect(picker!.label.value).toContain('Februar')
    expect(picker!.weekdays.value[0]).toBe('M')
    expect(picker!.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')

    locale.value = 'en-US'
    await nextTick()

    expect(picker!.label.value).toContain('February')
    expect(picker!.weekdays.value[0]).toBe('S')
    expect(picker!.month.value.weeks[0]![0]!.iso).toBe('2026-02-01')

    wrapper.unmount()
  })

  it('should ignore a min that is not a day', () => {
    const picker = setup({ month: '2026-08', min: '2026-02-31' })

    picker.edit('2026-08-01')

    expect(picker.commit()).toBe(true)
    expect(picker.value.value).toBe('2026-08-01')
  })

  it('should refuse a day outside min and max', () => {
    const picker = setup({ month: '2026-08', min: '2026-08-10', max: '2026-08-20' })

    picker.edit('2026-08-09')
    expect(picker.commit()).toBe(false)

    picker.edit('2026-08-21')
    expect(picker.commit()).toBe(false)

    picker.edit('2026-08-10')
    expect(picker.commit()).toBe(true)
    expect(picker.value.value).toBe('2026-08-10')
  })

  it('should refuse a day a predicate disables', () => {
    const picker = setup({
      month: '2026-08',
      days: (iso: string) => iso === '2026-08-12',
    })

    picker.edit('2026-08-12')
    expect(picker.commit()).toBe(false)

    picker.edit('2026-08-13')
    expect(picker.commit()).toBe(true)
  })

  it('should refuse a day a getter predicate disables', () => {
    const days = computed(() => (iso: string) => iso === '2026-08-15')
    const picker = setup({ month: '2026-08', days })

    picker.edit('2026-08-15')
    expect(picker.commit()).toBe(false)

    picker.edit('2026-08-16')
    expect(picker.commit()).toBe(true)
  })

  it('should keep a manual error message', () => {
    const picker = setup({ month: '2026-08', error: true, errorMessages: 'Closed' })

    expect(picker.input.errors.value).toContain('Closed')
  })

  it('should not commit a range that has no separator', () => {
    const picker = setup({ mode: 'range', month: '2026-08' })

    picker.edit('2026-08-12')

    expect(picker.commit()).toBe(false)
    expect(picker.text.value).toBe('')
    expect(picker.input.errors.value).toContain('Invalid date')
  })

  it('should commit one side of a range and refuse a disabled side', () => {
    const picker = setup({ mode: 'range', month: '2026-08', days: ['2026-08-12'] })

    picker.edit('/2026-08-10')
    expect(picker.commit()).toBe(true)
    expect(picker.value.value).toEqual({ end: '2026-08-10' })

    picker.edit('2026-02-31/')
    expect(picker.commit()).toBe(false)

    picker.edit('2026-08-10/2026-08-12')
    expect(picker.commit()).toBe(false)
    expect(picker.value.value).toEqual({ end: '2026-08-10' })
  })

  it('should keep the other end when edge sets one side', () => {
    const picker = setup({
      mode: 'range',
      month: '2026-08',
      value: { start: '2026-08-10', end: '2026-08-20' },
    })

    expect(picker.edge('end', '2026-08-22')).toBe(true)
    expect(picker.value.value).toEqual({ start: '2026-08-10', end: '2026-08-22' })
  })

  it('should keep a mandatory lone end when that side is cleared', () => {
    const value = shallowRef<CalendarValue>({ end: '2026-08-10' })
    const picker = setup({ mode: 'range', mandatory: true, month: '2026-08', value })

    expect(picker.edge('end', '')).toBe(false)
    expect(value.value).toEqual({ end: '2026-08-10' })
  })

  it('should refuse a preset that includes a disabled day', () => {
    const picker = setup({
      mode: 'range',
      month: '2026-08',
      days: ['2026-08-20'],
      presets: [
        { id: 'start-bad', label: 'Start', value: { start: '2026-08-20', end: '2026-08-22' } },
        { id: 'end-bad', label: 'End', value: { start: '2026-08-10', end: '2026-08-20' } },
      ],
    })

    expect(picker.apply('start-bad')).toBe(false)
    expect(picker.apply('end-bad')).toBe(false)
    expect(picker.text.value).toBe('')
  })

  it('should not commit a day the grid cannot open', () => {
    const picker = setup({ month: '2026-08', adapter: new RejectSeptemberAdapter() })

    picker.edit('2026-09-15')

    expect(picker.commit()).toBe(false)
    expect(picker.value.value).toBeUndefined()
    expect(picker.input.errors.value).toContain('Invalid date')
  })

  it('should hide, show, and toggle the popover', () => {
    const open = shallowRef(false)
    const picker = setup({ month: '2026-08', open })

    picker.show()
    expect(open.value).toBe(true)

    picker.hide()
    expect(open.value).toBe(false)

    picker.toggle()
    expect(open.value).toBe(true)

    picker.toggle()
    expect(open.value).toBe(false)
  })

  it('should not show while disabled', () => {
    const picker = setup({ month: '2026-08', disabled: true })

    picker.show()
    expect(picker.open.value).toBe(false)

    picker.toggle()
    expect(picker.open.value).toBe(false)
  })

  it('should reset a rejected draft', () => {
    const picker = setup({ month: '2026-08' })

    picker.edit('nope')
    expect(picker.commit()).toBe(false)

    picker.input.reset()

    expect(picker.draft.value).toBe('')
    expect(picker.resets.value).toBe(1)
  })

  it('should not reset while disabled', () => {
    const value = shallowRef<CalendarValue>('2026-08-12')
    const picker = setup({ month: '2026-08', disabled: true, value })

    picker.input.reset()

    expect(picker.resets.value).toBe(0)
    expect(value.value).toBe('2026-08-12')
  })

  it('should apply a preset function', () => {
    const picker = setup({
      month: '2026-08',
      presets: [{ id: 'later', label: 'Later', value: () => '2026-08-20' }],
    })

    expect(picker.apply('later')).toBe(true)
    expect(picker.value.value).toBe('2026-08-20')
  })

  it('should apply a range preset that has only a start', () => {
    const picker = setup({
      mode: 'range',
      month: '2026-08',
      presets: [{ id: 'open', label: 'Open', value: { start: '2026-08-03' } }],
    })

    expect(picker.apply('open')).toBe(true)
    expect(picker.value.value).toEqual({ start: '2026-08-03' })
  })

  it('should stay open when created disabled outside a scope', () => {
    const open = shallowRef(true)
    const picker = createDatePicker({ month: '2026-08', disabled: true, open })

    expect(picker.open.value).toBe(true)
  })

  it('should borrow nothing when no date context is installed', () => {
    let picker: DatePickerContext | undefined

    const Child = defineComponent({
      setup () {
        picker = createDatePicker({ month: '2026-08' })

        return () => null
      },
    })

    const wrapper = mount(Child)

    expect(picker!.commit()).toBe(true)
    picker!.edit('2026-08-12')
    expect(picker!.commit()).toBe(true)
    expect(picker!.value.value).toBe('2026-08-12')

    wrapper.unmount()
  })

  it('should fall back to 1970 when the adapter has no current date', () => {
    const picker = setup({ month: '2026-08', adapter: new NullDateAdapter() })

    expect(picker.apply('today')).toBe(true)
    expect(picker.value.value).toBe('1970-01-01')
  })

  it('should fall back to 1970 when the adapter day is not a calendar day', () => {
    const picker = setup({ month: '2026-08', adapter: new StuckIsoAdapter() })

    expect(picker.apply('today')).toBe(true)
    expect(picker.value.value).toBe('1970-01-01')
  })
})
