/**
 * @module createCalendar
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-calendar
 *
 * @remarks
 * Gregorian month grid with single and range selection. The visible months
 * and the focused day correct each other. `months` adds the next months
 * beside the first. Days outside `min` and `max` are
 * disabled. `disabled` may be a boolean, a list of days, or a per-day predicate. Spill days are
 * visible and not selectable.
 *
 * Keyboard handling belongs to a component. This factory exposes `move`,
 * `step`, `goto`, `next`, `prev`, `first`, and `last`.
 *
 * @example
 * ```ts
 * import { createCalendar } from '@vuetify/v0'
 *
 * const calendar = createCalendar({ month: '2026-08', min: '2026-08-10' })
 *
 * calendar.select('2026-08-12')
 * calendar.month.value.weeks
 * ```
 */

// Composables
import { useContext } from '#v0/composables/createContext'
import { useTimer } from '#v0/composables/useTimer'

// Adapters
import { V0PlainDateAdapter } from '#v0/composables/useDate/adapters/plain'

// Globals
import { IN_BROWSER } from '#v0/constants/globals'

// Utilities
import { clamp, isArray, isFunction, isNull, isNumber, isObject, isString, isUndefined } from '#v0/utilities'
import { computed, getCurrentScope, hasInjectionContext, isReadonly, isRef, shallowRef, toRef, toValue, watch, watchEffect } from 'vue'

// Types
import type { DateAdapter } from '#v0/composables/useDate/adapters'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

/** `YYYY-MM` or `YYYY-MM-DD`. Structural only, so a bad string no-ops. */
const SHAPE = /^\d{4}-\d{2}(?:-\d{2})?$/

/** `parseISO` only round-trips these ordinals. */
const FIRST_MONTH = 0
const LAST_MONTH = 9999 * 12 + 11

/** A year of pages. A larger `months` still builds this many. */
const MONTH_CAP = 12

/**
 * One day in the visible grid.
 *
 * A spill day from the adjacent month stays in the row. It is `outside` and
 * not selectable.
 */
export interface CalendarCell {
  /**
   * `YYYY-MM-DD` when the grid can page to the day. A spill day before year
   * 0000 or after year 9999 keeps the adapter's string. That cell is outside
   * and disabled.
   */
  iso: string
  /** Day of the month, 1–31. */
  day: number
  /** Leading or trailing spill. Not selectable. */
  outside: boolean
  /** `min`, `max`, `disabled`, or a day that is not `YYYY-MM-DD`. */
  disabled: boolean
  /** This cell is the current day. */
  today: boolean
  /** This cell is the selected day, or it lies inside the range. */
  selected: boolean
  /**
   * Where this day sits in the selection: `start`, `end`, `between`, or `day`.
   * Absent when the day is not selected. A single day, a one-day range, and an
   * end with no start are `day`.
   */
  mark: 'start' | 'end' | 'between' | 'day' | undefined
  /** This cell is the focused day. It may also be disabled. */
  focused: boolean
  /**
   * This cell falls on the locale's weekend. Saturday and Sunday is the
   * default. The date adapter's `weekendDays` supplies the days.
   */
  weekend: boolean
}

/** One page in the visible window. `month` is the first page. */
export interface CalendarMonth {
  /** `YYYY-MM`. */
  anchor: string
  /** Localized month and year. Year 0 follows Intl, which numbers that year 1. */
  label: string
  /** Rows of 7 cells. Four to six rows, or six when `fixedWeeks` is set. */
  weeks: CalendarCell[][]
}

/**
 * Inclusive range. `start` without `end` is an open range.
 *
 * @example
 * ```ts
 * const calendar = createCalendar({ mode: 'range', month: '2026-08' })
 *
 * calendar.select('2026-08-10')
 * calendar.select('2026-08-12')
 * calendar.value.value // { start: '2026-08-10', end: '2026-08-12' }
 * ```
 */
export interface CalendarRange {
  /** `YYYY-MM-DD`. Replaced when the next day is earlier, or when the range is already closed. */
  start?: string
  /** `YYYY-MM-DD`. Set for a day on or after `start` while the range is still open. */
  end?: string
}

/** Selected day, an open or closed range, or nothing. */
export type CalendarValue = string | CalendarRange | undefined

/** One day, or a start and an end. */
export type CalendarMode = 'single' | 'range'

