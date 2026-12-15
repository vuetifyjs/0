import { describe, it, expect, beforeEach, vi } from 'vitest'

// Adapters
import { V0PlainDateAdapter } from './adapters/plain'
import { Temporal, V0DateAdapter } from './adapters/v0'

import { deriveWeekInfo } from './weekinfo'

import { createDate, createDateContext, createDatePlugin, useDate } from './index'

// Utilities
import { isV0Error, V0Error } from '#v0/utilities'

describe('createDate', () => {
  describe('v0DateAdapter', () => {
    let adapter: V0DateAdapter

    beforeEach(() => {
      adapter = new V0DateAdapter('en-US')
    })

    describe('construction and conversion', () => {
      it('should create date from null (returns now)', () => {
        const date = adapter.date()

        expect(date).toBeDefined()
        expect(date).not.toBeNull()
      })

      it('should create date from PlainDateTime', () => {
        const input = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const date = adapter.date(input)

        expect(date).toBe(input)
      })

      it('should create date from PlainDate', () => {
        const input = Temporal.PlainDate.from('2024-06-15')
        const date = adapter.date(input)

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(6)
        expect(date!.day).toBe(15)
      })

      it('should create date from ZonedDateTime', () => {
        const input = Temporal.ZonedDateTime.from('2024-06-15T10:30:00[America/New_York]')
        const date = adapter.date(input)

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(6)
        expect(date!.day).toBe(15)
        expect(date!.hour).toBe(10)
        expect(date!.minute).toBe(30)
      })

      it('should validate ZonedDateTime as valid', () => {
        const zoned = Temporal.ZonedDateTime.from('2024-06-15T10:30:00[UTC]')

        expect(adapter.isValid(zoned)).toBe(true)
      })

      it('should create date from JavaScript Date', () => {
        const jsDate = new Date(2024, 5, 15, 10, 30, 0) // June 15, 2024
        const date = adapter.date(jsDate)

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(6)
        expect(date!.day).toBe(15)
        expect(date!.hour).toBe(10)
        expect(date!.minute).toBe(30)
      })

      it('should create date from ISO string', () => {
        const date = adapter.date('2024-06-15T10:30:00')

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(6)
        expect(date!.day).toBe(15)
      })

      it('should create date from timestamp', () => {
        const timestamp = new Date(2024, 5, 15, 10, 30, 0).getTime()
        const date = adapter.date(timestamp)

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(6)
        expect(date!.day).toBe(15)
      })

      it('should return null for invalid input', () => {
        const date = adapter.date('invalid-date')

        expect(date).toBeNull()
      })

      it('should create Feb 29 in leap year', () => {
        const date = adapter.date('2024-02-29T10:30:00')

        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
        expect(date!.month).toBe(2)
        expect(date!.day).toBe(29)
      })

      it('should return null for Feb 29 in non-leap year', () => {
        const date = adapter.date('2023-02-29T10:30:00')

        expect(date).toBeNull()
      })

      it('should convert to JavaScript Date', () => {
        const temporal = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const jsDate = adapter.toJsDate(temporal)

        expect(jsDate).toBeInstanceOf(Date)
        expect(jsDate.getFullYear()).toBe(2024)
        expect(jsDate.getMonth()).toBe(5) // 0-indexed
        expect(jsDate.getDate()).toBe(15)
      })

      it('should parse ISO string', () => {
        const date = adapter.parseISO('2024-06-15T10:30:00')

        expect(date.year).toBe(2024)
        expect(date.month).toBe(6)
        expect(date.day).toBe(15)
      })

      it('should parse date-only ISO string', () => {
        const date = adapter.parseISO('2024-06-15')

        expect(date.year).toBe(2024)
        expect(date.month).toBe(6)
        expect(date.day).toBe(15)
        expect(date.hour).toBe(0)
      })

      it('should convert to ISO string', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const iso = adapter.toISO(date)

        expect(iso).toBe('2024-06-15')
      })

      it('should validate dates', () => {
        expect(adapter.isValid(Temporal.PlainDateTime.from('2024-06-15T10:30:00'))).toBe(true)
        expect(adapter.isValid(Temporal.PlainDate.from('2024-06-15'))).toBe(true)
        expect(adapter.isValid(new Date())).toBe(true)
        expect(adapter.isValid('2024-06-15')).toBe(true)
        expect(adapter.isValid(null)).toBe(false)
        expect(adapter.isValid('invalid')).toBe(false)
      })
    })

    describe('formatting', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:45')

      it('should format with preset formats', () => {
        const year = adapter.format(testDate, 'year')

        expect(year).toBe('2024')
      })

      it('should format dayOfMonth', () => {
        const day = adapter.format(testDate, 'dayOfMonth')

        expect(day).toBe('15')
      })

      it('should format with locale', () => {
        const frAdapter = new V0DateAdapter('fr-FR')
        const month = frAdapter.format(testDate, 'month')

        expect(month.toLowerCase()).toContain('juin')
      })

      it('should handle invalid locale gracefully', () => {
        // Intl.DateTimeFormat falls back to default locale for invalid codes
        const invalidAdapter = new V0DateAdapter('invalid-XX')
        const date = invalidAdapter.date('2024-06-15T10:30:00')!

        // Should not throw, Intl falls back gracefully
        expect(() => invalidAdapter.format(date, 'fullDate')).not.toThrow()
        expect(invalidAdapter.format(date, 'year')).toBe('2024')
      })
    })

    describe('navigation - start/end boundaries', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:45')

      it('should get start of day', () => {
        const start = adapter.startOfDay(testDate)

        expect(start.hour).toBe(0)
        expect(start.minute).toBe(0)
        expect(start.second).toBe(0)
        expect(start.day).toBe(15)
      })

      it('should get end of day', () => {
        const end = adapter.endOfDay(testDate)

        expect(end.hour).toBe(23)
        expect(end.minute).toBe(59)
        expect(end.second).toBe(59)
        expect(end.day).toBe(15)
      })

      it('should get start of week (Sunday first)', () => {
        // June 15, 2024 is a Saturday
        const start = adapter.startOfWeek(testDate)

        expect(start.day).toBe(9) // Sunday, June 9
        expect(start.hour).toBe(0)
      })

      it('should get start of week (Monday first)', () => {
        // June 15, 2024 is a Saturday
        adapter.firstDayOfWeek = 1
        const start = adapter.startOfWeek(testDate)

        expect(start.day).toBe(10) // Monday, June 10
        adapter.firstDayOfWeek = 0
      })

      it('should get end of week', () => {
        const end = adapter.endOfWeek(testDate)

        expect(end.day).toBe(15) // Saturday, June 15
        expect(end.hour).toBe(23)
      })

      it('should get start of month', () => {
        const start = adapter.startOfMonth(testDate)

        expect(start.day).toBe(1)
        expect(start.month).toBe(6)
        expect(start.hour).toBe(0)
      })

      it('should get end of month', () => {
        const end = adapter.endOfMonth(testDate)

        expect(end.day).toBe(30) // June has 30 days
        expect(end.month).toBe(6)
        expect(end.hour).toBe(23)
      })

      it('should get start of year', () => {
        const start = adapter.startOfYear(testDate)

        expect(start.month).toBe(1)
        expect(start.day).toBe(1)
        expect(start.year).toBe(2024)
      })

      it('should get end of year', () => {
        const end = adapter.endOfYear(testDate)

        expect(end.month).toBe(12)
        expect(end.day).toBe(31)
        expect(end.year).toBe(2024)
      })
    })

    describe('arithmetic', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

      it('should add minutes', () => {
        const result = adapter.addMinutes(testDate, 15)

        expect(result.minute).toBe(45)
      })

      it('should add hours', () => {
        const result = adapter.addHours(testDate, 2)

        expect(result.hour).toBe(12)
      })

      it('should add days', () => {
        const result = adapter.addDays(testDate, 5)

        expect(result.day).toBe(20)
      })

      it('should add weeks', () => {
        const result = adapter.addWeeks(testDate, 1)

        expect(result.day).toBe(22)
      })

      it('should add months', () => {
        const result = adapter.addMonths(testDate, 2)

        expect(result.month).toBe(8) // August
      })

      it('should keep days when adding months', () => {
        const result1 = adapter.addMonths(testDate, -1)

        expect(result1.month).toBe(5) // May
        expect(result1.day).toBe(15)

        const result2 = adapter.addMonths(adapter.parseISO('2024-01-31'), 1)

        expect(result2.month).toBe(2) // February
        expect(result2.day).toBe(29)

        const result3 = adapter.addMonths(result2, 1)

        expect(result3.month).toBe(3) // March
        expect(result3.day).toBe(29)
      })

      it('should handle negative amounts', () => {
        const result = adapter.addDays(testDate, -5)

        expect(result.day).toBe(10)
      })
    })

    describe('comparison', () => {
      const dateA = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
      const dateB = Temporal.PlainDateTime.from('2024-06-15T14:00:00')
      const dateC = Temporal.PlainDateTime.from('2024-06-20T10:30:00')

      it('should check isAfter', () => {
        expect(adapter.isAfter(dateB, dateA)).toBe(true)
        expect(adapter.isAfter(dateA, dateB)).toBe(false)
      })

      it('should check isAfterDay', () => {
        expect(adapter.isAfterDay(dateC, dateA)).toBe(true)
        expect(adapter.isAfterDay(dateB, dateA)).toBe(false) // same day
      })

      it('should check isBefore', () => {
        expect(adapter.isBefore(dateA, dateB)).toBe(true)
        expect(adapter.isBefore(dateB, dateA)).toBe(false)
      })

      it('should check isEqual', () => {
        const dateACopy = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        expect(adapter.isEqual(dateA, dateACopy)).toBe(true)
        expect(adapter.isEqual(dateA, dateB)).toBe(false)
      })

      it('should check isSameDay', () => {
        expect(adapter.isSameDay(dateA, dateB)).toBe(true)
        expect(adapter.isSameDay(dateA, dateC)).toBe(false)
      })

      it('should check isSameMonth', () => {
        expect(adapter.isSameMonth(dateA, dateC)).toBe(true)

        const july = Temporal.PlainDateTime.from('2024-07-15T10:30:00')

        expect(adapter.isSameMonth(dateA, july)).toBe(false)
      })

      it('should check isSameYear', () => {
        expect(adapter.isSameYear(dateA, dateC)).toBe(true)

        const nextYear = Temporal.PlainDateTime.from('2025-06-15T10:30:00')

        expect(adapter.isSameYear(dateA, nextYear)).toBe(false)
      })

      it('should check isWithinRange', () => {
        const start = Temporal.PlainDateTime.from('2024-06-10T00:00:00')
        const end = Temporal.PlainDateTime.from('2024-06-20T23:59:59')

        expect(adapter.isWithinRange(dateA, [start, end])).toBe(true)

        const outside = Temporal.PlainDateTime.from('2024-07-01T10:00:00')

        expect(adapter.isWithinRange(outside, [start, end])).toBe(false)
      })
    })

    describe('getters and setters', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:45')

      it('should get year', () => {
        expect(adapter.getYear(testDate)).toBe(2024)
      })

      it('should get month (0-indexed)', () => {
        expect(adapter.getMonth(testDate)).toBe(5) // 0-indexed
      })

      it('should get date', () => {
        expect(adapter.getDate(testDate)).toBe(15)
      })

      it('should get hours', () => {
        expect(adapter.getHours(testDate)).toBe(10)
      })

      it('should get minutes', () => {
        expect(adapter.getMinutes(testDate)).toBe(30)
      })

      it('should set year (immutable)', () => {
        const result = adapter.setYear(testDate, 2025)

        expect(result.year).toBe(2025)
        expect(testDate.year).toBe(2024) // original unchanged
      })

      it('should set month (0-indexed input)', () => {
        const result = adapter.setMonth(testDate, 0) // January

        expect(result.month).toBe(1)
      })

      it('should set date', () => {
        const result = adapter.setDate(testDate, 20)

        expect(result.day).toBe(20)
      })

      it('should set hours', () => {
        const result = adapter.setHours(testDate, 14)

        expect(result.hour).toBe(14)
      })

      it('should set minutes', () => {
        const result = adapter.setMinutes(testDate, 45)

        expect(result.minute).toBe(45)
      })
    })

    describe('week utilities', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

      it('should get weekdays', () => {
        const weekdays = adapter.getWeekdays('short')

        expect(weekdays).toHaveLength(7)
        expect(weekdays[0]).toBe('Sun')
        expect(weekdays[6]).toBe('Sat')
      })

      it('should get weekdays with Monday first', () => {
        adapter.firstDayOfWeek = 1
        const weekdays = adapter.getWeekdays('short')

        expect(weekdays[0]).toBe('Mon')
        expect(weekdays[6]).toBe('Sun')
        adapter.firstDayOfWeek = 0
      })

      it('should get week array', () => {
        const weeks = adapter.getWeekArray(testDate)

        expect(weeks.length).toBeGreaterThanOrEqual(4)
        expect(weeks.length).toBeLessThanOrEqual(6)

        for (const week of weeks) {
          expect(week).toHaveLength(7)
        }
      })

      it('should pad to 6 weeks with fixedWeeks', () => {
        // Feb 2026 starts on a Sunday and has 28 days - exactly 4 natural rows
        const february = adapter.date('2026-02-15T12:00:00')!
        expect(adapter.getWeekArray(february)).toHaveLength(4)

        const fixed = adapter.getWeekArray(february, true)
        expect(fixed).toHaveLength(6)
        for (const week of fixed) {
          expect(week).toHaveLength(7)
        }
        // Padding continues day-by-day into the next month
        expect(fixed[4]![0]!.month).toBe(3)
        expect(fixed[4]![0]!.day).toBe(1)
        expect(fixed[5]![6]!.day).toBe(14)

        // A natural 5-row month pads by one week
        const june = adapter.date('2026-06-15T12:00:00')!
        expect(adapter.getWeekArray(june)).toHaveLength(5)
        expect(adapter.getWeekArray(june, true)).toHaveLength(6)
      })

      it('should pad to 6 weeks with fixedWeeks under a Monday week start', () => {
        const a = new V0DateAdapter()
        a.firstDayOfWeek = 1
        // Feb 2026 spans 5 rows Monday-start (vs 4 Sunday-start)
        const february = a.date('2026-02-15T12:00:00')!
        expect(a.getWeekArray(february)).toHaveLength(5)

        const fixed = a.getWeekArray(february, true)
        expect(fixed).toHaveLength(6)
        // Continuity: padding continues day-by-day from the last natural cell
        const flat = fixed.flat()
        for (let index = 1; index < flat.length; index++) {
          expect(a.getDiff(flat[index]!, flat[index - 1]!, 'days')).toBe(1)
        }
      })

      it('should leave natural 6-week months unchanged with fixedWeeks', () => {
        // Aug 2026 (Sunday start) spans 6 rows naturally
        const august = adapter.date('2026-08-15T12:00:00')!
        const natural = adapter.getWeekArray(august)
        expect(natural).toHaveLength(6)
        expect(adapter.getWeekArray(august, true)).toEqual(natural)
      })

      it.each([
        ['2025-01-07T23:30:00', '2025-01-07T10:00:00', 0],
        ['2025-01-08T09:30:00', '2025-01-07T10:00:00', 0],
        ['2025-01-08T10:00:00', '2025-01-07T10:00:00', 1],
        ['2025-01-08T10:00:00', '2025-01-07T10:00:00', 1],
        ['2025-01-09T09:59:59', '2025-01-07T10:00:00', 1],
        ['2025-01-09T10:00:00', '2025-01-07T10:00:00', 2],
        ['2025-01-09T10:00:01', '2025-01-07T10:00:00', 2],
        // cross a week
        ['2025-01-19T10:00:00', '2025-01-07T10:00:00', 12],
        // cross more weeks
        ['2025-03-07T10:00:00', '2025-01-07T10:00:00', 59],
        // negative
        ['2025-01-07T10:00:00', '2025-01-08T09:30:00', 0],
        ['2025-01-07T10:00:00', '2025-01-09T09:59:59', -1],
        ['2025-01-07T10:00:00', '2025-01-09T10:00:00', -2],
        ['2025-01-07T10:00:00', '2025-01-09T10:00:01', -2],
      ] as const)('should get diff in days for (%s ~ %s)', (to, from, result) => {
        expect(
          adapter.getDiff(
            adapter.parseISO(to),
            adapter.parseISO(from),
            'days',
          ),
        )
          .toBe(result)
      })

      it.each([
        ['2025-01-07T10:30:00', '2025-01-07T10:00:00', 0],
        ['2025-01-07T10:59:59', '2025-01-07T10:00:00', 0],
        ['2025-01-07T11:00:00', '2025-01-07T10:00:00', 1],
        ['2025-01-07T11:59:59', '2025-01-07T10:00:00', 1],
        ['2025-01-07T12:00:00', '2025-01-07T10:00:00', 2],
        ['2025-01-07T12:00:01', '2025-01-07T10:00:00', 2],
        // cross a day
        ['2025-01-08T12:00:00', '2025-01-07T10:00:00', 26],
        // cross more days
        ['2025-02-13T21:00:00', '2025-01-07T10:00:00', 899],
        // symmetry
        ['2025-01-07T10:00:00', '2025-01-07T10:30:00', 0], //
        ['2025-01-07T10:00:00', '2025-01-07T10:59:59', 0], //
        ['2025-01-07T10:00:00', '2025-01-07T11:00:00', -1],
        ['2025-01-07T10:00:00', '2025-01-07T11:59:59', -1], //
        ['2025-01-07T10:00:00', '2025-01-07T12:00:00', -2],
        ['2025-01-07T10:00:00', '2025-01-07T12:00:01', -2],
      ] as const)('should get diff in hours for (%s ~ %s)', (to, from, result) => {
        expect(
          adapter.getDiff(
            adapter.parseISO(to),
            adapter.parseISO(from),
            'hours',
          ),
        )
          .toBe(result)
      })

      it('should get diff in minutes', () => {
        const dateA = Temporal.PlainDateTime.from('2024-06-15T10:45:00')
        const dateB = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const diff = adapter.getDiff(dateA, dateB, 'minutes')

        expect(diff).toBe(45)
      })

      it('should get diff in seconds', () => {
        const dateA = Temporal.PlainDateTime.from('2024-06-15T10:00:30')
        const dateB = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const diff = adapter.getDiff(dateA, dateB, 'seconds')

        expect(diff).toBe(30)
      })

      it.each([
        ['2025-01-11', '2025-01-07', 0],
        ['2025-01-20', '2025-01-07', 1],
        ['2025-01-20', '2025-01-07', 1],
        ['2025-01-21', '2025-01-07', 2],
        ['2025-01-22', '2025-01-07', 2],
        // cross a year
        ['2025-06-15', '2024-09-15', 39],
        // cross more years
        ['2026-01-20', '2024-01-20', 104],
        // symmetry
        ['2025-01-07', '2025-01-08', 0],
        ['2025-01-07', '2025-01-20', -1],
        ['2025-01-07', '2025-01-21', -2],
        ['2025-01-07', '2025-01-22', -2],
      ] as const)('should get diff in weeks for (%s ~ %s)', (to, from, result) => {
        expect(
          adapter.getDiff(
            adapter.parseISO(to),
            adapter.parseISO(from),
            'weeks',
          ),
        )
          .toBe(result)
      })

      it.each([
        ['2024-01-25', '2024-01-05', 0],
        ['2024-02-29', '2024-02-01', 0],
        ['2024-03-01', '2024-02-01', 1],
        ['2025-03-31', '2025-02-01', 1],
        ['2025-04-01', '2025-02-01', 2],
        ['2025-04-30', '2025-02-01', 2],
        // cross a year
        ['2025-06-15', '2024-09-15', 9],
        // cross more years
        ['2025-06-15', '2023-09-15', 21],
        // symmetry
        ['2024-01-05', '2024-01-06', 0],
        ['2025-02-01', '2025-03-31', -1],
        ['2025-02-01', '2025-04-01', -2],
        ['2025-02-01', '2025-04-30', -2],
      ] as const)('should get diff in months for (%s ~ %s)', (to, from, result) => {
        expect(
          adapter.getDiff(
            adapter.parseISO(to),
            adapter.parseISO(from),
            'months',
          ),
        )
          .toBe(result)
      })

      it('should get diff in years', () => {
        const dateA = Temporal.PlainDateTime.from('2026-06-15T10:00:00')
        const dateB = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const diff = adapter.getDiff(dateA, dateB, 'years')

        expect(diff).toBe(2)
      })

      it('should default to days when unit not specified', () => {
        const dateA = Temporal.PlainDateTime.from('2024-06-20T10:00:00')
        const dateB = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const diff = adapter.getDiff(dateA, dateB)

        expect(diff).toBe(5)
      })

      it('should accept string date for comparing parameter', () => {
        const dateA = Temporal.PlainDateTime.from('2024-06-20T10:00:00')
        const diff = adapter.getDiff(dateA, '2024-06-15T10:00:00', 'days')

        expect(diff).toBe(5)
      })

      it('should return 0 for invalid string comparing parameter', () => {
        const dateA = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const diff = adapter.getDiff(dateA, 'invalid-date', 'days')

        expect(diff).toBe(0)
      })

      it('should respect firstDayOfWeek property in getWeek', () => {
        const jan5 = Temporal.PlainDateTime.from('2025-01-05T10:00:00')

        expect(adapter.getWeek(jan5)).toBe(2)
        adapter.firstDayOfWeek = 1
        expect(adapter.getWeek(jan5)).toBe(1)
        adapter.firstDayOfWeek = 0
      })

      it('should return correct week for mid-year date', () => {
        expect(adapter.getWeek(adapter.parseISO('2024-06-15'))).toBe(24)
      })

      it('should handle year boundary weeks', () => {
        expect(adapter.getWeek(adapter.parseISO('2024-12-28'))).toBe(52)
        expect(adapter.getWeek(adapter.parseISO('2024-12-29'))).toBe(1)
        expect(adapter.getWeek(adapter.parseISO('2024-12-31'))).toBe(1)
        expect(adapter.getWeek(adapter.parseISO('2025-01-01'))).toBe(1)
        expect(adapter.getWeek(adapter.parseISO('2025-01-04'))).toBe(1)
        expect(adapter.getWeek(adapter.parseISO('2025-01-05'))).toBe(2)
      })

      it('should handle year boundary weeks with non-US settings', () => {
        adapter.firstDayOfWeek = 1
        expect(adapter.getWeek(adapter.parseISO('2026-12-27'), 4)).toBe(52)
        expect(adapter.getWeek(adapter.parseISO('2026-12-28'), 4)).toBe(53)
        expect(adapter.getWeek(adapter.parseISO('2026-12-31'), 4)).toBe(53)
        expect(adapter.getWeek(adapter.parseISO('2027-01-01'), 4)).toBe(53)
        expect(adapter.getWeek(adapter.parseISO('2027-01-03'), 4)).toBe(53)
        expect(adapter.getWeek(adapter.parseISO('2027-01-04'), 4)).toBe(1)
        adapter.firstDayOfWeek = 0
      })

      it('should correctly calculate when year starts with a full week', () => {
        const adapter1 = new V0DateAdapter('en-US')
        expect(adapter1.getWeek(adapter1.parseISO('2022-12-25'))).toBe(53)
        expect(adapter1.getWeek(adapter1.parseISO('2022-12-31'))).toBe(53)
        expect(adapter1.getWeek(adapter1.parseISO('2023-01-01'))).toBe(1)
        expect(adapter1.getWeek(adapter1.parseISO('2023-01-07'))).toBe(1)

        const adapter2 = new V0DateAdapter('pt-PT')
        expect(adapter2.getWeek(adapter2.parseISO('2022-12-25'), 4)).toBe(52)
        expect(adapter2.getWeek(adapter2.parseISO('2022-12-31'), 4)).toBe(52)
        expect(adapter2.getWeek(adapter2.parseISO('2023-01-01'), 4)).toBe(1)
        expect(adapter2.getWeek(adapter2.parseISO('2023-01-07'), 4)).toBe(1)
      })

      it('should adjust fallback to week start from locale', () => {
        const adapter1 = new V0DateAdapter('en-US')
        expect(adapter1.getWeek(adapter1.parseISO('2025-01-04'))).toBe(1)
        expect(adapter1.getWeek(adapter1.parseISO('2025-01-05'))).toBe(2)

        const adapter2 = new V0DateAdapter('fr-FR')
        adapter2.firstDayOfWeek = 1
        expect(adapter2.getWeek(adapter2.parseISO('2025-01-05'), 4)).toBe(1)
        expect(adapter2.getWeek(adapter2.parseISO('2025-01-06'), 4)).toBe(2)
      })
    })

    describe('week numbers with first-day-of-week', () => {
      it('should calculate weeks correctly when adapting for UK', () => {
        const adapter1 = new V0DateAdapter('en-US')
        expect(adapter1.getWeek(adapter1.parseISO('2025-03-16'))).toBe(12)
        adapter1.firstDayOfWeek = 1
        expect(adapter1.getWeek(adapter1.parseISO('2025-03-16'), 4)).toBe(11)

        const adapter2 = new V0DateAdapter('en-GB')
        adapter2.firstDayOfWeek = 1
        expect(adapter2.getWeek(adapter2.parseISO('2025-03-16'), 4)).toBe(11)
      })
    })

    describe('firstDayOfWeek property', () => {
      it('should default firstDayOfWeek to 0', () => {
        const fresh = new V0DateAdapter()
        expect(fresh.firstDayOfWeek).toBe(0)
      })

      it('should use firstDayOfWeek property in all week methods', () => {
        const a = new V0DateAdapter()
        const date = a.date('2024-06-15T10:00:00')! // Saturday

        // Default (Sunday start)
        expect(a.startOfWeek(date).day).toBe(9) // Sunday Jun 9
        expect(a.endOfWeek(date).day).toBe(15) // Saturday Jun 15
        expect(a.getWeekdays('short')[0]).toBe('Sun')

        // Switch to Monday start
        a.firstDayOfWeek = 1
        expect(a.startOfWeek(date).day).toBe(10) // Monday Jun 10
        expect(a.endOfWeek(date).day).toBe(16) // Sunday Jun 16
        expect(a.getWeekdays('short')[0]).toBe('Mon')

        a.firstDayOfWeek = 0
      })

      it('should accept format as first param after signature change', () => {
        const days = adapter.getWeekdays('narrow')
        expect(days).toHaveLength(7)
        expect(typeof days[0]).toBe('string')
      })

      it('should not generate extra weeks with Monday start', () => {
        // March 2024 ends on Sunday — with Mon-Sun weeks, the grid
        // should be 5 weeks (Feb 26 – Mar 31), not 6.
        adapter.firstDayOfWeek = 1
        const march2024 = adapter.date('2024-03-15T12:00:00')!
        const weeks = adapter.getWeekArray(march2024)

        // First day should be Monday Feb 26
        expect(weeks[0]![0]!.month).toBe(2)
        expect(weeks[0]![0]!.day).toBe(26)

        // Last day should be Sunday Mar 31
        const lastWeek = weeks.at(-1)!
        const lastDay = lastWeek.at(-1)!
        expect(lastDay.month).toBe(3)
        expect(lastDay.day).toBe(31)

        expect(weeks).toHaveLength(5)
        adapter.firstDayOfWeek = 0
      })
    })

    describe('week info derivation', () => {
      // Table-authoritative: CLDR data baked into weekinfo.ts decides on every
      // runtime, so these cases hold identically on Chromium, Firefox, and Node.
      it('should derive the week start from CLDR data for region-bearing tags', () => {
        expect(deriveWeekInfo('de-DE').firstDay).toBe(1)
        expect(deriveWeekInfo('en-GB').firstDay).toBe(1)
        expect(deriveWeekInfo('en-US').firstDay).toBe(0)
        expect(deriveWeekInfo('ja-JP').firstDay).toBe(0)
        expect(deriveWeekInfo('ar-EG').firstDay).toBe(6)
        expect(deriveWeekInfo('dv-MV').firstDay).toBe(5)
        // Post-2022 CLDR: AE, AR, AU, CN are Monday-start; IS is Sunday
        expect(deriveWeekInfo('ar-AE').firstDay).toBe(1)
        expect(deriveWeekInfo('en-AU').firstDay).toBe(1)
        expect(deriveWeekInfo('zh-CN').firstDay).toBe(1)
        expect(deriveWeekInfo('is-IS').firstDay).toBe(0)
      })

      it('should resolve bare and partial tags to their likely region', () => {
        expect(deriveWeekInfo('de').firstDay).toBe(1)
        expect(deriveWeekInfo('ja').firstDay).toBe(0)
        expect(deriveWeekInfo('ar').firstDay).toBe(6) // ICU likely region: EG
        expect(deriveWeekInfo('pt').firstDay).toBe(0) // BR
        expect(deriveWeekInfo('zh-Hant').firstDay).toBe(0) // TW
        // World region and no-likely-region languages use the Monday default
        expect(deriveWeekInfo('en-001').firstDay).toBe(1)
        expect(deriveWeekInfo('eo').firstDay).toBe(1)
        // Language tails are never misread as regions ('custom' must not hit OM)
        expect(deriveWeekInfo('custom').firstDay).toBe(1)
      })

      it('should honor an explicit -u-fw- keyword over the region table', () => {
        expect(deriveWeekInfo('en-US-u-fw-mon').firstDay).toBe(1)
        expect(deriveWeekInfo('de-DE-u-fw-sun').firstDay).toBe(0)
        expect(deriveWeekInfo('en-US-u-fw-wed').firstDay).toBe(3)
        expect(deriveWeekInfo('en-US-u-fw-sat-ca-gregory').firstDay).toBe(6)
      })

      it('should use the Monday world default for unparseable locales', () => {
        // 'root' and '' both throw in the Intl.Locale constructor
        expect(deriveWeekInfo('root')).toEqual({ firstDay: 1, minimalDays: 1, weekend: [0, 6] })
        expect(deriveWeekInfo('')).toEqual({ firstDay: 1, minimalDays: 1, weekend: [0, 6] })
      })

      it('should derive weekend days from CLDR data', () => {
        expect(deriveWeekInfo('en-US').weekend).toEqual([0, 6])
        expect(deriveWeekInfo('de-DE').weekend).toEqual([0, 6])
        expect(deriveWeekInfo('ar-EG').weekend).toEqual([5, 6])
        expect(deriveWeekInfo('fa-IR').weekend).toEqual([5])
        expect(deriveWeekInfo('ps-AF').weekend).toEqual([4, 5])
        expect(deriveWeekInfo('en-IN').weekend).toEqual([0])
        expect(deriveWeekInfo('en-UG').weekend).toEqual([0])
        expect(deriveWeekInfo('ar-DJ').weekend).toEqual([0, 6])
        expect(deriveWeekInfo('he-IL').weekend).toEqual([5, 6])
        // Week-start keyword does not move the weekend
        expect(deriveWeekInfo('en-US-u-fw-mon').weekend).toEqual([0, 6])
        expect(new V0PlainDateAdapter('ar-EG').weekendDays()).toEqual([5, 6])
        expect(new V0PlainDateAdapter('en-US').weekendDays('fa-IR')).toEqual([5])
      })

      it('should parse the region from the tag when Intl.Locale is unavailable', () => {
        const { Locale } = Intl
        vi.stubGlobal('Intl', {
          ...Intl,
          Locale: class {
            constructor () {
              throw new TypeError('Intl.Locale is not a constructor')
            }
          },
        })
        try {
          expect(deriveWeekInfo('de-DE').firstDay).toBe(1)
          expect(deriveWeekInfo('en-US').firstDay).toBe(0)
          expect(deriveWeekInfo('zh-Hant-TW')).toEqual({ firstDay: 0, minimalDays: 1, weekend: [0, 6] })
          expect(deriveWeekInfo('en-001').firstDay).toBe(1)
          // Bare tags cannot maximize without Intl - world default applies
          expect(deriveWeekInfo('de').firstDay).toBe(1)
        } finally {
          vi.unstubAllGlobals()
        }
        expect(Intl.Locale).toBe(Locale)
      })

      it('should derive minimalDays from CLDR data', () => {
        expect(deriveWeekInfo('de-DE').minimalDays).toBe(4)
        expect(deriveWeekInfo('en-US').minimalDays).toBe(1)
        expect(deriveWeekInfo('sv').minimalDays).toBe(4) // SE via likely region
        // ISO 8601 crown dependencies restored in the CLDR 48 regeneration
        expect(deriveWeekInfo('en-GG').minimalDays).toBe(4)
        expect(deriveWeekInfo('en-IM').minimalDays).toBe(4)
        expect(deriveWeekInfo('en-JE').minimalDays).toBe(4)
      })

      it('should flow the derived week start through the adapter', () => {
        expect(new V0DateAdapter('de-DE').firstDayOfWeek).toBe(1)
        expect(new V0DateAdapter('en-US').firstDayOfWeek).toBe(0)
        expect(new V0DateAdapter('ar-EG').firstDayOfWeek).toBe(6)
      })

      // ICU freshness tripwire: the tables are authoritative at runtime, but
      // when CLDR itself moves (Iceland flipped between ICU 77 and 78) this
      // sweep fails in CI so the tables get regenerated instead of drifting.
      // Gated to Node >= 26 - older LTS ICUs intentionally disagree (that
      // divergence is the reason the tables are authoritative).
      it.runIf(
        Number(process.versions.node.split('.')[0]) >= 26 &&
        'getWeekInfo' in Intl.Locale.prototype,
      )('should match the running ICU for every region (freshness check)', () => {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        const mismatches: string[] = []
        for (const a of letters) {
          for (const b of letters) {
            const region = a + b
            const info = (new Intl.Locale(`und-${region}`) as Intl.Locale & {
              getWeekInfo: () => { firstDay: number, weekend: number[] }
            }).getWeekInfo()
            const icu = info.firstDay % 7
            const table = deriveWeekInfo(`und-${region}`)
            const icuWeekend = info.weekend.map(day => day % 7).toSorted((left, right) => left - right)

            if (icu !== table.firstDay || icuWeekend.join(',') !== table.weekend.join(',')) {
              mismatches.push(`${region}: icu=${icu}/${icuWeekend.join(',')} table=${table.firstDay}/${table.weekend.join(',')}`)
            }
          }
        }
        expect(mismatches).toEqual([])
      })
    })

    describe('month navigation', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

      it('should get next month', () => {
        const next = adapter.getNextMonth(testDate)

        expect(next.month).toBe(7)
        expect(next.day).toBe(1)
        expect(next.hour).toBe(0)
      })

      it('should get previous month', () => {
        const prev = adapter.getPreviousMonth(testDate)

        expect(prev.month).toBe(5)
        expect(prev.day).toBe(1)
      })

      it('should handle year boundary (December to January)', () => {
        const december = Temporal.PlainDateTime.from('2024-12-15T10:30:00')
        const next = adapter.getNextMonth(december)

        expect(next.year).toBe(2025)
        expect(next.month).toBe(1)
      })

      it('should handle year boundary (January to December)', () => {
        const january = Temporal.PlainDateTime.from('2024-01-15T10:30:00')
        const prev = adapter.getPreviousMonth(january)

        expect(prev.year).toBe(2023)
        expect(prev.month).toBe(12)
      })
    })

    // ============================================
    // date-io parity tests (new methods)
    // ============================================

    describe('isNullish', () => {
      it('should return true for null', () => {
        expect(adapter.isNullish(null)).toBe(true)
      })

      it('should return false for valid date', () => {
        const date = adapter.date('2024-06-15T10:30:00')!
        expect(adapter.isNullish(date)).toBe(false)
      })
    })

    describe('parse', () => {
      it('should parse valid date string', () => {
        const date = adapter.parse('2024-06-15T10:30:00', 'YYYY-MM-DD')
        expect(date).not.toBeNull()
        expect(date!.year).toBe(2024)
      })

      it('should return null for invalid string', () => {
        const date = adapter.parse('not-a-date', 'YYYY-MM-DD')
        expect(date).toBeNull()
      })
    })

    describe('locale methods', () => {
      it('should get current locale code', () => {
        expect(adapter.getCurrentLocaleCode()).toBe('en-US')
      })

      it('should detect 12-hour cycle', () => {
        const usAdapter = new V0DateAdapter('en-US')
        expect(usAdapter.is12HourCycleInCurrentLocale()).toBe(true)

        const deAdapter = new V0DateAdapter('de-DE')
        expect(deAdapter.is12HourCycleInCurrentLocale()).toBe(false)
      })

      it('should format by string with tokens', () => {
        const date = adapter.date('2024-06-15T10:30:45')!
        const formatted = adapter.formatByString(date, 'YYYY-MM-DD HH:mm:ss')
        expect(formatted).toBe('2024-06-15 10:30:45')
      })

      it('should format by string with 12h time', () => {
        const date = adapter.date('2024-06-15T14:30:00')!
        const formatted = adapter.formatByString(date, 'hh:mm A')
        expect(formatted).toBe('02:30 PM')
      })

      it('should format midnight as 12:00 AM', () => {
        const midnight = adapter.date('2024-06-15T00:00:00')!
        expect(adapter.formatByString(midnight, 'h:mm A')).toBe('12:00 AM')
        expect(adapter.formatByString(midnight, 'hh:mm a')).toBe('12:00 am')
      })

      it('should format noon as 12:00 PM', () => {
        const noon = adapter.date('2024-06-15T12:00:00')!
        expect(adapter.formatByString(noon, 'h:mm A')).toBe('12:00 PM')
        expect(adapter.formatByString(noon, 'hh:mm a')).toBe('12:00 pm')
      })

      it('should format 1 AM correctly', () => {
        const oneAm = adapter.date('2024-06-15T01:00:00')!
        expect(adapter.formatByString(oneAm, 'h:mm A')).toBe('1:00 AM')
      })

      it('should format 1 PM correctly', () => {
        const onePm = adapter.date('2024-06-15T13:00:00')!
        expect(adapter.formatByString(onePm, 'h:mm A')).toBe('1:00 PM')
      })

      it('should get format helper text', () => {
        expect(adapter.getFormatHelperText('keyboardDate')).toBe('mm/dd/yyyy')
      })

      it('should format number according to locale', () => {
        expect(adapter.formatNumber('1234')).toBe('1,234')
      })

      it('should get meridiem text', () => {
        expect(adapter.getMeridiemText('am').toLowerCase()).toContain('am')
        expect(adapter.getMeridiemText('pm').toLowerCase()).toContain('pm')
      })
    })

    describe('additional arithmetic', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:45')

      it('should add seconds', () => {
        const result = adapter.addSeconds(testDate, 30)
        expect(result.second).toBe(15) // 45 + 30 = 75, wraps to 15
        expect(result.minute).toBe(31)
      })

      it('should add years', () => {
        const result = adapter.addYears(testDate, 2)
        expect(result.year).toBe(2026)
      })

      it('should subtract years', () => {
        const result = adapter.addYears(testDate, -3)
        expect(result.year).toBe(2021)
      })
    })

    describe('additional comparisons', () => {
      const june2024 = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
      const july2024 = Temporal.PlainDateTime.from('2024-07-15T10:30:00')
      const june2025 = Temporal.PlainDateTime.from('2025-06-15T10:30:00')
      const sameHour = Temporal.PlainDateTime.from('2024-06-15T10:45:00')
      const diffHour = Temporal.PlainDateTime.from('2024-06-15T11:30:00')

      it('should check isAfterMonth', () => {
        expect(adapter.isAfterMonth(july2024, june2024)).toBe(true)
        expect(adapter.isAfterMonth(june2024, july2024)).toBe(false)
        expect(adapter.isAfterMonth(june2025, june2024)).toBe(true)
      })

      it('should check isAfterYear', () => {
        expect(adapter.isAfterYear(june2025, june2024)).toBe(true)
        expect(adapter.isAfterYear(june2024, june2025)).toBe(false)
      })

      it('should check isBeforeDay', () => {
        expect(adapter.isBeforeDay(june2024, july2024)).toBe(true)
        expect(adapter.isBeforeDay(july2024, june2024)).toBe(false)
      })

      it('should check isBeforeMonth', () => {
        expect(adapter.isBeforeMonth(june2024, july2024)).toBe(true)
        expect(adapter.isBeforeMonth(july2024, june2024)).toBe(false)
      })

      it('should check isBeforeYear', () => {
        expect(adapter.isBeforeYear(june2024, june2025)).toBe(true)
        expect(adapter.isBeforeYear(june2025, june2024)).toBe(false)
      })

      it('should check isSameHour', () => {
        expect(adapter.isSameHour(june2024, sameHour)).toBe(true)
        expect(adapter.isSameHour(june2024, diffHour)).toBe(false)
      })
    })

    describe('seconds getter/setter', () => {
      const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:45')

      it('should get seconds', () => {
        expect(adapter.getSeconds(testDate)).toBe(45)
      })

      it('should set seconds', () => {
        const result = adapter.setSeconds(testDate, 30)
        expect(result.second).toBe(30)
      })
    })

    describe('getDaysInMonth', () => {
      it('should return days in month', () => {
        const june = adapter.date('2024-06-15')!
        expect(adapter.getDaysInMonth(june)).toBe(30)

        const july = adapter.date('2024-07-15')!
        expect(adapter.getDaysInMonth(july)).toBe(31)

        const feb2024 = adapter.date('2024-02-15')! // leap year
        expect(adapter.getDaysInMonth(feb2024)).toBe(29)

        const feb2023 = adapter.date('2023-02-15')! // non-leap year
        expect(adapter.getDaysInMonth(feb2023)).toBe(28)
      })
    })

    describe('getMonthArray', () => {
      it('should return array of 12 months', () => {
        const date = adapter.date('2024-06-15')!
        const months = adapter.getMonthArray(date)

        expect(months).toHaveLength(12)
        expect(months[0]!.month).toBe(1) // January
        expect(months[11]!.month).toBe(12) // December
        expect(months[0]!.year).toBe(2024)
      })
    })

    describe('getYearRange', () => {
      it('should return array of years', () => {
        const start = adapter.date('2020-01-01')!
        const end = adapter.date('2024-12-31')!
        const years = adapter.getYearRange(start, end)

        expect(years).toHaveLength(5)
        expect(years[0]!.year).toBe(2020)
        expect(years[4]!.year).toBe(2024)
      })
    })

    describe('mergeDateAndTime', () => {
      it('should merge date from one value with time from another', () => {
        const date = adapter.date('2024-06-15T00:00:00')!
        const time = adapter.date('2020-01-01T14:30:45')!

        const merged = adapter.mergeDateAndTime(date, time)

        expect(merged.year).toBe(2024)
        expect(merged.month).toBe(6)
        expect(merged.day).toBe(15)
        expect(merged.hour).toBe(14)
        expect(merged.minute).toBe(30)
        expect(merged.second).toBe(45)
      })
    })

    describe('calendar', () => {
      it('should read and write fields in the calendar while ISO stays Gregorian', () => {
        const persian = new V0DateAdapter('en-US', { calendar: 'persian' })
        const date = persian.date('2025-03-21')!

        expect([date.year, date.month, date.day]).toEqual([1404, 1, 1])
        expect(persian.toISO(date)).toBe('2025-03-21')
        expect(persian.toJsDate(date).getMonth()).toBe(2)
        expect(persian.format(date, 'monthAndYear')).toBe('Farvardin 1404 AP')
        expect(persian.toISO(persian.endOfMonth(persian.date('2025-03-10')!))).toBe('2025-03-20')
        expect(persian.getYearRange(persian.date('2024-01-01')!, persian.date('2026-01-01')!).map(year => persian.toISO(year)))
          .toEqual(['2023-03-21', '2024-03-20', '2025-03-21'])
      })

      it('should cover all months of a 13-month year', () => {
        const hebrew = new V0DateAdapter('en-US', { calendar: 'hebrew' })
        const leap = hebrew.date('2024-03-15')!

        expect(hebrew.getMonthArray(leap).map(month => hebrew.format(month, 'month'))).toEqual([
          'Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar I', 'Adar II', 'Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul',
        ])
        expect(hebrew.toISO(hebrew.endOfYear(leap))).toBe('2024-10-02')
      })

      it('should format in Gregorian when the locale defaults to another calendar', () => {
        const adapter = new V0DateAdapter('fa-IR')
        const expected = new Intl.DateTimeFormat('fa-IR', { calendar: 'gregory', year: 'numeric', month: 'long' }).format(new Date(2025, 5, 15))

        expect(adapter.format(adapter.date('2025-06-15')!, 'monthAndYear')).toBe(expected)
      })

      it('should throw on an unknown calendar at construction', () => {
        expect(() => new V0DateAdapter('en-US', { calendar: 'nope' })).toThrow(RangeError)
      })

      it('should add months across a Persian new year and a Hebrew leap month', () => {
        const persian = new V0DateAdapter('en-US', { calendar: 'persian' })

        expect(persian.toISO(persian.addMonths(persian.date('2025-02-19')!, 1))).toBe('2025-03-21')

        const next = persian.addYears(persian.date('2025-03-20')!, 1)

        expect([next.year, next.month, next.day]).toEqual([1404, 12, 29])
        expect(persian.toISO(next)).toBe('2026-03-20')

        const hebrew = new V0DateAdapter('en-US', { calendar: 'hebrew' })

        expect(hebrew.toISO(hebrew.addMonths(hebrew.date('2024-02-10')!, 1))).toBe('2024-03-11')
      })
    })

    // eslint-disable-next-line vitest/prefer-lowercase-title
    describe('SSR behavior', () => {
      it('should return deterministic date for explicit null/undefined input', () => {
        // When calling date() without arguments in SSR, the implementation
        // returns epoch (1970-01-01) for deterministic rendering.
        // In tests (browser environment), it returns current time.
        // This test verifies the explicit value paths work correctly.
        const explicitNull = adapter.date(null)
        const explicitUndefined = adapter.date(undefined)

        // Both should return a valid PlainDateTime (not null)
        expect(explicitNull).not.toBeNull()
        expect(explicitUndefined).not.toBeNull()

        // In happy-dom (browser), these return current time
        // The important thing is they're consistent with each other
        expect(explicitNull!.year).toBe(explicitUndefined!.year)
        expect(explicitNull!.month).toBe(explicitUndefined!.month)
        expect(explicitNull!.day).toBe(explicitUndefined!.day)
      })

      it('should return current time in browser environment', () => {
        // Default test environment has IN_BROWSER = true (happy-dom)
        const date = adapter.date()
        const now = new Date()

        expect(date).not.toBeNull()
        // Should be close to current time (within 1 second)
        expect(date!.year).toBe(now.getFullYear())
        expect(date!.month).toBe(now.getMonth() + 1)
        expect(date!.day).toBe(now.getDate())
      })

      it('should handle explicit timestamp input for SSR-safe current time', () => {
        // SSR apps should pass Date.now() explicitly to avoid hydration mismatch
        const timestamp = Date.now()
        const date = adapter.date(timestamp)

        expect(date).not.toBeNull()
        const jsDate = new Date(timestamp)
        expect(date!.year).toBe(jsDate.getFullYear())
        expect(date!.month).toBe(jsDate.getMonth() + 1)
        expect(date!.day).toBe(jsDate.getDate())
      })
    })

    describe('cache management', () => {
      it('should handle many format calls without memory issues', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Call format many times with different presets
        // This exercises the cache without using invalid locales
        const presets = [
          'fullDate', 'shortDate', 'normalDate', 'year', 'month',
          'monthShort', 'monthAndYear', 'monthAndDate', 'weekday',
          'weekdayShort', 'dayOfMonth', 'hours12h', 'hours24h',
          'minutes', 'seconds', 'fullTime', 'fullTime12h', 'fullTime24h',
          'fullDateTime', 'keyboardDate', 'keyboardDateTime',
        ]

        // Call each preset multiple times
        for (let i = 0; i < 100; i++) {
          const preset = presets[i % presets.length]!
          testAdapter.format(testDate, preset)
        }

        // Should still work correctly after many calls
        expect(testAdapter.format(testDate, 'fullDate')).toBeDefined()
        expect(testAdapter.format(testDate, 'shortDate')).toBeDefined()
      })

      it('should reuse cached formatters for same locale and options', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Call format multiple times with same parameters
        const result1 = testAdapter.format(testDate, 'fullDate')
        const result2 = testAdapter.format(testDate, 'fullDate')
        const result3 = testAdapter.format(testDate, 'fullDate')

        // All results should be identical (using cached formatter)
        expect(result1).toBe(result2)
        expect(result2).toBe(result3)
      })

      it('should create different formatters for different locales', () => {
        const usAdapter = new V0DateAdapter('en-US')
        const deAdapter = new V0DateAdapter('de-DE')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        const usResult = usAdapter.format(testDate, 'month')
        const deResult = deAdapter.format(testDate, 'month')

        // Different locales should produce different output
        expect(usResult.toLowerCase()).toContain('june')
        expect(deResult.toLowerCase()).toContain('juni')
      })

      it('should clear format cache when locale changes', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Format with US locale
        const usResult = testAdapter.format(testDate, 'month')
        expect(usResult.toLowerCase()).toContain('june')

        // Change locale - this should clear the cache
        testAdapter.locale = 'de-DE'

        // Format again - should use new locale, not cached US formatter
        const deResult = testAdapter.format(testDate, 'month')
        expect(deResult.toLowerCase()).toContain('juni')
      })

      it('should not clear cache when setting same locale', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Format to populate cache
        const result1 = testAdapter.format(testDate, 'fullDate')

        // Set same locale - should not clear cache
        testAdapter.locale = 'en-US'

        // Should still produce same result (cache intact)
        const result2 = testAdapter.format(testDate, 'fullDate')
        expect(result1).toBe(result2)
      })

      it('should evict oldest entries when cache exceeds limit', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const testDate = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Generate many unique format calls to exceed MAX_CACHE_SIZE (50)
        // Use formatByString with unique patterns to create unique cache keys
        for (let i = 0; i < 60; i++) {
          // Each unique format string creates a new cache entry
          testAdapter.formatByString(testDate, `YYYY-MM-DD-${i}`)
        }

        // Cache should still work correctly after evictions
        // Verify by calling format with a known preset
        const result = testAdapter.format(testDate, 'fullDate')
        expect(result).toBeDefined()
        expect(result.length).toBeGreaterThan(0)

        // Verify formatByString still works
        const customResult = testAdapter.formatByString(testDate, 'YYYY-MM-DD')
        expect(customResult).toBe('2024-06-15')
      })

      it('should evict oldest number formatter entries when cache exceeds limit', () => {
        const testAdapter = new V0DateAdapter('en-US')

        for (let i = 0; i < 60; i++) {
          testAdapter.locale = `en-${String(i).padStart(3, '0')}`
          try {
            testAdapter.formatNumber('1234')
          } catch { /* some locales invalid */ }
        }

        testAdapter.locale = 'en-US'
        const result = testAdapter.formatNumber('1234')
        expect(result).toBe('1,234')
      })
    })

    describe('additional coverage', () => {
      it('should return null for non-date non-string non-number input', () => {
        const result = adapter.date(true as unknown)
        expect(result).toBeNull()
      })

      it('should parse timezone-aware ISO strings in parseISO', () => {
        const result = adapter.parseISO('2024-06-15T10:30:00Z')
        expect(result.year).toBe(2024)
        expect(result.month).toBe(6)
        expect(result.day).toBe(15)
        expect(result.hour).toBe(10)
      })

      it('should parse ISO strings with offset in parseISO', () => {
        const result = adapter.parseISO('2024-06-15T10:30:00+00:00')
        expect(result.year).toBe(2024)
        expect(result.month).toBe(6)
        expect(result.day).toBe(15)
      })

      it('should return null from parse when date() fails', () => {
        const result = adapter.parse('completely invalid garbage', 'YYYY')
        expect(result).toBeNull()
      })

      it('should return false for isValid with non-date non-string', () => {
        expect(adapter.isValid(12_345)).toBe(false)
        expect(adapter.isValid(true)).toBe(false)
        expect(adapter.isValid({})).toBe(false)
      })

      it('should use fallback path in format for unknown format string', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const result = adapter.format(date, 'unknownFormat')
        expect(typeof result).toBe('string')
        expect(result.length).toBeGreaterThan(0)
      })

      it('should format single-digit minute with m token', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:05:09')
        expect(adapter.formatByString(date, 'm')).toBe('5')
      })

      it('should format seconds with ss and s tokens', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:09')
        expect(adapter.formatByString(date, 'ss')).toBe('09')
        expect(adapter.formatByString(date, 's')).toBe('9')
      })

      it('should format AM/PM with A and a tokens', () => {
        const am = Temporal.PlainDateTime.from('2024-06-15T09:00:00')
        const pm = Temporal.PlainDateTime.from('2024-06-15T15:00:00')

        expect(adapter.formatByString(am, 'A')).toBe('AM')
        expect(adapter.formatByString(am, 'a')).toBe('am')
        expect(adapter.formatByString(pm, 'A')).toBe('PM')
        expect(adapter.formatByString(pm, 'a')).toBe('pm')
      })

      it('should format month name with MMMM and MMM tokens', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const long = adapter.formatByString(date, 'MMMM')
        const short = adapter.formatByString(date, 'MMM')

        expect(long.toLowerCase()).toContain('june')
        expect(short.toLowerCase()).toContain('jun')
      })

      it('should format weekday with dddd and ddd tokens', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const long = adapter.formatByString(date, 'dddd')
        const short = adapter.formatByString(date, 'ddd')

        expect(long.toLowerCase()).toContain('saturday')
        expect(short.toLowerCase()).toContain('sat')
      })

      it('should return 0 for getDiff when comparing string resolves to null', () => {
        const a = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        const result = adapter.getDiff(a, 'completely invalid', 'days')
        expect(result).toBe(0)
      })

      it('should return null for unknown input types', () => {
        expect(adapter.date(Symbol('test'))).toBeNull()
        expect(adapter.date(true)).toBeNull()
      })

      it('should parse timezone-aware ISO strings via date()', () => {
        const result = adapter.date('2024-06-15T10:30:00Z')
        expect(result).not.toBeNull()
        expect(result!.year).toBe(2024)
        expect(result!.month).toBe(6)
        expect(result!.day).toBe(15)
      })

      it('should validate PlainDate string as valid', () => {
        expect(adapter.isValid('2024-06-15')).toBe(true)
      })

      it('should validate invalid string as invalid via PlainDate fallback', () => {
        expect(adapter.isValid('not-a-date-at-all')).toBe(false)
      })

      it('should compare isBeforeMonth across different years', () => {
        const dec2023 = Temporal.PlainDateTime.from('2023-12-15T10:00:00')
        const jan2024 = Temporal.PlainDateTime.from('2024-01-15T10:00:00')
        expect(adapter.isBeforeMonth(dec2023, jan2024)).toBe(true)
        expect(adapter.isBeforeMonth(jan2024, dec2023)).toBe(false)
      })

      it('should compare isAfterMonth across different years', () => {
        const dec2023 = Temporal.PlainDateTime.from('2023-12-15T10:00:00')
        const jan2024 = Temporal.PlainDateTime.from('2024-01-15T10:00:00')
        expect(adapter.isAfterMonth(jan2024, dec2023)).toBe(true)
        expect(adapter.isAfterMonth(dec2023, jan2024)).toBe(false)
      })

      it('should use format fallback path for non-preset format strings', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const result = adapter.format(date, 'customNonExistentPreset')
        expect(typeof result).toBe('string')
        expect(result.length).toBeGreaterThan(0)
      })

      it('should format M (single-digit month) and D (single-digit day) tokens', () => {
        const date = Temporal.PlainDateTime.from('2024-06-05T10:30:00')
        expect(adapter.formatByString(date, 'M')).toBe('6')
        expect(adapter.formatByString(date, 'D')).toBe('5')
      })

      it('should format YY (two-digit year) token', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        expect(adapter.formatByString(date, 'YY')).toBe('24')
      })

      it('should format H (single-digit hour 24h) token', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T09:30:00')
        expect(adapter.formatByString(date, 'H')).toBe('9')
      })

      it('should format hh (12h padded) and h (12h single) tokens', () => {
        const date = Temporal.PlainDateTime.from('2024-06-15T14:05:00')
        expect(adapter.formatByString(date, 'hh')).toBe('02')
        expect(adapter.formatByString(date, 'h')).toBe('2')
      })

      it('should evict oldest format cache entry when cache is full', () => {
        const testAdapter = new V0DateAdapter('en-US')
        const date = Temporal.PlainDateTime.from('2024-06-15T10:30:00')

        // Safe presets that work across locales (no dateStyle/timeStyle conflicts)
        const presets = [
          'year', 'month', 'monthShort', 'weekday', 'weekdayShort',
          'dayOfMonth', 'hours12h', 'hours24h', 'minutes', 'seconds',
        ]

        // Valid BCP 47 locale tags
        const locales = [
          'en-US', 'en-GB', 'fr-FR', 'de-DE', 'es-ES', 'it-IT',
        ]

        // Each locale * preset = 6 * 10 = 60 unique cache entries, exceeding MAX_CACHE_SIZE(50)
        for (const locale of locales) {
          testAdapter.locale = locale
          for (const preset of presets) {
            testAdapter.format(date, preset)
          }
        }

        // Restore locale and verify it still works after eviction
        testAdapter.locale = 'en-US'
        const result = testAdapter.format(date, 'year')
        expect(result).toContain('2024')
      })

      it('should evict oldest number format cache entry when cache is full', () => {
        const testAdapter = new V0DateAdapter('en-US')

        // Use valid BCP 47 locale tags to fill the cache
        const locales = [
          'en-US', 'en-GB', 'fr-FR', 'de-DE', 'es-ES', 'it-IT', 'pt-BR', 'ja-JP',
          'ko-KR', 'zh-CN', 'zh-TW', 'ar-SA', 'ru-RU', 'pl-PL', 'nl-NL', 'sv-SE',
          'da-DK', 'fi-FI', 'nb-NO', 'cs-CZ', 'sk-SK', 'hu-HU', 'ro-RO', 'bg-BG',
          'hr-HR', 'sl-SI', 'lt-LT', 'lv-LV', 'et-EE', 'el-GR', 'tr-TR', 'uk-UA',
          'he-IL', 'th-TH', 'vi-VN', 'id-ID', 'ms-MY', 'hi-IN', 'bn-BD', 'ta-IN',
          'te-IN', 'mr-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'ur-PK', 'fa-IR',
          'af-ZA', 'sw-KE', 'am-ET',
        ]

        for (const locale of locales) {
          testAdapter.locale = locale
          testAdapter.formatNumber('1234')
        }

        // Should still work after eviction
        testAdapter.locale = 'en-US'
        const result = testAdapter.formatNumber('1234')
        expect(typeof result).toBe('string')
      })

      it('should get getDiff with various units', () => {
        const a = Temporal.PlainDateTime.from('2024-06-15T10:30:45')
        const b = Temporal.PlainDateTime.from('2024-06-15T08:15:30')

        expect(adapter.getDiff(a, b, 'hours')).toBe(2)

        const c = Temporal.PlainDateTime.from('2024-06-15T10:30:00')
        const d = Temporal.PlainDateTime.from('2024-06-15T10:15:00')
        expect(adapter.getDiff(c, d, 'minutes')).toBe(15)

        const e = Temporal.PlainDateTime.from('2024-06-15T10:00:45')
        const f = Temporal.PlainDateTime.from('2024-06-15T10:00:30')
        expect(adapter.getDiff(e, f, 'seconds')).toBe(15)
      })

      it('should get getDiff with years, months, weeks', () => {
        const a = Temporal.PlainDateTime.from('2025-06-15T10:00:00')
        const b = Temporal.PlainDateTime.from('2024-06-15T10:00:00')

        expect(adapter.getDiff(a, b, 'years')).toBe(1)

        const c = Temporal.PlainDateTime.from('2024-09-15T10:00:00')
        const d = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        expect(adapter.getDiff(c, d, 'months')).toBe(3)

        const e = Temporal.PlainDateTime.from('2024-06-29T10:00:00')
        const f = Temporal.PlainDateTime.from('2024-06-15T10:00:00')
        expect(adapter.getDiff(e, f, 'weeks')).toBe(2)
      })
    })
  })

  describe('createDate', () => {
    it('should default to V0PlainDateAdapter when no adapter is passed', () => {
      const { adapter } = createDate()

      expect(adapter).toBeInstanceOf(V0PlainDateAdapter)
      expect(adapter.toISO(adapter.parseISO('2026-02-01'))).toBe('2026-02-01')
    })

    it('should create date context with adapter', () => {
      const adapter = new V0DateAdapter('en-US')
      const dateContext = createDate({ adapter })

      expect(dateContext).toBeDefined()
      expect(dateContext.adapter).toBe(adapter)
      expect(dateContext.locale).toBeDefined()
    })

    it('should use specified locale', () => {
      const adapter = new V0DateAdapter()
      const dateContext = createDate({ adapter, locale: 'fr-FR' })

      expect(dateContext.locale.value).toBe('fr-FR')
    })

    it('should auto-detect Intl locale (with hyphen)', () => {
      const adapter = new V0DateAdapter()
      const dateContext = createDate({ adapter, locale: 'en-US' })

      expect(dateContext.locale.value).toBe('en-US')
    })

    it('should map short locale codes to Intl locales', () => {
      const adapter = new V0DateAdapter()
      const dateContext = createDate({ adapter, locale: 'en' })

      expect(dateContext.locale.value).toBe('en-US') // from defaultLocaleMap
    })

    it('should allow custom locales for short codes', () => {
      const adapter = new V0DateAdapter()
      const dateContext = createDate({
        adapter,
        locale: 'en',
        locales: { en: 'en-GB' },
      })

      expect(dateContext.locale.value).toBe('en-GB')
    })

    it('should not apply locales to full Intl locales', () => {
      const adapter = new V0DateAdapter()
      const dateContext = createDate({
        adapter,
        locale: 'en-US',
        locales: { 'en-US': 'en-GB' }, // This should be ignored
      })

      expect(dateContext.locale.value).toBe('en-US')
    })
  })

  describe('createDatePlugin', () => {
    it('should create a Vue plugin', () => {
      const adapter = new V0DateAdapter()
      const plugin = createDatePlugin({ adapter })

      expect(plugin).toBeDefined()
      expect(typeof plugin.install).toBe('function')
    })

    it('should accept date options', () => {
      const adapter = new V0DateAdapter()
      const plugin = createDatePlugin({
        adapter,
        locale: 'de-DE',
      })

      expect(plugin).toBeDefined()
      expect(typeof plugin.install).toBe('function')
    })

    it('should accept custom namespace', () => {
      const adapter = new V0DateAdapter()
      const plugin = createDatePlugin({
        adapter,
        namespace: 'my-app:date',
      })

      expect(plugin).toBeDefined()
    })
  })

  describe('createDateContext', () => {
    it('should return trinity tuple [useContext, provideContext, defaultContext]', () => {
      const adapter = new V0DateAdapter()
      const trinity = createDateContext({ adapter })

      expect(trinity).toHaveLength(3)
      expect(typeof trinity[0]).toBe('function') // useContext
      expect(typeof trinity[1]).toBe('function') // provideContext
      expect(trinity[2]).toBeDefined() // defaultContext
    })

    it('should return date context with adapter', () => {
      const adapter = new V0DateAdapter()
      const [, , context] = createDateContext({ adapter })

      expect(context).toBeDefined()
      expect(context.adapter).toBe(adapter)
      expect(context.locale).toBeDefined()
    })

    it('should create independent contexts with different namespaces', () => {
      const adapter1 = new V0DateAdapter()
      const adapter2 = new V0DateAdapter()
      const ctx1 = createDateContext({ adapter: adapter1, namespace: 'app:date1' })
      const ctx2 = createDateContext({ adapter: adapter2, namespace: 'app:date2' })

      // Both should return valid trinities
      expect(ctx1).toHaveLength(3)
      expect(ctx2).toHaveLength(3)

      // Default contexts should be independent instances
      expect(ctx1[2]).not.toBe(ctx2[2])
    })

    it('should apply locale option', () => {
      const adapter = new V0DateAdapter()
      const [, , context] = createDateContext({ adapter, locale: 'de-DE' })

      expect(context.locale.value).toBe('de-DE')
    })

    it('should apply locales in trinity', () => {
      const adapter = new V0DateAdapter()
      const [, , context] = createDateContext({
        adapter,
        locale: 'de',
        locales: { de: 'de-CH' },
      })

      expect(context.locale.value).toBe('de-CH')
    })

    it('should accept custom namespace', () => {
      const adapter = new V0DateAdapter()
      const trinity = createDateContext({ adapter, namespace: 'custom:date' })

      expect(trinity).toBeDefined()
      expect(trinity).toHaveLength(3)
    })

    it('should create functional context for date operations', () => {
      const adapter = new V0DateAdapter()
      const [, , context] = createDateContext({ adapter })
      const date = context.adapter.date('2024-06-15T10:30:00')

      expect(date).not.toBeNull()
      expect(date!.year).toBe(2024)
      expect(date!.month).toBe(6)
    })
  })

  describe('locale synchronization', () => {
    it('should sync adapter locale with computed locale', () => {
      const customAdapter = new V0DateAdapter('en-US')
      const dateContext = createDate({
        adapter: customAdapter,
        locale: 'de-DE',
      })

      // The computed locale should be 'de-DE'
      expect(dateContext.locale.value).toBe('de-DE')
      // The adapter locale should be synced via watchEffect
      expect(customAdapter.locale).toBe('de-DE')
    })

    it('should apply locales when short code is provided', () => {
      const customAdapter = new V0DateAdapter('en-US')
      const dateContext = createDate({
        adapter: customAdapter,
        locale: 'fr', // short code
        locales: { fr: 'fr-CA' },
      })

      expect(dateContext.locale.value).toBe('fr-CA')
      expect(customAdapter.locale).toBe('fr-CA')
    })
  })

  describe('useDate', () => {
    it('should throw when called outside component', () => {
      expect(() => useDate()).toThrow('[v0] useDate() must be called inside a Vue component')
    })

    it('should throw with helpful error message', () => {
      expect(() => useDate()).toThrow('createDatePlugin')
    })

    it('should throw a V0Error tagged V0_PLUGIN_MISSING with the plugin payload', () => {
      let caught: unknown
      try {
        useDate()
      } catch (error) {
        caught = error
      }
      expect(caught).toBeInstanceOf(V0Error)
      expect(isV0Error(caught, 'V0_PLUGIN_MISSING')).toBe(true)
      if (isV0Error(caught, 'V0_PLUGIN_MISSING')) {
        expect(caught.code).toBe('V0_PLUGIN_MISSING')
        expect(caught.plugin).toBe('createDatePlugin')
      }
    })

    it('should fall back to V0PlainDateAdapter inside a component when no plugin is installed', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent } = await import('vue')

      let name = ''

      const TestComponent = defineComponent({
        setup () {
          name = useDate().adapter.constructor.name

          return {}
        },
        template: '<div />',
      })

      const wrapper = mount(TestComponent)

      expect(name).toBe('V0PlainDateAdapter')

      wrapper.unmount()
    })

    it('should install V0PlainDateAdapter when the plugin is given no adapter', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent } = await import('vue')

      let name = ''

      const TestComponent = defineComponent({
        setup () {
          name = useDate().adapter.constructor.name

          return {}
        },
        template: '<div />',
      })

      const wrapper = mount(TestComponent, {
        global: {
          plugins: [createDatePlugin()],
        },
      })

      expect(name).toBe('V0PlainDateAdapter')

      wrapper.unmount()
    })
  })

  describe('component lifecycle integration', () => {
    it('should provide and consume date context in component tree', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent } = await import('vue')

      const adapter = new V0DateAdapter()
      const [useDateContext, provideDateContext, context] = createDateContext({
        adapter,
        namespace: 'test:date',
        locale: 'en-US',
      })

      let consumedContext: ReturnType<typeof useDateContext> | null = null

      const ChildComponent = defineComponent({
        setup () {
          consumedContext = useDateContext()
          return { date: consumedContext.adapter.date('2024-06-15T10:30:00') }
        },
        template: '<div>{{ date?.year }}</div>',
      })

      const ParentComponent = defineComponent({
        setup () {
          provideDateContext(context)
        },
        components: { ChildComponent },
        template: '<ChildComponent />',
      })

      const wrapper = mount(ParentComponent)

      expect(consumedContext).not.toBeNull()
      expect(consumedContext!.adapter).toBe(context.adapter)
      expect(consumedContext!.locale.value).toBe('en-US')
      expect(wrapper.text()).toContain('2024')

      wrapper.unmount()
    })

    it('should use plugin-provided context in component', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent } = await import('vue')

      const adapter = new V0DateAdapter()
      const plugin = createDatePlugin({
        adapter,
        namespace: 'test:plugin-date',
        locale: 'de-DE',
      })

      let consumedLocale: string | undefined

      const TestComponent = defineComponent({
        setup () {
          const ctx = useDate('test:plugin-date')
          consumedLocale = ctx.locale.value
          return { locale: ctx.locale }
        },
        template: '<div>{{ locale }}</div>',
      })

      const wrapper = mount(TestComponent, {
        global: {
          plugins: [plugin],
        },
      })

      expect(consumedLocale).toBe('de-DE')
      expect(wrapper.text()).toContain('de-DE')

      wrapper.unmount()
    })

    it('should cleanup watchEffect on component unmount', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent, ref, nextTick } = await import('vue')

      const customAdapter = new V0DateAdapter('en-US')
      const localeChanges: string[] = []

      // Track locale changes by overriding the setter
      Object.defineProperty(customAdapter, 'locale', {
        get () {
          return this._locale
        },
        set (value: string) {
          localeChanges.push(value)
          this._locale = value
          this.formatCache?.clear()
          this.numberFormatCache?.clear()
        },
      })

      const [useDateContext, provideDateContext] = createDateContext({
        namespace: 'test:cleanup',
        adapter: customAdapter,
        locale: 'en-US',
      })

      const ChildComponent = defineComponent({
        setup () {
          const context = useDateContext()
          return { locale: context.locale }
        },
        template: '<div>{{ locale }}</div>',
      })

      const showChild = ref(true)
      const ParentComponent = defineComponent({
        setup () {
          provideDateContext()
          return { showChild }
        },
        components: { ChildComponent },
        template: '<ChildComponent v-if="showChild" />',
      })

      const wrapper = mount(ParentComponent)

      // Initial mount should sync locale
      expect(localeChanges.length).toBeGreaterThanOrEqual(0)
      const initialCount = localeChanges.length

      // Unmount child
      showChild.value = false
      await nextTick()

      // No additional locale changes should occur after unmount
      // (cleanup prevents further sync)
      expect(localeChanges.length).toBe(initialCount)

      wrapper.unmount()
    })
  })

  describe('useLocale integration', () => {
    it('should sync with useLocale when available', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent } = await import('vue')
      const { createLocaleContext } = await import('#v0/composables/useLocale')

      // Create locale context with messages for different locales
      const [useLocaleContext, provideLocaleContext] = createLocaleContext({
        namespace: 'test:locale',
        default: 'en',
        messages: {
          en: { hello: 'Hello' },
          de: { hello: 'Hallo' },
          fr: { hello: 'Bonjour' },
        },
      })

      const adapter = new V0DateAdapter()
      const [useDateContext, provideDateContext] = createDateContext({
        adapter,
        namespace: 'test:date-locale',
        locales: { en: 'en-US', de: 'de-DE', fr: 'fr-FR' },
      })

      const ChildComponent = defineComponent({
        setup () {
          // Use both locale and date contexts
          const localeContext = useLocaleContext()
          const dateContext = useDateContext()
          return {
            dateLocale: dateContext.locale,
            selectLocale: localeContext.select,
          }
        },
        template: '<div>{{ dateLocale }}</div>',
      })

      const ParentComponent = defineComponent({
        setup () {
          provideLocaleContext()
          provideDateContext()
        },
        components: { ChildComponent },
        template: '<ChildComponent />',
      })

      const wrapper = mount(ParentComponent)

      // Initial locale should be mapped from useLocale's selection
      // (default is 'en' -> 'en-US')
      expect(wrapper.text()).toContain('en-US')

      wrapper.unmount()
    })

    it('should sync adapter locale dynamically when context created in component', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent, nextTick } = await import('vue')
      const { createLocalePlugin, useLocale } = await import('#v0/composables/useLocale')

      // Locale plugin provides context at app level
      const localePlugin = createLocalePlugin({
        default: 'en',
        messages: {
          en: { hello: 'Hello' },
          de: { hello: 'Hallo' },
        },
      })

      let selectLocaleFn: ((id: string) => void) | null = null

      const TestComponent = defineComponent({
        setup () {
          const localeContext = useLocale()
          // Create date context INSIDE component for dynamic sync
          const adapter = new V0DateAdapter()
          const dateContext = createDate({
            adapter,
            locales: { en: 'en-US', de: 'de-DE' },
          })

          selectLocaleFn = localeContext.select

          return {
            dateLocale: dateContext.locale,
            adapterLocale: () => dateContext.adapter.locale,
          }
        },
        template: '<div>{{ dateLocale }} - {{ adapterLocale() }}</div>',
      })

      const wrapper = mount(TestComponent, {
        global: {
          plugins: [localePlugin],
        },
      })

      // Initial locale should be mapped from useLocale's selection
      expect(wrapper.text()).toContain('en-US')

      // Change locale dynamically
      selectLocaleFn!('de')
      await nextTick()

      // Adapter locale should sync via watchEffect (context created in component)
      expect(wrapper.text()).toContain('de-DE')

      wrapper.unmount()
    })

    it('should sync adapter locale dynamically through the plugin path (createDatePlugin)', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent, nextTick } = await import('vue')
      const { createLocalePlugin, useLocale } = await import('#v0/composables/useLocale')

      const localePlugin = createLocalePlugin({
        default: 'en',
        messages: {
          en: { hello: 'Hello' },
          de: { hello: 'Hallo' },
        },
      })

      const adapter = new V0DateAdapter()
      // Installed via app.use(), the documented usage pattern — not
      // createDate() called directly inside a component's setup().
      const datePlugin = createDatePlugin({
        adapter,
        locales: { en: 'en-US', de: 'de-DE' },
      })

      let select: ((id: string) => void) | undefined

      const TestComponent = defineComponent({
        setup () {
          const locale = useLocale()
          const date = useDate()
          select = locale.select
          return {
            dateLocale: date.locale,
            adapterLocale: () => date.adapter.locale,
          }
        },
        template: '<div>{{ dateLocale }} - {{ adapterLocale() }}</div>',
      })

      const wrapper = mount(TestComponent, {
        global: {
          plugins: [localePlugin, datePlugin],
        },
      })

      // Plugin-installed context should resolve useLocale's initial selection.
      expect(wrapper.text()).toContain('en-US')

      select!('de')
      await nextTick()

      // The reactive sync must arm through the plugin path too, not just
      // when createDate() is called directly inside a component.
      expect(wrapper.text()).toContain('de-DE')
      expect(adapter.locale).toBe('de-DE')

      wrapper.unmount()
    })

    it('should preserve an explicit firstDayOfWeek when the locale changes', async () => {
      const { mount } = await import('@vue/test-utils')
      const { defineComponent, nextTick } = await import('vue')
      const { createLocalePlugin, useLocale } = await import('#v0/composables/useLocale')

      const localePlugin = createLocalePlugin({
        default: 'en',
        messages: { en: {}, de: {} },
      })

      const adapter = new V0DateAdapter()
      // V0DateAdapter re-derives firstDayOfWeek inside its own `locale` setter
      // (de-DE would yield 1), so the sync has to write the override back after
      // every locale change or the explicit value is silently clobbered.
      const datePlugin = createDatePlugin({
        adapter,
        locales: { en: 'en-US', de: 'de-DE' },
        firstDayOfWeek: 6,
      })

      let select: ((id: string) => void) | undefined

      const TestComponent = defineComponent({
        setup () {
          const locale = useLocale()
          const date = useDate()
          select = locale.select
          return { firstDayOfWeek: date.firstDayOfWeek }
        },
        template: '<div>{{ firstDayOfWeek }}</div>',
      })

      const wrapper = mount(TestComponent, {
        global: {
          plugins: [localePlugin, datePlugin],
        },
      })

      expect(adapter.firstDayOfWeek).toBe(6)

      select!('de')
      await nextTick()

      expect(adapter.locale).toBe('de-DE')
      expect(adapter.firstDayOfWeek).toBe(6)

      wrapper.unmount()
    })
  })

  describe('plugin firstDayOfWeek derivation', () => {
    it('should derive firstDayOfWeek from en-US locale', () => {
      const a = new V0DateAdapter()
      const { firstDayOfWeek } = createDate({ adapter: a, locale: 'en-US' })
      expect(firstDayOfWeek.value).toBe(0) // Sunday
      expect(a.firstDayOfWeek).toBe(0)
    })

    it('should derive firstDayOfWeek from de-DE locale', () => {
      const a = new V0DateAdapter()
      const { firstDayOfWeek } = createDate({ adapter: a, locale: 'de-DE' })
      expect(firstDayOfWeek.value).toBe(1) // Monday
      expect(a.firstDayOfWeek).toBe(1)
    })

    it('should use explicit override over locale derivation', () => {
      const a = new V0DateAdapter()
      const { firstDayOfWeek } = createDate({ adapter: a, locale: 'de-DE', firstDayOfWeek: 6 })
      expect(firstDayOfWeek.value).toBe(6) // Saturday override
      expect(a.firstDayOfWeek).toBe(6)
    })

    it('should fall back to 0 for an empty locale', () => {
      const a = new V0DateAdapter()
      // The falsy-locale guard in the firstDayOfWeek computed returns 0
      // before any derivation runs - deriveWeekInfo is never consulted
      const { firstDayOfWeek } = createDate({ adapter: a, locale: '' })
      expect(firstDayOfWeek.value).toBe(0)
    })
  })
})
