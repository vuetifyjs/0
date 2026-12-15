import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Composables
import { provideContext } from '#v0/composables/createContext'
import { createDateContext } from '#v0/composables/useDate'

// Adapters
import { V0PlainDateAdapter } from '#v0/composables/useDate/adapters/plain'

import { createCalendar } from './index'

// Utilities
import { isString } from '#v0/utilities'
import { mount } from '@vue/test-utils'
import { computed, customRef, defineComponent, effectScope, nextTick, shallowRef } from 'vue'

// Types
import type { CalendarCell, CalendarContext, CalendarDisabled, CalendarOptions, CalendarRange, CalendarValue } from './index'

/** Weekend is Friday, whatever the locale says. */
class FridayAdapter extends V0PlainDateAdapter {
  override weekendDays (_locale?: string): readonly number[] {
    return [5]
  }
}

/** `addMonths` overflows the way `Date` does, so 31 January becomes 3 March. */
class OverflowMonthAdapter extends V0PlainDateAdapter {
  override addMonths (date: Date, amount: number): Date {
    return new Date(
      date.getFullYear(),
      date.getMonth() + amount,
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    )
  }
}

/**
 * Hour 23 does not exist on 28 March. `addDays` keeps the clock time, so
 * 27 March 23:00 plus one day lands on 29 March. Matches America/Nuuk in
 * 2026, where local 23:00 on 28 March is already 29 March.
 */
class GapHourAdapter extends V0PlainDateAdapter {
  override addDays (date: Date, amount: number): Date {
    const next = super.addDays(date, amount)

    if (next.getFullYear() === 2026 && next.getMonth() === 2 && next.getDate() === 28 && next.getHours() === 23) {
      return new Date(2026, 2, 29, 0, 0, 0, 0)
    }

    return next
  }
}

/**
 * Tomorrow's midnight resolves 30 minutes behind the clock. A fall-back
 * repeats the hour, and `startOfDay` keeps the earlier offset. 5 October
 * 2000 is a Thursday, so the grid never asks `startOfDay` for that midnight.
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
 * The stamped next midnight is 5 October, but the local date falls back to
 * 3 October for a minute at 23:30:30. 5 October 2000 is a Thursday, so the
 * grid never asks `startOfDay` for that midnight, and the lie is not on a
 * cell's midnight.
 */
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

/** Next midnight is not ahead of the current instant. */
class FrozenDayAdapter extends V0PlainDateAdapter {
  override addDays (date: Date, _amount: number): Date {
    return new Date(date)
  }

  override startOfDay (date: Date): Date {
    return new Date(date)
  }
}

/** No current instant. */
class NullDateAdapter extends V0PlainDateAdapter {
  override date (_value?: unknown): Date | null {
    return null
  }
}

/** Every instant is the same non-day, so a 36 hour scan never crosses midnight. */
class StuckIsoAdapter extends V0PlainDateAdapter {
  override toISO (_date: Date): string {
    return 'not-a-day'
  }
}

/**
 * Years outside 0000–9999 stay valid, as Temporal `toISO` does, but the
 * string is not a 4-digit day. `parseISO` cannot turn that month back into a date.
 */