/** Whole grid, a list of `YYYY-MM-DD` days, or a per-day predicate. */
export type CalendarDisabled = boolean | readonly string[] | ((iso: string) => boolean)

/** Step size for `move`. */
export type CalendarUnit = 'day' | 'week' | 'month' | 'year'

/** Intl weekday length. `narrow` is one letter in most locales. */
export type CalendarWeekdayFormat = 'long' | 'short' | 'narrow'

/**
 * Options for `createCalendar`.
 *
 * @example
 * ```ts
 * const calendar = createCalendar({
 *   mode: 'single',
 *   month: '2026-08',
 *   min: '2026-08-01',
 *   max: '2026-08-31',
 *   disabled: iso => iso === '2026-08-15',
 *   firstDayOfWeek: 1,
 * })
 * ```
 */
export interface CalendarOptions<Z = Date> {
  /**
   * Date engine. Omit it to borrow an installed date plugin, or to use
   * `V0PlainDateAdapter` when none is installed. An adapter you pass is not
   * replaced, and its `firstDayOfWeek` is not written.
   */
  adapter?: DateAdapter<Z>
  /** Namespace of an installed date plugin. @default 'v0:date' */
  namespace?: string
  /**
   * Visible month. `YYYY-MM`, or a day whose month is used. Omitted means the
   * current month, clamped to `min` and `max`. A writable ref is written as
   * `YYYY-MM` when the grid pages. Inside a component it is also written when
   * `min` or `max` clamps the month it opened on. A day token stays while the
   * page stays in that month. A getter or a readonly ref is not written.
   */
  month?: MaybeRefOrGetter<string | undefined>
  /**
   * Adjacent months to show, starting at `month`. `next` and `prev` still
   * move one month. Below 1 counts as 1. Above 12 counts as 12.
   *
   * @default 1
   */
  months?: MaybeRefOrGetter<number>
  /**
   * Selected day, or `{ start, end }` in range mode. A ref is written back.
   * A getter or a readonly ref is not. Inside a component, changing `mode`
   * clears it.
   */
  value?: MaybeRefOrGetter<CalendarValue>
  /**
   * `'single'` selects one day. `'range'` selects a start and an end.
   * A ref or getter is read on each interaction. Inside a component, changing
   * it clears the selection.
   *
   * @default 'single'
   */
  mode?: MaybeRefOrGetter<CalendarMode>
  /** `YYYY-MM-DD`. Days before it are disabled. */
  min?: MaybeRefOrGetter<string | undefined>
  /** `YYYY-MM-DD`. Days after it are disabled. */
  max?: MaybeRefOrGetter<string | undefined>
  /**
   * `true` disables every day. An array of `YYYY-MM-DD` days disables those
   * days. A function disables the days it returns true for. A bare function is
   * the predicate and is called with the ISO day, not passed through `toValue`.
   * Navigation still runs.
   *
   * @default false
   */
  disabled?: MaybeRefOrGetter<CalendarDisabled>
  /**
   * `select` and `unselect` no-op. Cells stay enabled, and paging still runs.
   *
   * @default false
   */
  readonly?: MaybeRefOrGetter<boolean>
  /**
   * Week start. `0` is Sunday. A finite number wins and is not written onto
   * the adapter. Omit it to follow the adapter, or an owned `locale`.
   */
  firstDayOfWeek?: MaybeRefOrGetter<number | undefined>
  /** Pad the grid to six rows. @default false */
  fixedWeeks?: MaybeRefOrGetter<boolean>
  /**
   * In single mode, clicking the selected day again does not clear it.
   * Another day still replaces it. `unselect()` no-ops. Range clicks ignore
   * this. Nothing is selected until the caller selects a day.
   *
   * @default false
   */
  mandatory?: MaybeRefOrGetter<boolean>
  /**
   * BCP 47 tag. Written onto the adapter only when this call constructs it,
   * which moves the weekday columns and the month label. A borrowed adapter
   * keeps its own locale.
   */
  locale?: MaybeRefOrGetter<string | undefined>
  /** Weekday column labels. @default 'narrow' */
  weekdayFormat?: CalendarWeekdayFormat
}

/**
 * Month grid and selection.
 *
 * @example
 * ```ts
 * const calendar = createCalendar({ month: '2026-08' })
 *
 * calendar.today()       // pages to today, selects nothing
 * calendar.selectToday() // selects today when that day is allowed
 * calendar.value.value
 * ```
 */
export interface CalendarContext {
  /** Visible pages, first month first. One page when `months` is 1. */
  pages: ComputedRef<CalendarMonth[]>
  /** The first visible page. */
  month: ComputedRef<CalendarMonth>
  /** Seven labels, rotated to the week start. */
  weekdays: ComputedRef<string[]>
  /** Localized month and year. Year 0 follows Intl, which numbers that year 1. */
  label: ComputedRef<string>
  /** `YYYY-MM`. */
  anchor: Readonly<Ref<string>>
  /** `YYYY-MM-DD` navigation follows. May sit on a disabled in-month day. */
  focused: Readonly<Ref<string>>
  /** ISO day, or `{ start, end }` in range mode. */
  value: Readonly<Ref<CalendarValue>>
  /** At the `min` month, or the first representable month. */
  isFirst: Readonly<Ref<boolean>>
  /** The last visible page is at the `max` month, or the last representable month. */
  isLast: Readonly<Ref<boolean>>
  /**
   * Selects an in-month day that is not disabled.
   * In single mode, a second click on that day clears it, unless `mandatory` is set.
   * In range mode, a later click sets the end or starts a new range.
   *
   * @example
   * ```ts
   * calendar.select('2026-08-12')
   * calendar.select('2026-08-12') // clears
   * ```
   */
  select: (iso: string) => void
  /** Clears the selection. No-ops when `mandatory` or `readonly` is set. */
  unselect: () => void
  /**
   * Pages to the current month and focuses today. Selects nothing.
   *
   * @example
   * ```ts
   * calendar.today()
   * calendar.value.value // unchanged
   * ```
   */
  today: () => void
  /**
   * Focuses today and selects it when that day is allowed.
   *
   * @example
   * ```ts
   * calendar.selectToday()
   * ```
   */
  selectToday: () => void
  /** Page to the next month, clamped to `max`. */
  next: () => void
  /** Page to the previous month, clamped to `min`. */
  prev: () => void
  /** Page by whole months. The last visible page stays within `min` and `max`. */
  step: (count: number) => void
  /** `YYYY-MM` or `YYYY-MM-DD`. Pages and focuses. */
  goto: (value: string) => void
  /**
   * Focus a day and leave the visible month where it is.
   * Home and End use this for a spill day already in the week.
   *
   * @example
   * ```ts
   * calendar.focus('2026-07-26')
   * calendar.anchor.value // unchanged
   * ```
   */
  focus: (iso: string) => void
  /**
   * The day `move` would focus. Does not page, and does not move focus.
   *
   * @example
   * ```ts
   * calendar.focus('2026-08-31')
   * calendar.aim('day', 1) // '2026-09-01'
   * calendar.anchor.value  // unchanged
   * ```
   */
  aim: (unit: CalendarUnit, amount: number) => string
  /**
   * Walks the focused day and pages when it leaves the visible months.
   * A step past `min` or `max` lands on that wall.
   */
  move: (unit: CalendarUnit, amount: number) => void
  /** Page to the `min` month. No-op when `min` is unset. */
  first: () => void
  /** Page to the `max` month. No-op when `max` is unset. */
  last: () => void
}

interface DateSource<Z> {
  adapter: DateAdapter<Z>
  locale: ComputedRef<string | undefined>
  firstDayOfWeek: ComputedRef<number>
}

function ordinal (anchor: string) {
  const parts = anchor.split('-')
  const year = Number(parts[0])
  const month = Number(parts[1])

  return year * 12 + month - 1
}

function key (value: number) {
  // `parseISO` only round-trips a 4-digit year. Outside that, the grid throws.
  const slot = clamp(value, FIRST_MONTH, LAST_MONTH)
  const year = Math.floor(slot / 12)

  return `${String(year).padStart(4, '0')}-${String(slot - year * 12 + 1).padStart(2, '0')}`
}

function shaped (value: unknown): value is string {
  return isString(value) && SHAPE.test(value)
}

function day (value: unknown): value is string {
  return shaped(value) && value.length >= 10
}

function sameMonth (current: unknown, target: string) {
  return isString(current) && current.slice(0, 7) === target
}

function monthToken (value: string) {
  // `2026-13` matches the shape, and `key` would roll it into the next year.
  const month = Number(value.slice(5, 7))

  if (month < 1 || month > 12) return undefined

  return value.slice(0, 7)
}