class ExpandedYearAdapter extends V0PlainDateAdapter {
  override toISO (date: Date): string {
    const year = date.getFullYear()

    if (year >= 0 && year < 10_000) return super.toISO(date)

    const sign = year < 0 ? '-' : '+'
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${sign}${String(Math.abs(year)).padStart(6, '0')}-${month}-${day}`
  }

  override isValid (date: unknown): date is Date {
    if (isString(date) && /^[+-]\d{6}-\d{2}-\d{2}$/.test(date)) return true

    return super.isValid(date)
  }
}

describe('createCalendar', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 7, 4, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function setup (options: CalendarOptions = {}) {
    let calendar: CalendarContext | undefined
    const scope = effectScope()

    scope.run(() => {
      calendar = createCalendar(options)
    })

    return {
      calendar: calendar!,
      stop: () => scope.stop(),
    }
  }

  function cell (calendar: CalendarContext, iso: string): CalendarCell {
    const found = calendar.month.value.weeks.flat().find(item => item.iso === iso)

    expect(found).toBeDefined()

    return found!
  }

  function counted<T> (initial: T) {
    let current = initial
    let writes = 0
    const source = customRef<T>((track, trigger) => ({
      get () {
        track()

        return current
      },
      set (next) {
        writes++
        current = next
        trigger()
      },
    }))

    return {
      source,
      writes: () => writes,
    }
  }

  describe('grid', () => {
    it('should return one month object', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: 0 })

      expect(Array.isArray(calendar.month.value)).toBe(false)
      expect(calendar.month.value.anchor).toBe('2026-02')
      expect(calendar.pages.value).toHaveLength(1)
      expect(calendar.pages.value[0]).toBe(calendar.month.value)

      stop()
    })

    it('should list the following months beside the first', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2, firstDayOfWeek: 0 })

      expect(Array.isArray(calendar.month.value)).toBe(false)
      expect(calendar.pages.value.map(item => item.anchor)).toEqual(['2026-08', '2026-09'])
      expect(calendar.month.value.anchor).toBe('2026-08')
      expect(calendar.label.value).toBe(calendar.pages.value[0]!.label)
      expect(calendar.pages.value[0]!.label).toContain('August')
      expect(calendar.pages.value[1]!.label).toContain('September')

      stop()
    })

    it('should select an in-month day on a later page', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2 })

      calendar.select('2026-09-15')

      expect(calendar.value.value).toBe('2026-09-15')

      calendar.select('2026-11-01')

      expect(calendar.value.value).toBe('2026-09-15')

      stop()
    })

    it('should select a spill day that is in month on the next page', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2, firstDayOfWeek: 0 })

      calendar.select('2026-09-01')

      expect(calendar.value.value).toBe('2026-09-01')

      stop()
    })

    it('should keep the window when the next day is already visible', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2 })

      calendar.focus('2026-08-31')
      calendar.move('day', 1)

      expect(calendar.focused.value).toBe('2026-09-01')
      expect(calendar.anchor.value).toBe('2026-08')

      stop()
    })

    it('should move one month when the day leaves the window', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2 })

      calendar.focus('2026-09-30')
      calendar.move('day', 1)

      expect(calendar.focused.value).toBe('2026-10-01')
      expect(calendar.anchor.value).toBe('2026-09')
      expect(calendar.pages.value.map(item => item.anchor)).toEqual(['2026-09', '2026-10'])

      stop()
    })

    it('should keep a day that is still visible after paging', () => {
      const back = setup({ month: '2026-08', months: 2 })

      back.calendar.focus('2026-08-15')
      back.calendar.prev()

      expect(back.calendar.anchor.value).toBe('2026-07')
      expect(back.calendar.focused.value).toBe('2026-08-15')
      expect(back.calendar.pages.value.map(item => item.anchor)).toEqual(['2026-07', '2026-08'])

      back.calendar.focus('2026-08-15')
      back.calendar.next()

      expect(back.calendar.anchor.value).toBe('2026-08')
      expect(back.calendar.focused.value).toBe('2026-08-15')

      back.stop()

      const forward = setup({ month: '2026-08', months: 2 })

      forward.calendar.focus('2026-09-15')
      forward.calendar.next()

      expect(forward.calendar.anchor.value).toBe('2026-09')
      expect(forward.calendar.focused.value).toBe('2026-09-15')

      forward.stop()
    })

    it('should follow a day off the window by one month', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2 })

      calendar.focus('2026-09-15')
      calendar.prev()

      expect(calendar.anchor.value).toBe('2026-07')
      expect(calendar.focused.value).toBe('2026-08-15')

      calendar.focus('2026-07-15')
      calendar.next()

      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-15')

      stop()
    })

    it('should reveal the focused month when months shrinks', () => {
      const months = shallowRef(2)
      const { calendar, stop } = setup({ month: '2026-08', months })

      calendar.focus('2026-09-15')
      months.value = 1

      expect(calendar.focused.value).toBe('2026-09-15')
      expect(calendar.anchor.value).toBe('2026-09')
      expect(calendar.pages.value).toHaveLength(1)

      stop()
    })

    it('should count a missing or huge months value as one or twelve pages', () => {
      const empty = setup({ month: '2026-08', months: 0 })

      expect(empty.calendar.pages.value).toHaveLength(1)

      empty.stop()

      const broken = setup({ month: '2026-08', months: Number.NaN })

      expect(broken.calendar.pages.value).toHaveLength(1)

      broken.stop()

      const wide = setup({ month: '2026-08', months: 100 })

      expect(wide.calendar.pages.value).toHaveLength(12)
      expect(wide.calendar.pages.value[11]!.anchor).toBe('2027-07')

      wide.stop()
    })

    it('should rebuild pages when months changes', () => {
      const months = shallowRef(1)
      const { calendar, stop } = setup({ month: '2026-08', months })

      expect(calendar.pages.value).toHaveLength(1)

      months.value = 2

      expect(calendar.pages.value.map(item => item.anchor)).toEqual(['2026-08', '2026-09'])

      stop()
    })

    it('should stop paging when the last page is the max month', () => {
      const dual = setup({ month: '2026-08', months: 2, max: '2026-09-30' })

      expect(dual.calendar.isLast.value).toBe(true)

      dual.calendar.next()

      expect(dual.calendar.anchor.value).toBe('2026-08')

      dual.stop()

      const single = setup({ month: '2026-08', months: 1, max: '2026-09-30' })

      expect(single.calendar.isLast.value).toBe(false)

      single.calendar.next()

      expect(single.calendar.anchor.value).toBe('2026-09')

      single.stop()
    })

    it('should mark only the in-month copy focused', () => {
      const { calendar, stop } = setup({ month: '2026-08', months: 2, firstDayOfWeek: 0 })

      calendar.focus('2026-09-01')

      const copies = calendar.pages.value.flatMap(item => item.weeks.flat().filter(cell => cell.iso === '2026-09-01'))

      expect(copies).toHaveLength(2)
      expect(copies.find(cell => cell.outside)?.focused).toBe(false)
      expect(copies.find(cell => !cell.outside)?.focused).toBe(true)

      stop()
    })

    it('should render four Sunday-start rows for February 2026', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: 0 })

      expect(calendar.month.value.weeks).toHaveLength(4)
      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-02-01')
      expect(calendar.month.value.weeks[0]![0]!.outside).toBe(false)

      stop()
    })

    it('should pad to six rows when fixedWeeks is set', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: 0, fixedWeeks: true })

      expect(calendar.month.value.weeks).toHaveLength(6)

      stop()
    })

    it('should rotate a Monday start without writing the adapter', () => {
      const adapter = new V0PlainDateAdapter('en-US')
      const weeks = vi.spyOn(adapter, 'getWeekArray')
      const { calendar, stop } = setup({
        adapter,
        month: '2026-02',
        firstDayOfWeek: 1,
      })

      expect(adapter.firstDayOfWeek).toBe(0)
      expect(weeks).not.toHaveBeenCalled()
      expect(calendar.month.value.weeks).toHaveLength(5)
      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')
      expect(calendar.month.value.weeks[0]![0]!.outside).toBe(true)

      stop()
    })

    it('should mark weekend days from the locale', () => {
      const english = setup({ month: '2026-08', locale: 'en-US' })
      const egypt = setup({ month: '2026-08', locale: 'ar-EG' })
      const iran = setup({ month: '2026-08', locale: 'fa-IR' })

      expect(cell(english.calendar, '2026-08-01').weekend).toBe(true)
      expect(cell(english.calendar, '2026-08-02').weekend).toBe(true)
      expect(cell(english.calendar, '2026-08-03').weekend).toBe(false)
      expect(cell(egypt.calendar, '2026-08-01').weekend).toBe(true)
      expect(cell(egypt.calendar, '2026-08-02').weekend).toBe(false)
      expect(cell(egypt.calendar, '2026-08-07').weekend).toBe(true)
      expect(cell(iran.calendar, '2026-08-07').weekend).toBe(true)
      expect(cell(iran.calendar, '2026-08-01').weekend).toBe(false)

      english.stop()
      egypt.stop()
      iran.stop()
    })

    it('should keep weekend days when the week start changes', () => {
      const { calendar, stop } = setup({ month: '2026-08', locale: 'en-US', firstDayOfWeek: 1 })

      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-07-27')
      expect(cell(calendar, '2026-08-01').weekend).toBe(true)
      expect(cell(calendar, '2026-08-02').weekend).toBe(true)
      expect(cell(calendar, '2026-08-03').weekend).toBe(false)

      stop()
    })

    it('should follow a locale ref onto weekend days', async () => {
      const locale = shallowRef('en-US')
      const { calendar, stop } = setup({ month: '2026-08', locale })

      expect(cell(calendar, '2026-08-02').weekend).toBe(true)

      locale.value = 'ar-EG'
      await nextTick()

      expect(cell(calendar, '2026-08-02').weekend).toBe(false)
      expect(cell(calendar, '2026-08-07').weekend).toBe(true)

      stop()
    })

    it('should use weekend days from the adapter', () => {
      const { calendar, stop } = setup({
        month: '2026-08',
        adapter: new FridayAdapter('en-US'),
      })

      expect(cell(calendar, '2026-08-07').weekend).toBe(true)
      expect(cell(calendar, '2026-08-01').weekend).toBe(false)
      expect(cell(calendar, '2026-08-02').weekend).toBe(false)

      stop()
    })

    it('should build weekday labels from the calendar first day', () => {
      const sunday = setup({ month: '2026-02', firstDayOfWeek: 0, locale: 'en-US' })
      const monday = setup({ month: '2026-02', firstDayOfWeek: 1, locale: 'en-US' })

      expect(sunday.calendar.weekdays.value).toHaveLength(7)
      expect(sunday.calendar.weekdays.value[0]).not.toBe(monday.calendar.weekdays.value[0])
      expect(sunday.calendar.label.value).toContain('February')

      sunday.stop()
      monday.stop()
    })

    it('should treat a negative first day as a Saturday start', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: -1 })

      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-31')

      stop()
    })

    it('should label weekdays from an owned locale and follow a locale ref', async () => {
      const locale = shallowRef('fr-FR')
      const { calendar, stop } = setup({ month: '2026-02', locale, firstDayOfWeek: 0 })

      expect(calendar.weekdays.value[0]).toBe('D')

      locale.value = 'en-US'
      await nextTick()

      expect(calendar.weekdays.value[0]).toBe('S')

      stop()
    })

    it('should rebuild the columns when an owned locale changes', async () => {
      const locale = shallowRef('fr-FR')
      const { calendar, stop } = setup({ month: '2026-02', locale })

      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')
      expect(calendar.weekdays.value[0]).toBe('L')

      locale.value = 'en-US'
      await nextTick()

      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-02-01')
      expect(calendar.weekdays.value[0]).toBe('S')

      stop()
    })

    it('should ignore a non-finite week start', () => {
      const infinite = setup({ month: '2026-02', locale: 'fr-FR', firstDayOfWeek: Number.POSITIVE_INFINITY })

      expect(infinite.calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')

      infinite.stop()
    })

    it('should ignore NaN as a week start', () => {
      const { calendar, stop } = setup({ month: '2026-02', locale: 'fr-FR', firstDayOfWeek: Number.NaN })

      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')

      stop()
    })

    it('should read weekday labels from an explicit adapter', () => {
      const { calendar, stop } = setup({
        month: '2026-02',
        adapter: new V0PlainDateAdapter('fr-FR'),
      })

      expect(calendar.weekdays.value[0]).toBe('L')
      expect(calendar.label.value).toContain('février')
      expect(calendar.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')

      stop()
    })
  })

  describe('selection', () => {
    it('should select a day and clear it on the second click', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: 0 })

      calendar.select('2026-02-10')

      expect(calendar.value.value).toBe('2026-02-10')
      expect(cell(calendar, '2026-02-10').selected).toBe(true)
      expect(cell(calendar, '2026-02-10').mark).toBe('day')
      expect(cell(calendar, '2026-02-11').mark).toBeUndefined()

      calendar.select('2026-02-10')

      expect(calendar.value.value).toBeUndefined()

      stop()
    })

    it('should keep the day when mandatory is set', () => {
      const { calendar, stop } = setup({
        month: '2026-02',
        firstDayOfWeek: 0,
        mandatory: true,
      })

      calendar.select('2026-02-10')
      calendar.select('2026-02-10')
      calendar.unselect()

      expect(calendar.value.value).toBe('2026-02-10')

      stop()
    })

    it('should write a ref and leave a getter alone', () => {
      const model = shallowRef<string | undefined>('2026-02-03')
      const external = '2026-02-03'
      const controlled = setup({ month: '2026-02', value: model })
      const derived = setup({ month: '2026-02', value: () => external })

      controlled.calendar.select('2026-02-11')
      derived.calendar.select('2026-02-11')

      expect(model.value).toBe('2026-02-11')
      expect(external).toBe('2026-02-03')
      expect(derived.calendar.value.value).toBe('2026-02-11')

      controlled.stop()
      derived.stop()
    })

    it('should build a range, restart before the start, and open a new range after both ends', () => {
      const { calendar, stop } = setup({ month: '2026-08', mode: 'range' })

      calendar.select('2026-08-10')

      expect(calendar.value.value).toEqual({ start: '2026-08-10', end: undefined })
      expect(cell(calendar, '2026-08-10').mark).toBe('day')

      calendar.select('2026-08-04')

      expect(calendar.value.value).toEqual({ start: '2026-08-04', end: undefined })

      calendar.select('2026-08-12')

      expect(calendar.value.value).toEqual({ start: '2026-08-04', end: '2026-08-12' })
      expect(cell(calendar, '2026-08-08').selected).toBe(true)
      expect(cell(calendar, '2026-08-03').mark).toBeUndefined()
      expect(cell(calendar, '2026-08-04').mark).toBe('start')
      expect(cell(calendar, '2026-08-08').mark).toBe('between')
      expect(cell(calendar, '2026-08-12').mark).toBe('end')

      calendar.select('2026-08-20')

      expect(calendar.value.value).toEqual({ start: '2026-08-20', end: undefined })

      stop()
    })

    it('should fill the missing start of an end-only range', () => {
      const earlier = setup({ month: '2026-08', mode: 'range', value: { end: '2026-08-10' } })

      expect(cell(earlier.calendar, '2026-08-10').selected).toBe(true)
      expect(cell(earlier.calendar, '2026-08-10').mark).toBe('day')
      expect(cell(earlier.calendar, '2026-08-09').mark).toBeUndefined()

      earlier.calendar.select('2026-08-04')

      expect(earlier.calendar.value.value).toEqual({ start: '2026-08-04', end: '2026-08-10' })

      earlier.stop()

      const later = setup({ month: '2026-08', mode: 'range', value: { end: '2026-08-10' } })

      later.calendar.select('2026-08-20')

      expect(later.calendar.value.value).toEqual({ start: '2026-08-10', end: '2026-08-20' })

      later.stop()

      const same = setup({ month: '2026-08', mode: 'range', value: { start: '2026-08-10', end: '2026-08-10' } })

      expect(cell(same.calendar, '2026-08-10').mark).toBe('day')

      same.stop()
    })

    it('should refuse outside days and days a predicate disables', () => {
      const { calendar, stop } = setup({
        month: '2026-02',
        firstDayOfWeek: 1,
        min: '2026-02-10',
        disabled: (iso: string) => iso === '2026-02-12',
      })

      expect(cell(calendar, '2026-02-09').disabled).toBe(true)
      expect(cell(calendar, '2026-02-12').disabled).toBe(true)
      expect(cell(calendar, '2026-02-13').disabled).toBe(false)

      calendar.select('2026-01-26')
      calendar.select('2026-02-09')
      calendar.select('2026-02-12')

      expect(calendar.value.value).toBeUndefined()

      calendar.select('2026-02-13')

      expect(calendar.value.value).toBe('2026-02-13')

      stop()
    })

    it('should ignore select when readonly and still page', () => {
      const { calendar, stop } = setup({ month: '2026-08', readonly: true, value: '2026-08-04' })

      expect(cell(calendar, '2026-08-12').disabled).toBe(false)

      calendar.select('2026-08-12')
      calendar.unselect()
      calendar.next()

      expect(calendar.value.value).toBe('2026-08-04')
      expect(calendar.anchor.value).toBe('2026-09')

      stop()
    })

    it('should clear a selection with unselect', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      calendar.select('2026-08-12')
      calendar.unselect()

      expect(calendar.value.value).toBeUndefined()
      expect(cell(calendar, '2026-08-12').selected).toBe(false)

      stop()
    })

    it('should write a range ref and follow an external range', async () => {
      const model = shallowRef<CalendarRange>({})
      const { calendar, stop } = setup({ month: '2026-08', mode: 'range', value: model })

      calendar.select('2026-08-10')
      calendar.select('2026-08-12')

      expect(model.value).toEqual({ start: '2026-08-10', end: '2026-08-12' })

      model.value = { start: '2026-08-02', end: '2026-08-03' }
      await nextTick()

      expect(calendar.value.value).toEqual({ start: '2026-08-02', end: '2026-08-03' })
      expect(cell(calendar, '2026-08-02').selected).toBe(true)
      expect(cell(calendar, '2026-08-10').selected).toBe(false)

      stop()
    })

    it('should follow an external single value', async () => {
      const model = shallowRef<string | undefined>('2026-02-03')
      const { calendar, stop } = setup({ month: '2026-02', value: model })

      model.value = '2026-02-20'
      await nextTick()

      expect(calendar.value.value).toBe('2026-02-20')
      expect(cell(calendar, '2026-02-20').selected).toBe(true)

      stop()
    })

    it('should clear the selection when mode changes', async () => {
      const mode = shallowRef<'single' | 'range'>('single')
      const model = shallowRef<CalendarValue>('2026-08-12')
      const { calendar, stop } = setup({ month: '2026-08', mode, value: model, mandatory: true })

      expect(calendar.value.value).toBe('2026-08-12')
      expect(cell(calendar, '2026-08-12').selected).toBe(true)

      calendar.unselect()
      expect(model.value).toBe('2026-08-12')

      mode.value = 'range'
      await nextTick()

      expect(calendar.value.value).toEqual({})
      expect(model.value).toEqual({})
      expect(cell(calendar, '2026-08-12').selected).toBe(false)

      calendar.select('2026-08-10')
      calendar.select('2026-08-14')
      expect(model.value).toEqual({ start: '2026-08-10', end: '2026-08-14' })

      mode.value = 'single'
      await nextTick()

      expect(calendar.value.value).toBeUndefined()
      expect(model.value).toBeUndefined()

      calendar.select('2026-08-18')
      expect(model.value).toBe('2026-08-18')
      expect(cell(calendar, '2026-08-18').selected).toBe(true)

      mode.value = 'range'
      calendar.select('2026-08-11')
      await nextTick()

      expect(model.value).toEqual({ start: '2026-08-11' })

      mode.value = 'single'
      model.value = '2026-08-19'
      await nextTick()

      expect(model.value).toBe('2026-08-19')
      expect(cell(calendar, '2026-08-19').selected).toBe(true)

      stop()
    })

    it('should skip the write when mandatory selects the current day', () => {
      const model = shallowRef<CalendarValue>('2026-08-12')
      const { calendar, stop } = setup({
        month: '2026-08',
        value: model,
        mandatory: true,
      })

      calendar.select('2026-08-12')

      expect(model.value).toBe('2026-08-12')

      stop()
    })

    it('should replace a non-day controlled value', () => {
      const model = shallowRef<CalendarValue>(1 as unknown as CalendarValue)
      const { calendar, stop } = setup({ month: '2026-08', value: model })

      calendar.select('2026-08-09')

      expect(model.value).toBe('2026-08-09')

      stop()
    })

    it('should treat a cleared disabled ref as enabled', async () => {
      function closedDay (iso: string) {
        return iso === '2026-08-15'
      }

      const disabled = shallowRef<CalendarDisabled>(closedDay)
      const { calendar, stop } = setup({ month: '2026-08', disabled })

      expect(cell(calendar, '2026-08-15').disabled).toBe(true)

      disabled.value = false
      await nextTick()

      expect(cell(calendar, '2026-08-15').disabled).toBe(false)

      stop()
    })

    it('should read a disabled ref and a getter that returns a predicate', async () => {
      const disabled = shallowRef<boolean | ((iso: string) => boolean)>(false)
      const controlled = setup({ month: '2026-08', disabled })

      expect(cell(controlled.calendar, '2026-08-15').disabled).toBe(false)

      disabled.value = (iso: string) => iso === '2026-08-15'
      await nextTick()

      expect(cell(controlled.calendar, '2026-08-15').disabled).toBe(true)
      expect(cell(controlled.calendar, '2026-08-16').disabled).toBe(false)

      controlled.calendar.select('2026-08-15')

      expect(controlled.calendar.value.value).toBeUndefined()

      controlled.stop()

      function booked (iso: string) {
        return iso === '2026-08-16'
      }

      const derived = setup({ month: '2026-08', disabled: () => booked })

      expect(cell(derived.calendar, '2026-08-16').disabled).toBe(true)
      expect(cell(derived.calendar, '2026-08-15').disabled).toBe(false)

      derived.stop()
    })

    it('should disable the days named in an array', async () => {
      const listed = setup({
        month: '2026-08',
        disabled: ['2026-08-15', '2026-08-16'],
      })

      expect(cell(listed.calendar, '2026-08-15').disabled).toBe(true)
      expect(cell(listed.calendar, '2026-08-16').disabled).toBe(true)
      expect(cell(listed.calendar, '2026-08-14').disabled).toBe(false)

      listed.calendar.select('2026-08-15')

      expect(listed.calendar.value.value).toBeUndefined()

      listed.calendar.select('2026-08-14')

      expect(listed.calendar.value.value).toBe('2026-08-14')

      listed.stop()

      const days = shallowRef<readonly string[]>(['2026-08-12'])
      const controlled = setup({ month: '2026-08', disabled: days })

      expect(cell(controlled.calendar, '2026-08-12').disabled).toBe(true)

      days.value = ['2026-08-18']
      await nextTick()

      expect(cell(controlled.calendar, '2026-08-12').disabled).toBe(false)
      expect(cell(controlled.calendar, '2026-08-18').disabled).toBe(true)

      controlled.stop()

      const fromGetter = setup({ month: '2026-08', disabled: () => ['2026-08-20'] })

      expect(cell(fromGetter.calendar, '2026-08-20').disabled).toBe(true)
      expect(cell(fromGetter.calendar, '2026-08-19').disabled).toBe(false)

      fromGetter.stop()
    })
  })

  describe('controlled writes', () => {
    it('should skip the month write when the page stays on its token', () => {
      const month = counted('2026-08-04')
      const { calendar, stop } = setup({ month: month.source })

      expect(month.writes()).toBe(0)

      calendar.goto('2026-08-20')

      expect(month.writes()).toBe(0)
      expect(month.source.value).toBe('2026-08-04')
      expect(calendar.focused.value).toBe('2026-08-20')

      calendar.next()

      expect(month.writes()).toBe(1)
      expect(month.source.value).toBe('2026-09')
      expect(calendar.anchor.value).toBe('2026-09')

      stop()
    })

    it('should page a month getter without writing it', () => {
      const { calendar, stop } = setup({ month: () => '2026-02', firstDayOfWeek: 0 })

      calendar.next()

      expect(calendar.anchor.value).toBe('2026-03')
      expect(calendar.focused.value.startsWith('2026-03')).toBe(true)

      stop()
    })

    it('should update selection without writing a readonly value', () => {
      using spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const model = computed(() => '2026-08-04' as CalendarValue)
      const { calendar, stop } = setup({ month: '2026-08', value: model })

      calendar.select('2026-08-12')
      calendar.unselect()

      expect(calendar.value.value).toBeUndefined()
      expect(model.value).toBe('2026-08-04')
      expect(spy).not.toHaveBeenCalled()

      stop()
    })

    it('should skip the value write when the day is already selected', () => {
      const model = counted<CalendarValue>('2026-08-12')
      const { calendar, stop } = setup({
        month: '2026-08',
        value: model.source,
        mandatory: true,
      })

      expect(model.writes()).toBe(0)

      calendar.select('2026-08-12')

      expect(model.writes()).toBe(0)
      expect(model.source.value).toBe('2026-08-12')

      calendar.select('2026-08-13')

      expect(model.writes()).toBe(1)
      expect(model.source.value).toBe('2026-08-13')

      stop()
    })
  })

  describe('navigation', () => {
    it('should ignore focus that is not a day', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      expect(calendar.focused.value).toBe('2026-08-04')

      calendar.focus('nope')
      calendar.focus('2026-02-31')

      expect(calendar.focused.value).toBe('2026-08-04')

      stop()
    })

    it('should treat Saturday and Sunday as the weekend when the adapter omits them', () => {
      const adapter = new V0PlainDateAdapter()

      ;(adapter as { weekendDays?: unknown }).weekendDays = undefined

      const { calendar, stop } = setup({ month: '2026-08', adapter, firstDayOfWeek: 0 })

      expect(cell(calendar, '2026-08-01').weekend).toBe(true)
      expect(cell(calendar, '2026-08-02').weekend).toBe(true)
      expect(cell(calendar, '2026-08-03').weekend).toBe(false)

      stop()
    })

    it('should clamp the visible month when min moves past it', async () => {
      const min = shallowRef<string | undefined>(undefined)
      const { calendar, stop } = setup({ month: '2026-02', min, firstDayOfWeek: 0 })

      expect(calendar.anchor.value).toBe('2026-02')

      min.value = '2026-06-15'
      await nextTick()

      expect(calendar.anchor.value).toBe('2026-06')
      expect(calendar.focused.value >= '2026-06-15').toBe(true)

      stop()
    })

    it('should pull focus when a wall moves inside the month', async () => {
      const min = shallowRef<string | undefined>(undefined)
      const { calendar, stop } = setup({ month: '2026-08', min })

      calendar.goto('2026-08-04')
      min.value = '2026-08-10'
      await nextTick()

      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-10')

      stop()
    })

    it('should let focus land on a disabled day and refuse selection', () => {
      const { calendar, stop } = setup({ month: '2026-08', disabled: true })
      const before = calendar.focused.value

      calendar.move('day', 1)

      expect(calendar.focused.value).not.toBe(before)
      expect(cell(calendar, calendar.focused.value).disabled).toBe(true)

      calendar.select(calendar.focused.value)

      expect(calendar.value.value).toBeUndefined()
      expect(calendar.anchor.value).toBe('2026-08')

      calendar.next()

      expect(calendar.anchor.value).toBe('2026-09')

      stop()
    })

    it('should page to today without selecting, then selectToday when allowed', () => {
      const { calendar, stop } = setup({ month: '2026-02' })

      calendar.today()

      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-04')
      expect(calendar.value.value).toBeUndefined()

      calendar.selectToday()

      expect(calendar.value.value).toBe('2026-08-04')

      stop()
    })

    it('should refuse selectToday when today is outside min', () => {
      const { calendar, stop } = setup({ month: '2026-02', min: '2026-08-10' })

      calendar.selectToday()

      expect(calendar.value.value).toBeUndefined()
      expect(calendar.focused.value).toBe('2026-08-10')

      stop()
    })

    it('should clamp a month ref that starts outside min', () => {
      const month = shallowRef('2026-01')
      const { calendar, stop } = setup({ month, min: '2026-06-01' })

      expect(month.value).toBe('2026-06')
      expect(calendar.anchor.value).toBe('2026-06')

      stop()
    })

    it('should write a month ref when paging', () => {
      const month = shallowRef('2026-02')
      const { calendar, stop } = setup({ month, firstDayOfWeek: 0 })

      calendar.next()

      expect(month.value).toBe('2026-03')
      expect(calendar.anchor.value).toBe('2026-03')

      stop()
    })

    it('should page without writing a readonly month', () => {
      const month = computed(() => '2026-02')
      const { calendar, stop } = setup({ month, firstDayOfWeek: 0 })

      calendar.next()

      expect(month.value).toBe('2026-02')
      expect(calendar.anchor.value).toBe('2026-03')

      stop()
    })

    it('should follow an external month and write a clamped month back', async () => {
      const month = shallowRef('2026-02')
      const { calendar, stop } = setup({ month, max: '2026-04-30', firstDayOfWeek: 0 })

      month.value = '2026-03'
      await nextTick()

      expect(month.value).toBe('2026-03')
      expect(calendar.anchor.value).toBe('2026-03')

      month.value = 'nope'
      await nextTick()

      expect(month.value).toBe('nope')
      expect(calendar.anchor.value).toBe('2026-03')

      month.value = '2026-08'
      await nextTick()

      expect(month.value).toBe('2026-04')
      expect(calendar.anchor.value).toBe('2026-04')
      expect(calendar.focused.value.startsWith('2026-04')).toBe(true)
      expect(calendar.isLast.value).toBe(true)

      stop()
    })

    it('should walk by week, month, and year and stop at the walls', () => {
      const bounded = setup({ month: '2026-08', min: '2026-08-10', max: '2026-08-20' })

      bounded.calendar.goto('2026-08-12')
      bounded.calendar.move('week', -1)

      expect(bounded.calendar.focused.value).toBe('2026-08-10')
      expect(bounded.calendar.anchor.value).toBe('2026-08')

      bounded.calendar.goto('2026-08-18')
      bounded.calendar.move('week', 1)

      expect(bounded.calendar.focused.value).toBe('2026-08-20')

      bounded.calendar.goto('2026-08-25')

      expect(bounded.calendar.focused.value).toBe('2026-08-20')

      bounded.stop()

      const open = setup({ month: '2026-08' })

      open.calendar.goto('2026-08-04')
      open.calendar.move('week', 1)

      expect(open.calendar.focused.value).toBe('2026-08-11')

      open.calendar.move('month', 1)

      expect(open.calendar.anchor.value).toBe('2026-09')
      expect(open.calendar.focused.value).toBe('2026-09-11')

      open.calendar.move('year', 1)

      expect(open.calendar.anchor.value).toBe('2027-09')
      expect(open.calendar.focused.value).toBe('2027-09-11')

      open.stop()
    })

    it('should report the next day without paging', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      calendar.focus('2026-08-31')

      expect(calendar.aim('day', 1)).toBe('2026-09-01')
      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-31')

      stop()
    })

    it('should match the day move would stop on', () => {
      const past = setup({ month: '2026-08', max: '2026-08-20' })

      past.calendar.focus('2026-08-25')

      expect(past.calendar.aim('day', 1)).toBe('2026-08-25')
      expect(past.calendar.focused.value).toBe('2026-08-25')
      expect(past.calendar.anchor.value).toBe('2026-08')

      past.stop()

      const inside = setup({ month: '2026-08', max: '2026-08-20' })

      inside.calendar.focus('2026-08-18')

      expect(inside.calendar.aim('day', 5)).toBe('2026-08-20')
      expect(inside.calendar.focused.value).toBe('2026-08-18')

      inside.stop()
    })

    it('should honor first and last, and ignore them when unbounded', () => {
      const bounded = setup({ month: '2026-08', min: '2026-06-01', max: '2026-10-31' })

      bounded.calendar.prev()

      expect(bounded.calendar.anchor.value).toBe('2026-07')
      expect(bounded.calendar.isFirst.value).toBe(false)
      expect(bounded.calendar.isLast.value).toBe(false)

      bounded.calendar.first()

      expect(bounded.calendar.anchor.value).toBe('2026-06')
      expect(bounded.calendar.isFirst.value).toBe(true)

      bounded.calendar.last()

      expect(bounded.calendar.anchor.value).toBe('2026-10')
      expect(bounded.calendar.isLast.value).toBe(true)

      bounded.stop()

      const open = setup({ month: '2026-08' })
      const anchor = open.calendar.anchor.value

      open.calendar.first()
      open.calendar.last()

      expect(open.calendar.anchor.value).toBe(anchor)

      open.stop()
    })

    it('should ignore a malformed goto and focus the first day of a month token', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      calendar.goto('nope')

      expect(calendar.anchor.value).toBe('2026-08')

      calendar.goto('2026-11')

      expect(calendar.anchor.value).toBe('2026-11')
      expect(calendar.focused.value).toBe('2026-11-01')

      stop()
    })

    it('should ignore a month outside 1 through 12', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      calendar.goto('2026-13')
      calendar.goto('2026-00')

      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-04')

      stop()

      const opened = setup({ month: '2026-13' })

      expect(opened.calendar.anchor.value).toBe('2026-08')
      expect(opened.calendar.focused.value).toBe('2026-08-04')

      opened.stop()
    })

    it('should ignore an impossible day', () => {
      const { calendar, stop } = setup({ month: '2026-02' })

      calendar.goto('2026-02-31')

      expect(calendar.anchor.value).toBe('2026-02')
      expect(calendar.focused.value).toBe('2026-02-01')
      expect(() => calendar.next()).not.toThrow()
      expect(calendar.anchor.value).toBe('2026-03')

      stop()
    })

    it('should ignore a min that is not a real day', () => {
      const { calendar, stop } = setup({ month: '2026-02', min: '2026-02-31' })

      expect(calendar.focused.value).toBe('2026-02-01')
      expect(cell(calendar, '2026-02-01').disabled).toBe(false)
      expect(() => calendar.next()).not.toThrow()

      stop()
    })

    it('should not pull a spill day back across min or max', () => {
      const high = setup({ month: '2026-08', max: '2026-08-31' })

      high.calendar.focus('2026-09-01')
      high.calendar.move('week', 1)
      high.calendar.move('day', 1)

      expect(high.calendar.focused.value).toBe('2026-09-01')
      expect(high.calendar.anchor.value).toBe('2026-08')

      high.calendar.focus('2026-08-20')
      high.calendar.move('week', 1)

      expect(high.calendar.focused.value).toBe('2026-08-27')

      high.stop()

      const low = setup({ month: '2026-08', min: '2026-08-01' })

      low.calendar.focus('2026-07-31')
      low.calendar.move('week', -1)

      expect(low.calendar.focused.value).toBe('2026-07-31')

      low.calendar.focus('2026-08-10')
      low.calendar.move('week', -1)

      expect(low.calendar.focused.value).toBe('2026-08-03')

      low.stop()
    })

    it('should keep a spill day when the next page is walled', () => {
      const high = setup({ month: '2026-08', max: '2026-08-31' })

      high.calendar.focus('2026-09-01')
      high.calendar.next()

      expect(high.calendar.anchor.value).toBe('2026-08')
      expect(high.calendar.focused.value).toBe('2026-09-01')

      high.stop()

      const low = setup({ month: '2026-08', min: '2026-08-01' })

      low.calendar.focus('2026-07-31')
      low.calendar.prev()

      expect(low.calendar.anchor.value).toBe('2026-08')
      expect(low.calendar.focused.value).toBe('2026-07-31')

      low.stop()
    })

    it('should store a reversed range in ascending order', () => {
      const value = shallowRef<CalendarValue>({ start: '2026-08-20', end: '2026-08-10' })
      const { calendar, stop } = setup({ mode: 'range', month: '2026-08', value })

      expect(calendar.value.value).toEqual({ start: '2026-08-10', end: '2026-08-20' })
      expect(value.value).toEqual({ start: '2026-08-10', end: '2026-08-20' })
      expect(cell(calendar, '2026-08-10').mark).toBe('start')
      expect(cell(calendar, '2026-08-20').mark).toBe('end')

      stop()
    })

    it('should stop paging at the first and last representable months', () => {
      const top = setup({ month: '9999-12', firstDayOfWeek: 0 })

      top.calendar.next()

      expect(top.calendar.anchor.value).toBe('9999-12')
      expect(top.calendar.isLast.value).toBe(true)
      expect(top.calendar.month.value.weeks.length).toBeGreaterThan(0)

      top.calendar.goto('9999-12-15')
      top.calendar.move('year', 1)

      expect(top.calendar.anchor.value).toBe('9999-12')
      expect(top.calendar.focused.value).toBe('9999-12-31')

      top.stop()

      const bottom = setup({ month: '0000-01', firstDayOfWeek: 0 })

      bottom.calendar.prev()

      expect(bottom.calendar.anchor.value).toBe('0000-01')
      expect(bottom.calendar.isFirst.value).toBe(true)
      expect(bottom.calendar.month.value.weeks.length).toBeGreaterThan(0)

      bottom.stop()
    })

    it('should stop a move on an expanded year', () => {
      const adapter = new ExpandedYearAdapter()
      const top = setup({ adapter, month: '9999-12', firstDayOfWeek: 0 })

      top.calendar.goto('9999-12-15')
      top.calendar.move('year', 1)

      expect(top.calendar.anchor.value).toBe('9999-12')
      expect(top.calendar.focused.value).toBe('9999-12-31')
      expect(top.calendar.month.value.weeks.length).toBeGreaterThan(0)

      top.stop()

      const bottom = setup({ adapter, month: '0000-01', firstDayOfWeek: 0 })

      bottom.calendar.goto('0000-01-15')
      bottom.calendar.move('year', -1)

      expect(bottom.calendar.anchor.value).toBe('0000-01')
      expect(bottom.calendar.focused.value).toBe('0000-01-01')
      expect(bottom.calendar.month.value.weeks.length).toBeGreaterThan(0)

      bottom.stop()
    })

    it('should not pull a spill day across the year rail', () => {
      const top = setup({ month: '9999-12', max: '9999-12-20' })

      top.calendar.focus('9999-12-31')
      top.calendar.move('year', 1)

      expect(top.calendar.focused.value).toBe('9999-12-31')
      expect(top.calendar.anchor.value).toBe('9999-12')

      top.stop()

      const bottom = setup({ month: '0000-01', min: '0000-01-10' })

      bottom.calendar.focus('0000-01-01')
      bottom.calendar.move('year', -1)

      expect(bottom.calendar.focused.value).toBe('0000-01-01')
      expect(bottom.calendar.anchor.value).toBe('0000-01')

      bottom.stop()
    })

    it('should stop a year move on min and max', () => {
      const top = setup({ month: '9999-06', max: '9999-06-20', firstDayOfWeek: 0 })

      top.calendar.goto('9999-06-15')
      top.calendar.move('year', 1)

      expect(top.calendar.anchor.value).toBe('9999-06')
      expect(top.calendar.focused.value).toBe('9999-06-20')

      top.stop()

      const bottom = setup({ month: '0000-06', min: '0000-06-10', firstDayOfWeek: 0 })

      bottom.calendar.goto('0000-06-15')
      bottom.calendar.move('year', -1)

      expect(bottom.calendar.anchor.value).toBe('0000-06')
      expect(bottom.calendar.focused.value).toBe('0000-06-10')

      bottom.stop()
    })

    it('should disable a spill day that is not a 4-digit day', () => {
      const top = setup({ month: '9999-12', max: '9999-12-31', firstDayOfWeek: 0 })
      const topCells = top.calendar.month.value.weeks.flat()

      expect(topCells.length % 7).toBe(0)
      expect(topCells.some(item => item.iso.startsWith('10000-'))).toBe(true)
      expect(cell(top.calendar, '9999-12-31').disabled).toBe(false)

      for (const item of topCells) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(item.iso)) continue

        expect(item.outside).toBe(true)
        expect(item.disabled).toBe(true)
        expect(item.selected).toBe(false)
      }

      top.stop()

      const bottom = setup({ month: '0000-01', min: '0000-01-01', firstDayOfWeek: 0 })
      const leading = bottom.calendar.month.value.weeks[0]![0]!

      expect(leading.iso.startsWith('-')).toBe(true)
      expect(leading.outside).toBe(true)
      expect(leading.disabled).toBe(true)
      expect(cell(bottom.calendar, '0000-01-01').disabled).toBe(false)
      expect(bottom.calendar.label.value).toBe('January 1')

      bottom.stop()
    })

    it('should pull the visible month back when max moves before it', async () => {
      const max = shallowRef<string | undefined>(undefined)
      const { calendar, stop } = setup({ month: '2026-08', max })

      max.value = '2026-03-10'
      await nextTick()

      expect(calendar.anchor.value).toBe('2026-03')
      expect(calendar.focused.value <= '2026-03-10').toBe(true)
      expect(calendar.isLast.value).toBe(true)

      stop()
    })

    it('should refuse a day that is not on the visible grid', () => {
      const { calendar, stop } = setup({ month: '2026-02', firstDayOfWeek: 0 })

      calendar.select('2026-04-01')

      expect(calendar.value.value).toBeUndefined()

      stop()
    })

    it('should open on today when the month is omitted', () => {
      const { calendar, stop } = setup()

      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-04')
      expect(calendar.weekdays.value[0]).toBe('S')
      expect(calendar.label.value).toContain('2026')

      stop()
    })

    it('should keep a month ref when the page stays inside its month', () => {
      const month = shallowRef('2026-08-04')
      const { calendar, stop } = setup({ month })

      calendar.goto('2026-08-20')

      expect(month.value).toBe('2026-08-04')
      expect(calendar.focused.value).toBe('2026-08-20')

      stop()
    })

    it('should use the first of the month when the shifted day overflows it', () => {
      const { calendar, stop } = setup({
        month: '2026-01',
        adapter: new OverflowMonthAdapter(),
      })

      calendar.goto('2026-01-31')
      calendar.step(1)

      expect(calendar.anchor.value).toBe('2026-02')
      expect(calendar.focused.value).toBe('2026-02-01')

      stop()
    })

    it('should leave focus when a new wall still contains it', async () => {
      const max = shallowRef('2026-08-28')
      const { calendar, stop } = setup({ month: '2026-08', max })

      calendar.goto('2026-08-10')
      max.value = '2026-08-20'
      await nextTick()

      expect(calendar.focused.value).toBe('2026-08-10')
      expect(calendar.anchor.value).toBe('2026-08')

      stop()
    })

    it('should follow a readonly month without writing it back', async () => {
      const external = shallowRef('2026-08')
      const month = computed(() => external.value)
      const { calendar, stop } = setup({ month })

      external.value = '2026-11'
      await nextTick()

      expect(calendar.anchor.value).toBe('2026-11')
      expect(month.value).toBe('2026-11')

      stop()
    })

    it('should mark days after max disabled', () => {
      const { calendar, stop } = setup({ month: '2026-08', max: '2026-08-02' })

      expect(calendar.focused.value).toBe('2026-08-02')
      expect(cell(calendar, '2026-08-03').disabled).toBe(true)
      expect(cell(calendar, '2026-08-01').disabled).toBe(false)

      calendar.select('2026-08-03')

      expect(calendar.value.value).toBeUndefined()

      stop()
    })
  })

  describe('timer', () => {
    it('should not schedule a midnight timer outside a scope', () => {
      const pending = vi.getTimerCount()

      createCalendar({ month: '2026-02' })

      expect(vi.getTimerCount()).toBe(pending)
    })

    it('should schedule a midnight timer inside a scope', () => {
      const pending = vi.getTimerCount()
      const { stop } = setup({ month: '2026-02' })

      expect(vi.getTimerCount()).toBeGreaterThan(pending)

      stop()
    })

    it('should roll today forward at midnight', () => {
      const { calendar, stop } = setup({ month: '2026-08' })

      expect(cell(calendar, '2026-08-04').today).toBe(true)

      vi.advanceTimersByTime(12 * 60 * 60 * 1000)

      expect(cell(calendar, '2026-08-04').today).toBe(false)
      expect(cell(calendar, '2026-08-05').today).toBe(true)

      stop()
    })

    it('should roll today when the current hour does not exist tomorrow', () => {
      vi.setSystemTime(new Date(2026, 2, 27, 23, 0, 0))

      const { calendar, stop } = setup({ month: '2026-03', adapter: new GapHourAdapter() })

      expect(cell(calendar, '2026-03-27').today).toBe(true)

      vi.advanceTimersByTime(60 * 60 * 1000)

      expect(cell(calendar, '2026-03-27').today).toBe(false)
      expect(cell(calendar, '2026-03-28').today).toBe(true)

      stop()
    })

    it('should roll today when the next midnight resolves behind the clock', () => {
      vi.setSystemTime(new Date(2000, 9, 4, 23, 30, 0, 0))

      const { calendar, stop } = setup({ month: '2000-10', adapter: new RepeatHourAdapter() })

      expect(cell(calendar, '2000-10-04').today).toBe(true)

      vi.advanceTimersByTime(30 * 60 * 1000)

      expect(cell(calendar, '2000-10-04').today).toBe(false)
      expect(cell(calendar, '2000-10-05').today).toBe(true)

      stop()
    })

    it('should roll today when the local date falls back before the next midnight', () => {
      vi.setSystemTime(new Date(2000, 9, 4, 23, 30, 0, 0))

      const { calendar, stop } = setup({ month: '2000-10', adapter: new FoldBackAdapter() })

      expect(cell(calendar, '2000-10-04').today).toBe(true)

      vi.advanceTimersByTime(30_000)

      expect(cell(calendar, '2000-10-04').today).toBe(false)
      expect(cell(calendar, '2000-10-03').today).toBe(true)

      stop()
    })

    it('should apply a locale outside a scope without scheduling a timer', () => {
      const pending = vi.getTimerCount()
      const calendar = createCalendar({ month: '2026-02', locale: 'fr-FR', firstDayOfWeek: 0 })

      expect(vi.getTimerCount()).toBe(pending)
      expect(calendar.weekdays.value[0]).toBe('D')
    })

    it('should fall back to 1970-01-01 when the adapter has no current date', () => {
      const { calendar, stop } = setup({ adapter: new NullDateAdapter() })

      expect(calendar.anchor.value).toBe('1970-01')
      expect(calendar.focused.value).toBe('1970-01-01')
      expect(cell(calendar, '1970-01-01').today).toBe(true)

      stop()
    })

    it('should keep the one-day wait when no next day appears', () => {
      const pending = vi.getTimerCount()
      const { calendar, stop } = setup({
        month: '2026-08',
        adapter: new StuckIsoAdapter(),
      })

      expect(vi.getTimerCount()).toBeGreaterThan(pending)
      expect(calendar.anchor.value).toBe('2026-08')

      stop()
    })

    it('should fall back when the next midnight is not ahead', () => {
      const pending = vi.getTimerCount()
      const { calendar, stop } = setup({
        month: '2026-08',
        adapter: new FrozenDayAdapter(),
      })

      expect(vi.getTimerCount()).toBeGreaterThan(pending)
      expect(calendar.anchor.value).toBe('2026-08')
      expect(calendar.focused.value).toBe('2026-08-04')

      stop()
    })
  })

  describe('installed date context', () => {
    it('should borrow the installed adapter, locale, and week start', () => {
      const adapter = new V0PlainDateAdapter('de-DE')
      const [, provideDate, context] = createDateContext({
        adapter,
        locale: 'de-DE',
        namespace: 'v0:date',
      })

      let calendar: CalendarContext | undefined

      const Child = defineComponent({
        setup () {
          calendar = createCalendar({ month: '2026-02' })
        },
        template: '<span />',
      })

      const Parent = defineComponent({
        components: { Child },
        setup () {
          provideDate(context)
        },
        template: '<Child />',
      })

      const wrapper = mount(Parent)

      expect(calendar!.month.value.weeks[0]![0]!.iso).toBe('2026-01-26')
      expect(calendar!.weekdays.value[0]).toBe('M')
      expect(calendar!.label.value).toContain('Februar')
      expect(adapter.firstDayOfWeek).toBe(1)

      wrapper.unmount()
    })

    it('should build its own adapter when nothing is installed', () => {
      let calendar: CalendarContext | undefined

      const Child = defineComponent({
        setup () {
          calendar = createCalendar({ month: '2026-02', firstDayOfWeek: 0 })
        },
        template: '<span />',
      })

      const wrapper = mount(Child)

      expect(calendar!.month.value.weeks).toHaveLength(4)
      expect(calendar!.month.value.weeks[0]![0]!.iso).toBe('2026-02-01')
      expect(calendar!.weekdays.value[0]).toBe('S')

      wrapper.unmount()
    })

    it('should use the adapter locale when the installed locale is unset', () => {
      const adapter = new V0PlainDateAdapter('fr-FR')
      let calendar: CalendarContext | undefined

      const Child = defineComponent({
        setup () {
          calendar = createCalendar({ month: '2026-02' })
        },
        template: '<span />',
      })

      const Parent = defineComponent({
        components: { Child },
        setup () {
          provideContext('v0:date', {
            adapter,
            locale: shallowRef<string | undefined>(undefined),
            firstDayOfWeek: shallowRef(0),
          })
        },
        template: '<Child />',
      })

      const wrapper = mount(Parent)

      expect(calendar!.month.value.weeks[0]![0]!.iso).toBe('2026-02-01')
      expect(calendar!.weekdays.value[0]).toBe('D')
      expect(adapter.firstDayOfWeek).toBe(1)

      wrapper.unmount()
    })
  })
})