function weekIndex (day: number) {
  // `NaN` and `Infinity` pass `isNumber` and collapse the grid to `NaN` cells.
  if (!Number.isFinite(day)) return 0

  const index = Math.trunc(day) % 7

  return index < 0 ? index + 7 : index
}

/**
 * Gregorian month grid.
 *
 * Selection lives here. Pass `mode: 'range'` for a start and end on the same
 * grid. `today()` pages and focuses without selecting. `selectToday()` selects
 * when the day is allowed.
 *
 * @param options Month, selection, and bounds.
 * @returns The calendar context.
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-calendar
 *
 * @example
 * ```ts
 * const calendar = createCalendar({
 *   month: '2026-02',
 *   firstDayOfWeek: 0,
 * })
 *
 * calendar.month.value.weeks.length // 4
 * ```
 */
export function createCalendar<Z> (
  options: CalendarOptions<Z> & { adapter: DateAdapter<Z> },
): CalendarContext
export function createCalendar (options?: CalendarOptions<Date>): CalendarContext
export function createCalendar<Z = Date> (options: CalendarOptions<Z> = {}): CalendarContext {
  const {
    adapter: provided,
    namespace = 'v0:date',
    month,
    months,
    value: source,
    mode = 'single',
    min,
    max,
    disabled,
    readonly,
    firstDayOfWeek,
    fixedWeeks,
    mandatory = false,
    locale,
    weekdayFormat = 'narrow',
  } = options

  const resolved = resolveAdapter(provided, namespace)
  const adapter = resolved.adapter
  const owned = resolved.owned
  const context = resolved.context

  function limit (value: MaybeRefOrGetter<string | undefined> | undefined) {
    const iso = toValue(value)

    // A month token is not a day. An impossible day must not become focus:
    // `step` and `move` parse it, and `parseISO` throws.
    if (!day(iso) || !adapter.isValid(iso)) return undefined

    return iso
  }

  // Class field. A locale write also changes the adapter's week start, which
  // the grid must read through a ref or the columns stay on the old start.
  const ownedWeek = shallowRef(adapter.firstDayOfWeek)

  if (owned && !isUndefined(locale)) {
    function applyLocale () {
      const next = toValue(locale)

      if (isString(next) && adapter.locale !== next) adapter.locale = next

      ownedWeek.value = adapter.firstDayOfWeek
    }

    applyLocale()

    if (getCurrentScope()) watchEffect(applyLocale)
  }

  function floor () {
    const value = limit(min)

    return isUndefined(value) ? Number.NEGATIVE_INFINITY : ordinal(value.slice(0, 7))
  }

  function ceiling () {
    const value = limit(max)

    return isUndefined(value) ? Number.POSITIVE_INFINITY : ordinal(value.slice(0, 7))
  }

  function wall (value: string) {
    return key(clamp(ordinal(value), floor(), ceiling()))
  }

  function bound (iso: string) {
    const low = limit(min)
    const high = limit(max)

    if (!isUndefined(low) && iso < low) return low
    if (!isUndefined(high) && iso > high) return high

    return iso
  }

  function currentIso () {
    // No-arg `date()` is the epoch on the server. Pass the clock so an
    // omitted month is today there too. `toISO` is the public day string.
    const today = adapter.date(new Date())

    if (isNull(today)) return '1970-01-01'

    const iso = adapter.toISO(today)

    return adapter.isValid(iso) ? iso : '1970-01-01'
  }

  const now = shallowRef(currentIso())

  // No scope means the midnight interval cannot be stopped.
  if (IN_BROWSER && getCurrentScope()) {
    const timer = useTimer(() => {
      now.value = currentIso()
    }, {
      duration: () => untilMidnight(adapter),
      repeat: true,
    })

    timer.start()
  }

  function entry (value: string) {
    return bound(now.value.startsWith(value) ? now.value : `${value}-01`)
  }

  const opening = toValue(month)
  const opened = shaped(opening) ? monthToken(opening) : undefined
  const anchor = shallowRef(wall(opened ?? now.value.slice(0, 7)))
  const focused = shallowRef(entry(anchor.value))

  function shiftMonth (iso: string, count: number) {
    return adapter.toISO(adapter.addMonths(adapter.parseISO(iso), count))
  }

  function carry (value: string) {
    const delta = ordinal(value) - ordinal(focused.value.slice(0, 7))
    const shifted = shiftMonth(focused.value, delta)

    return shifted.startsWith(value) ? bound(shifted) : entry(value)
  }

  function place (target: string) {
    anchor.value = target
    write(month, target, current => sameMonth(current, target))
  }

  function goto (value: string) {
    if (!shaped(value)) return

    const token = monthToken(value)

    if (isUndefined(token)) return
    if (value.length > 7 && !adapter.isValid(value)) return

    const target = wall(token)

    focused.value = value.length > 7 && value.startsWith(target) ? bound(value) : entry(target)
    place(target)
  }

  function focus (value: string) {
    if (!day(value) || !adapter.isValid(value)) return

    focused.value = value
  }

  function span () {
    const value = toValue(months)

    if (!isNumber(value) || !Number.isFinite(value)) return 1

    return clamp(Math.floor(value), 1, MONTH_CAP)
  }

  function covers (token: string) {
    const slot = ordinal(token)
    const start = ordinal(anchor.value)

    return slot >= start && slot < start + span()
  }

  function reveal (token: string) {
    if (covers(token)) return

    const slot = ordinal(token)
    const start = ordinal(anchor.value)

    place(slot < start ? token : key(slot - span() + 1))
  }

  function step (count: number) {
    const start = ordinal(anchor.value)
    const size = span()
    let next = start + count

    if (count > 0) {
      const room = Math.min(ceiling(), LAST_MONTH) - size + 1

      if (start >= room) return
      if (next > room) next = room
    } else if (count < 0) {
      const room = Math.max(floor(), FIRST_MONTH)

      if (start <= room) return
      if (next < room) next = room
    }

    const target = key(next)

    // The month did not change. A spill day past max, or before min, stays put.
    if (target === anchor.value) return

    place(target)
  }

  function aim (unit: CalendarUnit, amount: number): string {
    const from = adapter.parseISO(focused.value)
    let to: Z

    switch (unit) {
      case 'month': {
        to = adapter.addMonths(from, amount)
        break
      }
      case 'year': {
        to = adapter.addYears(from, amount)
        break
      }
      case 'week': {
        to = adapter.addDays(from, amount * 7)
        break
      }
      default: {
        to = adapter.addDays(from, amount)
      }
    }

    const iso = adapter.toISO(to)
    let edge: string

    if (!day(iso) || !adapter.isValid(iso)) {
      edge = amount < 0
        ? (limit(min) ?? '0000-01-01')
        : (limit(max) ?? '9999-12-31')
    } else {
      edge = bound(iso)
    }

    // A wall behind the focused day is not a destination. `move` stays put.
    const behind = (amount > 0 && edge < focused.value)
      || (amount < 0 && edge > focused.value)

    if (behind) return focused.value

    return edge
  }

  function move (unit: CalendarUnit, amount: number) {
    const from = adapter.parseISO(focused.value)
    let to: Z

    switch (unit) {
      case 'month': {
        to = adapter.addMonths(from, amount)
        break
      }
      case 'year': {
        to = adapter.addYears(from, amount)
        break
      }
      case 'week': {
        to = adapter.addDays(from, amount * 7)
        break
      }
      default: {
        to = adapter.addDays(from, amount)
      }
    }

    const iso = adapter.toISO(to)

    // The wall ahead is the stop. A wall behind the focused day (a spill
    // day already past max, or before min) would move focus the wrong way.
    function stopAt (target: string) {
      const behind = (amount > 0 && target < focused.value)
        || (amount < 0 && target > focused.value)

      if (!behind) goto(target)
    }

    // `key` only emits a 4-digit year. An expanded year can still be valid
    // to the adapter, and slicing it is not a month the grid can parse.
    // Stop on the bound day when one is set, otherwise the rail day.
    if (!day(iso) || !adapter.isValid(iso)) {
      const edge = amount < 0
        ? (limit(min) ?? '0000-01-01')
        : (limit(max) ?? '9999-12-31')

      stopAt(edge)

      return
    }

    const landed = bound(iso)

    if (landed !== iso) {
      stopAt(landed)

      return
    }

    focused.value = iso

    reveal(iso.slice(0, 7))
  }

  function ranged () {
    return toValue(mode) === 'range'
  }

  const selection = shallowRef<CalendarValue>(undefined)

  function assign (incoming: CalendarValue) {
    if (ranged()) {
      const next = readRange(incoming)
      const current = selection.value

      if (!(isObject(current) && current.start === next.start && current.end === next.end)) {
        selection.value = next
      }

      // `marked` paints the sorted ends. A reversed controlled value has to
      // land in that order too, or the field text stays backwards.
      if (isObject(incoming) && (incoming.start !== next.start || incoming.end !== next.end)) {
        write(source, next, held => sameValue(held, next))
      }

      return
    }

    const next = isString(incoming) ? incoming : undefined

    if (selection.value === next) return

    selection.value = next
  }

  function commit (incoming: CalendarValue) {
    assign(incoming)

    const outgoing = selection.value

    write(source, outgoing, current => sameValue(current, outgoing))
  }

  assign(toValue(source))

  function weekStartOf (date: Z, first: number) {
    const diff = (adapter.toJsDate(date).getDay() - first + 7) % 7

    return adapter.startOfDay(adapter.addDays(date, -diff))
  }

  function resolvedFirst () {
    const explicit = toValue(firstDayOfWeek)

    if (isNumber(explicit) && Number.isFinite(explicit)) return weekIndex(explicit)
    if (context) return weekIndex(context.firstDayOfWeek.value)

    return weekIndex(owned ? ownedWeek.value : adapter.firstDayOfWeek)
  }

  function resolvedLocale () {
    if (context) {
      const value = context.locale.value

      if (isString(value)) return value
    }

    if (owned) {
      const value = toValue(locale)

      if (isString(value)) return value
    }

    return adapter.locale
  }

  function closed (iso: string) {
    // toValue invokes a function. A bare predicate must run with the day.
    // A getter may return a boolean, a day list, or a predicate.
    const value = isFunction(disabled) ? disabled(iso) : toValue(disabled)

    if (isArray(value)) return value.includes(iso)
    if (isFunction(value)) return value(iso) === true

    return value === true
  }

  function walled (iso: string) {
    const low = limit(min)
    const high = limit(max)

    return (!isUndefined(low) && iso < low) || (!isUndefined(high) && iso > high)
  }

  function marked (iso: string): CalendarCell['mark'] {
    const current = selection.value

    if (ranged()) {
      if (!isObject(current)) return undefined

      const start = current.start
      const end = current.end

      // An end with no start is still that one day.
      if (!isString(start)) return isString(end) && iso === end ? 'day' : undefined
      if (!isString(end) || start === end) return iso === start ? 'day' : undefined

      const ends = [start, end].toSorted()
      const low = ends[0] ?? start
      const high = ends[1] ?? end

      if (iso === low) return 'start'
      if (iso === high) return 'end'
      if (iso > low && iso < high) return 'between'

      return undefined
    }

    return iso === current ? 'day' : undefined
  }

  function page (value: string): CalendarMonth {
    const first = resolvedFirst()
    const fixed = toValue(fixedWeeks) === true
    const cursor = adapter.parseISO(`${value}-01`)
    const start = weekStartOf(adapter.startOfMonth(cursor), first)
    const end = adapter.endOfDay(adapter.addDays(weekStartOf(adapter.endOfMonth(cursor), first), 6))
    const today = now.value
    const weekend = new Set(
      isFunction(adapter.weekendDays) ? adapter.weekendDays(resolvedLocale()) : [0, 6],
    )
    let current = start
    const weeks: CalendarCell[][] = []

    while (weeks.length < 6) {
      if (adapter.isAfter(current, end) && !fixed) break

      const week: CalendarCell[] = []

      for (let index = 0; index < 7; index++) {
        const iso = adapter.toISO(current)
        // `10000-01-01` sorts before `9999-12-31`, so `walled` cannot close it.
        const round = day(iso)
        const mark = round ? marked(iso) : undefined

        week.push({
          iso,
          day: adapter.getDate(current),
          outside: !round || !iso.startsWith(value),
          disabled: !round || closed(iso) || walled(iso),
          today: round && iso === today,
          selected: !isUndefined(mark),
          mark,
          focused: false,
          weekend: weekend.has(adapter.toJsDate(current).getDay()),
        })

        current = adapter.addDays(current, 1)
      }

      weeks.push(week)
    }

    return {
      anchor: value,
      label: adapter.format(adapter.startOfMonth(cursor), 'monthAndYear'),
      weeks,
    }
  }

  const pages = computed(() => {
    // Locale is a class field. Read the ref so a plugin locale change rebuilds the titles.
    void resolvedLocale()

    const start = ordinal(anchor.value)
    const count = span()
    const list: CalendarMonth[] = []

    for (let index = 0; index < count; index++) {
      const token = key(start + index)

      // `key` cannot name a month past December 9999. A second copy is the same grid.
      if (list.at(-1)?.anchor === token) break

      list.push(page(token))
    }

    const covered = new Set<string>()

    for (const item of list) {
      for (const week of item.weeks) {
        for (const cell of week) {
          if (!cell.outside) covered.add(cell.iso)
        }
      }
    }

    const current = focused.value

    for (const item of list) {
      for (const week of item.weeks) {
        for (const cell of week) {
          const round = day(cell.iso)

          cell.focused = round && cell.iso === current && (covered.has(cell.iso) ? !cell.outside : true)
        }
      }
    }

    return list
  })

  const shown = computed(() => pages.value[0] ?? page(anchor.value))

  const weekdays = computed(() => {
    const first = resolvedFirst()
    const formatter = new Intl.DateTimeFormat(resolvedLocale(), { weekday: weekdayFormat })

    return Array.from({ length: 7 }, (_, index) => {
      return formatter.format(new Date(2015, 0, 4 + ((index + first) % 7)))
    })
  })

  const label = computed(() => shown.value.label)

  function find (iso: string) {
    let spill: CalendarCell | undefined

    for (const item of pages.value) {
      for (const week of item.weeks) {
        for (const cell of week) {
          if (cell.iso !== iso) continue
          if (!cell.outside) return cell

          spill ??= cell
        }
      }
    }

    return spill
  }

  function select (iso: string) {
    if (toValue(readonly) === true) return

    const cell = find(iso)

    if (!cell || cell.outside || cell.disabled) return

    focused.value = iso

    if (ranged()) {
      const current = selection.value
      const start = isObject(current) ? current.start : undefined
      const end = isObject(current) ? current.end : undefined

      // An end with no start is a range waiting for the other day.
      // A click before that end fills the start. A later click swaps.
      if (!isString(start) && isString(end)) {
        commit(iso > end ? { start: end, end: iso } : { start: iso, end })

        return
      }

      if (!isString(start) || isString(end)) {
        commit({ start: iso })

        return
      }

      if (iso < start) {
        commit({ start: iso })

        return
      }

      commit({ start, end: iso })

      return
    }

    if (selection.value === iso && toValue(mandatory) !== true) {
      commit(undefined)

      return
    }

    commit(iso)
  }

  function unselect () {
    if (toValue(readonly) === true || toValue(mandatory) === true) return

    commit(undefined)
  }

  function today () {
    goto(now.value)
  }

  function selectToday () {
    today()
    select(now.value)
  }

  if (getCurrentScope()) {
    // A day that is still on screen stays there. A day that falls off shifts by
    // the same number of months as the anchor. Shrinking `months` brings the
    // focused month back into the window.
    watch(() => [anchor.value, span()] as const, (current, previous) => {
      const token = focused.value.slice(0, 7)

      if (covers(token)) return

      const prior = previous?.[0]

      if (isUndefined(prior) || prior === current[0]) {
        reveal(token)

        return
      }

      const landed = bound(shiftMonth(focused.value, ordinal(current[0]) - ordinal(prior)))

      focused.value = covers(landed.slice(0, 7)) ? landed : carry(current[0])
    }, { flush: 'sync' })

    if (!isUndefined(month)) {
      // The anchor is already clamped, so a non-immediate watch would leave
      // the ref on the month from before `min` / `max`.
      watch(() => toValue(month), incoming => {
        if (!shaped(incoming)) return

        const token = monthToken(incoming)

        if (isUndefined(token)) return

        place(wall(token))
      }, { immediate: true })
    }

    watch(() => [limit(min), limit(max)] as const, () => {
      const next = wall(anchor.value)

      if (next !== anchor.value) {
        place(next)

        return
      }

      const landed = bound(focused.value)

      if (landed !== focused.value) focused.value = landed
    })

    if (!isUndefined(source)) {
      // Sync so a field commit and a grid click in the same turn read one range.
      // A pre flush still has the previous ends when `select` runs.
      watch(() => toValue(source), assign, { flush: 'sync' })
    }

    // Sync so a select or value write later in the same turn survives the clear.
    watch(() => ranged(), () => {
      commit(undefined)
    }, { flush: 'sync' })
  }

  return {
    pages,
    month: shown,
    weekdays,
    label,
    anchor,
    focused,
    value: selection,
    isFirst: toRef(() => {
      const slot = ordinal(anchor.value)

      return slot <= floor() || slot <= FIRST_MONTH
    }),
    isLast: toRef(() => {
      const slot = ordinal(anchor.value) + span() - 1

      return slot >= ceiling() || slot >= LAST_MONTH
    }),
    select,
    unselect,
    today,
    selectToday,
    next: () => step(1),
    prev: () => step(-1),
    step,
    goto,
    focus,
    aim,
    move,
    first: () => {
      const low = limit(min)

      if (!isUndefined(low)) goto(low.slice(0, 7))
    },
    last: () => {
      const high = limit(max)

      if (!isUndefined(high)) goto(high.slice(0, 7))
    },
  }
}

function resolveAdapter<Z> (
  provided: DateAdapter<Z> | undefined,
  namespace: string,
): { adapter: DateAdapter<Z>, owned: boolean, context: DateSource<Z> | undefined } {
  if (provided) {
    return { adapter: provided, owned: false, context: undefined }
  }

  if (hasInjectionContext()) {
    const installed = useContext<DateSource<Z> | null>(namespace, null)

    if (!isNull(installed)) {
      return { adapter: installed.adapter, owned: false, context: installed }
    }
  }

  return {
    adapter: new V0PlainDateAdapter() as unknown as DateAdapter<Z>,
    owned: true,
    context: undefined,
  }
}

function write<T> (
  source: MaybeRefOrGetter<T> | undefined,
  next: T,
  same?: (current: T) => boolean,
) {
  if (!isRef(source) || isReadonly(source)) return

  const current = source as unknown as Ref<T>

  if (same?.(current.value)) return

  // ComputedRef shares the Ref shape and keeps `value` readonly. The runtime
  // check does not drop it, so the write goes through a cast.
  current.value = next
}

function untilMidnight<Z> (adapter: DateAdapter<Z>) {
  const current = adapter.date()

  if (isNull(current)) return 86_400_000

  // Add the day from midnight. The current hour may not exist tomorrow
  // (a spring-forward gap), and `addDays` would then skip that date.
  const now = adapter.toJsDate(current).getTime()
  const next = adapter.startOfDay(adapter.addDays(adapter.startOfDay(current), 1))
  const ms = adapter.toJsDate(next).getTime() - now

  // An equal stamp is a frozen day, not a real midnight. Leave it on the
  // one-day wait. Anything else may still be the wrong instant: a fall-back
  // can repeat an hour (the stamp lands behind the clock) or hand the
  // local date back before that stamp (the clock falls to yesterday).
  if (ms === 0) return 86_400_000

  const sooner = untilNextDay(adapter, current, now)

  if (ms > 0 && sooner >= ms) return ms

  return sooner > 0 ? sooner : 86_400_000
}

function untilNextDay<Z> (adapter: DateAdapter<Z>, current: Z, now: number) {
  const day = adapter.toISO(current)
  const span = 36 * 3_600_000
  const step = 60_000
  const limit = now + span
  let prev = now

  for (let t = now + step; t <= limit; t += step) {
    if (sameDay(adapter, t, day)) {
      prev = t
      continue
    }

    return refineDay(adapter, day, prev, t) - now
  }

  if (!sameDay(adapter, limit, day)) return refineDay(adapter, day, prev, limit) - now

  return 86_400_000
}

function sameDay<Z> (adapter: DateAdapter<Z>, ms: number, day: string) {
  const at = adapter.date(new Date(ms))

  return isNull(at) || adapter.toISO(at) === day
}

function refineDay<Z> (adapter: DateAdapter<Z>, day: string, lo: number, hi: number) {
  let low = lo
  let high = hi

  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2)

    if (sameDay(adapter, mid, day)) low = mid
    else high = mid
  }

  return high
}

function readRange (value: CalendarValue): CalendarRange {
  if (!isObject(value)) return {}

  const start = isString(value.start) ? value.start : undefined
  const end = isString(value.end) ? value.end : undefined

  // `commit` and `edge` already swap. A stored range uses that same order.
  if (isString(start) && isString(end) && end < start) {
    return { start: end, end: start }
  }

  return { start, end }
}

function sameValue (left: CalendarValue, right: CalendarValue) {
  if (isString(left) || isUndefined(left)) return left === right
  if (!isObject(left) || !isObject(right)) return false

  return left.start === right.start && left.end === right.end
}
