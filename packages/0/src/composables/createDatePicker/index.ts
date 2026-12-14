/**
 * @module createDatePicker
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-date-picker
 *
 * @remarks
 * Field, open state, and presets around `createCalendar`. The grid still owns
 * selection, paging, and which days can be chosen. The field speaks
 * `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` for a range (`YYYY-MM-DD/` while
 * the end is open, `/YYYY-MM-DD` while only the end is set). There is no format string: the plain date adapter ignores
 * one.
 *
 * `disabled` is the control. Days are `days`, forwarded as the grid's
 * `disabled`. `apply` writes the model in one shot. `select` only accepts a
 * day on the visible page, and a second click clears it.
 *
 * @example
 * ```ts
 * import { shallowRef } from 'vue'
 * import { createDatePicker } from '@vuetify/v0'
 *
 * const value = shallowRef<string | undefined>('2026-08-04')
 * const picker = createDatePicker({ value, month: '2026-08' })
 *
 * picker.edit('2026-08-12')
 * picker.commit()
 * picker.apply('today')
 * ```
 */

// Composables
import { createCalendar } from '#v0/composables/createCalendar'
import { useContext } from '#v0/composables/createContext'
import { createInput } from '#v0/composables/createInput'
import { useLocale } from '#v0/composables/useLocale'
import { useTimer } from '#v0/composables/useTimer'

// Adapters
import { V0PlainDateAdapter } from '#v0/composables/useDate/adapters/plain'

// Transformers
import { toArray } from '#v0/composables/toArray'

// Globals
import { IN_BROWSER } from '#v0/constants/globals'

// Utilities
import { isArray, isFunction, isNull, isObject, isString, isUndefined } from '#v0/utilities'
import { computed, getCurrentScope, hasInjectionContext, isReadonly, isRef, shallowRef, toRef, toValue, watch } from 'vue'

// Types
import type { CalendarContext, CalendarDisabled, CalendarMode, CalendarValue, CalendarWeekdayFormat } from '#v0/composables/createCalendar'
import type { InputContext, InputOptions } from '#v0/composables/createInput'
import type { DateContext } from '#v0/composables/useDate'
import type { DateAdapter } from '#v0/composables/useDate/adapters'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

const DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * A named selection. `value` may be the selection, or a function of today's
 * `YYYY-MM-DD`. Built-in presets are resolved for the current day.
 *
 * @example
 * ```ts
 * const presets = [
 *   { id: 'week', label: 'This week', value: { start: '2026-08-02', end: '2026-08-08' } },
 * ]
 * ```
 */
export interface DatePreset {
  /** Stable id passed to `apply`. */
  id: string
  /** Text for a preset control. Not a locale-catalog key. */
  label: string
  /** Selection, or a function of today's `YYYY-MM-DD`. */
  value: CalendarValue | ((today: string) => CalendarValue)
}

/**
 * Options for `createDatePicker`.
 *
 * @example
 * ```ts
 * const picker = createDatePicker({
 *   mode: 'range',
 *   month: '2026-08',
 *   min: '2026-08-01',
 *   max: '2026-08-31',
 *   days: iso => iso === '2026-08-15',
 *   close: true,
 * })
 * ```
 */
export interface DatePickerOptions<Z = Date> extends Omit<InputOptions<CalendarValue>, 'value' | 'dirty' | 'equals' | 'disabled' | 'readonly'> {
  /**
   * Date engine. Omit it to let the grid borrow an installed date plugin, or
   * construct `V0PlainDateAdapter`. An adapter passed in is not asked to
   * follow `locale`.
   */
  adapter?: DateAdapter<Z>
  /** Namespace of an installed date plugin. @default 'v0:date' */
  namespace?: string
  /** Visible month, forwarded to the grid. */
  month?: MaybeRefOrGetter<string | undefined>
  /**
   * Adjacent months, forwarded to the grid. Below 1 counts as 1.
   * Above 12 counts as 12. @default 1
   */
  months?: MaybeRefOrGetter<number>
  /**
   * Selected day, or `{ start, end }` in range mode. A writable ref is shared
   * with the grid. A getter is read once.
   */
  value?: MaybeRefOrGetter<CalendarValue>
  /**
   * `'single'` selects one day. `'range'` selects a start and an end.
   * Changing it clears the selection. @default 'single'
   */
  mode?: MaybeRefOrGetter<CalendarMode>
  /** `YYYY-MM-DD`. Days before it are refused. */
  min?: MaybeRefOrGetter<string | undefined>
  /** `YYYY-MM-DD`. Days after it are refused. */
  max?: MaybeRefOrGetter<string | undefined>
  /**
   * Days the grid refuses. `true` refuses every day. An array refuses those
   * `YYYY-MM-DD` days. A function refuses the days it returns true for.
   * This is not the control's `disabled`.
   *
   * @default false
   */
  days?: MaybeRefOrGetter<CalendarDisabled | undefined>
  /**
   * Control flag. Blocks open, commit, apply, and selection. The grid treats
   * it as readonly, so paging still runs.
   *
   * @default false
   */
  disabled?: MaybeRefOrGetter<boolean>
  /**
   * Blocks commit, apply, and selection. The popover can still open.
   *
   * @default false
   */
  readonly?: MaybeRefOrGetter<boolean>
  /** Week start. `0` is Sunday. */
  firstDayOfWeek?: MaybeRefOrGetter<number | undefined>
  /** Pad the grid to six rows. @default false */
  fixedWeeks?: MaybeRefOrGetter<boolean>
  /**
   * A selected day cannot be cleared. Range clicks ignore this.
   *
   * @default false
   */
  mandatory?: MaybeRefOrGetter<boolean>
  /**
   * BCP 47 tag. The grid writes it onto the adapter only when the grid
   * constructed that adapter.
   */
  locale?: MaybeRefOrGetter<string | undefined>
  /** Weekday column labels. @default 'narrow' */
  weekdayFormat?: CalendarWeekdayFormat
  /**
   * Popover open state. A writable ref is shared with the caller.
   * @default false
   */
  open?: MaybeRefOrGetter<boolean>
  /**
   * Omit for the built-in set. `false` or `[]` for none. An array replaces
   * the built-in set. Single: today. Range: today, the last 7 days, this month.
   * Those spans are Gregorian civil days.
   */
  presets?: MaybeRefOrGetter<readonly DatePreset[] | false | undefined>
  /**
   * Close after the selection becomes complete. A clear, a page, and the
   * value already held at creation do not close it.
   *
   * @default true
   */
  close?: MaybeRefOrGetter<boolean>
}

/**
 * Calendar grid plus the field, presets, and open state.
 *
 * @example
 * ```ts
 * const picker = createDatePicker({ month: '2026-08' })
 *
 * picker.show()
 * picker.edit('2026-08-12')
 * picker.commit()
 * picker.text.value // '2026-08-12'
 * ```
 */
export interface DatePickerContext extends CalendarContext {
  /** Whether the popover is open. */
  open: Ref<boolean>
  /** Canonical field text for the current selection. */
  text: Readonly<Ref<string>>
  /** Text the field is editing. `commit` parses it. */
  draft: Readonly<Ref<string>>
  /**
   * Increments on every `reset`, including one that restores the same value.
   * A start or end field watches it to drop an edit that never committed.
   *
   * @example
   * ```ts
   * const picker = createDatePicker()
   *
   * picker.input.reset()
   * picker.resets.value // 1
   * ```
   */
  resets: Readonly<Ref<number>>
  /** Built-in presets, the caller's list, or none. */
  presets: ComputedRef<readonly DatePreset[]>
  /** Control disabled. Days use `days`. */
  isDisabled: Readonly<Ref<boolean>>
  /** Control readonly. A disabled control is not readonly. */
  isReadonly: Readonly<Ref<boolean>>
  /** Validation for the calendar value. `reset` does not write while blocked. */
  input: InputContext<CalendarValue>
  /**
   * Replace the draft. Clears a parse error.
   *
   * @example
   * ```ts
   * picker.edit('2026-08-12')
   * picker.draft.value // '2026-08-12'
   * ```
   */
  edit: (raw: string) => void
  /**
   * Parse the draft into the selection. An empty draft clears, unless
   * `mandatory` or the control is blocked. A day the grid would refuse does
   * not write.
   *
   * @example
   * ```ts
   * picker.edit('2026-08-12')
   * picker.commit() // true
   * picker.edit('nope')
   * picker.commit() // false
   * ```
   */
  commit: () => boolean
  /**
   * Set one side of a range. Swaps the ends when the later day comes first.
   * An empty string clears that side. Clearing the last side clears the
   * range, unless it is mandatory. Returns false in single mode, or when
   * the day is refused.
   *
   * @example
   * ```ts
   * const picker = createDatePicker({ mode: 'range' })
   *
   * picker.edge('start', '2026-08-20')
   * picker.edge('end', '2026-08-10')
   * picker.text.value // '2026-08-10/2026-08-20'
   * ```
   */
  edge: (side: 'start' | 'end', raw: string) => boolean
  /**
   * Write a preset onto the model and page to its start, or to its end when
   * the range has no start. Reversed ends are stored in order. Refuses a
   * preset whose ends the grid would refuse. Does not call `select`.
   *
   * @example
   * ```ts
   * picker.apply('today')
   * picker.apply('missing') // false
   * ```
   */
  apply: (id: string) => boolean
  /** Open the popover. No-op while disabled. */
  show: () => void
  /** Close the popover. */
  hide: () => void
  /** `hide` when open, otherwise `show`. */
  toggle: () => void
}

/**
 * Picker around a month grid.
 *
 * @param options Field, bounds, presets, and the grid's month.
 * @returns The calendar context, the field, and the open state.
 *
 * @see https://0.vuetifyjs.com/composables/forms/create-date-picker
 *
 * @example
 * ```ts
 * import { shallowRef } from 'vue'
 * import { createDatePicker } from '@vuetify/v0'
 *
 * const value = shallowRef<string | undefined>()
 * const picker = createDatePicker({ value, required: true })
 *
 * picker.show()
 * picker.edit('2026-08-12')
 * picker.commit()
 * ```
 */
export function createDatePicker<Z> (
  options: DatePickerOptions<Z> & { adapter: DateAdapter<Z> },
): DatePickerContext
export function createDatePicker (options?: DatePickerOptions<Date>): DatePickerContext
export function createDatePicker<Z = Date> (options: DatePickerOptions<Z> = {}): DatePickerContext {
  const {
    adapter,
    namespace = 'v0:date',
    month,
    months,
    value,
    mode = 'single',
    min,
    max,
    days,
    disabled = false,
    readonly: _readonly = false,
    firstDayOfWeek,
    fixedWeeks,
    mandatory = false,
    locale,
    weekdayFormat,
    open: opened,
    presets: given,
    close = true,
    error = false,
    errorMessages,
    ...rest
  } = options

  const model = writable(value, undefined)
  const open = writable(opened, false)
  const invalid = shallowRef(false)
  const draft = shallowRef('')
  const rev = shallowRef(0)
  const resets = shallowRef(0)

  // Handing an installed adapter to the grid marks it caller-owned, which
  // drops the plugin's live locale and week start. The clock still uses
  // that same instance. A caller-supplied adapter is the one exception.
  const clock = adapter ?? borrow(namespace)
  let plain: V0PlainDateAdapter | undefined

  function own () {
    if (isUndefined(plain)) plain = new V0PlainDateAdapter()

    return plain
  }

  const guarded = computed({
    get: () => model.value,
    set: (next: CalendarValue) => {
      if (blocked()) return

      model.value = next
    },
  })

  // An omitted `days` prop is a ref of undefined. The grid reads that as no disabled days.
  const grid = {
    namespace,
    month,
    months,
    // The raw model. A mode change clears through the grid's commit, and the
    // guarded setter would drop that write while disabled or readonly.
    // select already no-ops in that state.
    value: model,
    mode,
    min,
    max,
    disabled: days as MaybeRefOrGetter<CalendarDisabled> | undefined,
    readonly: () => toValue(_readonly) === true || toValue(disabled) === true,
    firstDayOfWeek,
    fixedWeeks,
    mandatory,
    locale,
    weekdayFormat,
  }

  const calendar = isUndefined(adapter)
    ? createCalendar(grid)
    : createCalendar({ ...grid, adapter })

  draft.value = textOf(calendar.value.value)

  const catalog = useLocale()

  const input = createInput<CalendarValue>({
    ...rest,
    value: guarded,
    disabled,
    readonly: _readonly,
    error: () => toValue(error) === true || invalid.value,
    errorMessages: () => {
      const manual = toValue(errorMessages)
      const messages = isUndefined(manual) ? [] : toArray(manual)

      if (!invalid.value) return messages

      return [...messages, catalog.ti('DatePicker.invalid') ?? 'Invalid date']
    },
    equals: (left, right) => textOf(left) === textOf(right),
    // A cleared range is `{}`, which a presence check treats as filled.
    dirty: value => textOf(value) !== '',
  })

  const presets = computed(() => {
    void rev.value

    const provided = toValue(given)

    if (provided === false) return []
    if (isArray(provided)) return provided

    const today = todayIso()

    return toValue(mode) === 'range' ? rangePresets(today) : singlePresets(today)
  })

  const text = toRef(() => textOf(calendar.value.value))
  const isDisabled = toRef(() => toValue(disabled) === true)
  const isReadonly = toRef(() => toValue(_readonly) === true)

  function blocked () {
    return toValue(disabled) === true || toValue(_readonly) === true
  }

  function ranged () {
    return toValue(mode) === 'range'
  }

  function limit (source: MaybeRefOrGetter<string | undefined> | undefined) {
    const iso = toValue(source)

    if (!real(iso)) return undefined

    return iso
  }

  function allowed (iso: string) {
    if (!real(iso)) return false

    const low = limit(min)
    const high = limit(max)

    if (isString(low) && iso < low) return false
    if (isString(high) && iso > high) return false

    // toValue invokes a function. A bare predicate must run with the day.
    const flag = isFunction(days) ? days(iso) : toValue(days)

    if (isArray(flag)) return !flag.includes(iso)
    if (isFunction(flag)) return flag(iso) !== true

    return flag !== true
  }

  function todayIso () {
    if (isUndefined(clock)) return isoOf(own())

    return isoOf(clock)
  }

  function edit (raw: string) {
    invalid.value = false
    draft.value = raw
  }

  // The grid drops a write whose ends already match, so the field watch
  // does not run. The draft still has to show the canonical text.
  function canon () {
    invalid.value = false
    draft.value = textOf(model.value)
  }

  function commitDay (raw: string) {
    if (!allowed(raw)) {
      invalid.value = true

      return false
    }

    // `select` clears a day that is already selected. A typed commit keeps it,
    // and writing the model back in the same turn does not restore the grid:
    // the source watch sees no net change.
    if (calendar.value.value === raw) {
      calendar.goto(raw)
      canon()

      return true
    }

    calendar.goto(raw)
    calendar.select(raw)

    if (calendar.value.value === raw) {
      canon()

      return true
    }

    invalid.value = true

    return false
  }

  function commitRange (raw: string) {
    const parts = raw.split('/')

    if (parts.length !== 2) {
      invalid.value = true

      return false
    }

    const left = parts[0] ?? ''
    const right = parts[1] ?? ''

    if (right === '') {
      if (!allowed(left)) {
        invalid.value = true

        return false
      }

      model.value = { start: left }
      calendar.goto(left)
      canon()

      return true
    }

    if (left === '') {
      if (!allowed(right)) {
        invalid.value = true

        return false
      }

      model.value = { end: right }
      calendar.goto(right)
      canon()

      return true
    }

    if (!allowed(left) || !allowed(right)) {
      invalid.value = true

      return false
    }

    const ordered = right < left
      ? { start: right, end: left }
      : { start: left, end: right }

    model.value = ordered
    calendar.goto(ordered.start ?? left)
    canon()

    return true
  }

  function commit () {
    if (blocked()) return false

    const raw = draft.value.trim()

    if (raw === '') {
      if (toValue(mandatory) === true) {
        invalid.value = true

        return false
      }

      calendar.unselect()
      canon()

      return true
    }

    if (ranged()) return commitRange(raw)

    return commitDay(raw)
  }

  function edge (side: 'start' | 'end', raw: string) {
    if (!ranged() || blocked()) return false

    const iso = raw.trim()

    if (iso === '') return clearSide(side)

    if (!allowed(iso)) {
      invalid.value = true

      return false
    }

    const current = isObject(model.value) ? model.value : {}
    let start = side === 'start' ? iso : (isString(current.start) ? current.start : undefined)
    let end = side === 'end' ? iso : (isString(current.end) ? current.end : undefined)

    if (isString(start) && isString(end) && end < start) {
      const swap = start

      start = end
      end = swap
    }

    model.value = { start, end }
    calendar.goto(iso)
    canon()

    return true
  }

  // An empty side is a clear, not a parse error. One remaining day stays.
  function clearSide (side: 'start' | 'end') {
    const current = isObject(model.value) ? model.value : {}
    const start = isString(current.start) ? current.start : undefined
    const end = isString(current.end) ? current.end : undefined
    const other = side === 'start' ? end : start

    if (isUndefined(other)) {
      if (toValue(mandatory) === true && (isString(start) || isString(end))) {
        invalid.value = true

        return false
      }

      calendar.unselect()
      canon()

      return true
    }

    model.value = side === 'start' ? { end: other } : { start: other }
    calendar.goto(other)
    canon()

    return true
  }

  function endpoints (next: CalendarValue) {
    if (isString(next)) return allowed(next)
    if (!isObject(next)) return false
    if (isString(next.start) && !allowed(next.start)) return false
    if (isString(next.end) && !allowed(next.end)) return false

    return isString(next.start) || isString(next.end)
  }

  function apply (id: string) {
    if (blocked()) return false

    const preset = presets.value.find(item => item.id === id)

    if (isUndefined(preset)) return false

    const next = isFunction(preset.value) ? preset.value(todayIso()) : preset.value
    const shape = ranged() ? isObject(next) : isString(next)

    if (isUndefined(next) || !shape || !endpoints(next)) return false

    if (isString(next)) {
      model.value = next
      calendar.goto(next)
      canon()

      return true
    }

    const start = isString(next.start) ? next.start : undefined
    const end = isString(next.end) ? next.end : undefined
    const flipped = isString(start) && isString(end) && end < start

    model.value = flipped ? { start: end, end: start } : next

    const page = flipped ? end : (start ?? end)

    if (isString(page)) calendar.goto(page)

    canon()

    return true
  }

  function show () {
    if (toValue(disabled) === true) return

    open.value = true
  }

  function hide () {
    open.value = false
  }

  function toggle () {
    if (open.value) hide()
    else show()
  }

  function reset () {
    if (blocked()) return

    invalid.value = false
    input.reset()
    draft.value = textOf(model.value)
    resets.value++
  }

  function finished (next: CalendarValue) {
    if (ranged()) return isObject(next) && isString(next.start) && isString(next.end)

    return isString(next)
  }

  if (getCurrentScope()) {
    // A finished selection closes. Clearing, paging, and the value already
    // present at creation do not.
    watch(calendar.value, next => {
      invalid.value = false
      draft.value = textOf(next)

      if (toValue(close) === false) return
      if (!open.value) return
      if (!finished(next)) return

      open.value = false
    })

    // Immediate, so a picker created disabled and open still closes.
    // `open` stays in the source: a parent can set it true after that
    // edge, or in the same turn the flag settles true.
    watch(() => toValue(disabled) === true && open.value, shut => {
      if (shut) open.value = false
    }, { immediate: true })

    if (IN_BROWSER) {
      const timer = useTimer(() => {
        rev.value++
      }, {
        duration: () => isUndefined(clock) ? untilMidnight(own()) : untilMidnight(clock),
        repeat: true,
      })

      timer.start()
    }
  }

  return {
    ...calendar,
    open,
    text,
    draft,
    resets,
    presets,
    isDisabled,
    isReadonly,
    input: {
      ...input,
      reset,
    },
    edit,
    commit,
    edge,
    apply,
    show,
    hide,
    toggle,
  }
}

function writable<T> (source: MaybeRefOrGetter<T> | undefined, fallback: T): Ref<T> {
  // `toRef(props, key)` is not `isReadonly`, but the props proxy rejects
  // the assignment. Snapshot it, the same as a getter or `readonly()`.
  // A ref onto a mutable object stays shared.
  if (isRef(source) && !isReadonly(source) && !isReadonly(targetOf(source))) return source

  if (isUndefined(source)) return shallowRef(fallback) as Ref<T>

  return shallowRef(toValue(source)) as Ref<T>
}

function targetOf (source: object): unknown {
  if (!('_object' in source)) return undefined

  return (source as { _object?: unknown })._object
}

function borrow<Z> (namespace: string) {
  if (!hasInjectionContext()) return undefined

  const installed = useContext<DateContext<Z> | null>(namespace, null)

  if (isNull(installed)) return undefined

  return installed.adapter
}

function real (value: unknown): value is string {
  if (!isString(value) || !DAY.test(value)) return false

  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  const date = utc(year, month - 1, day)

  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}

function textOf (value: CalendarValue) {
  if (isString(value)) return value
  if (!isObject(value)) return ''

  const start = value.start
  const end = value.end

  if (!isString(start)) return isString(end) ? `/${end}` : ''
  if (!isString(end)) return `${start}/`

  return `${start}/${end}`
}

/** Civil UTC day. A non-Gregorian adapter needs its own presets. */
function shift (iso: string, amount: number) {
  const year = Number(iso.slice(0, 4))
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))

  return stamp(utc(year, month - 1, day + amount))
}

function monthEnd (iso: string) {
  const year = Number(iso.slice(0, 4))
  const month = Number(iso.slice(5, 7))

  return stamp(utc(year, month, 0))
}

// `Date.UTC` maps years 0–99 onto 1900–1999. `setUTCFullYear` does not.
function utc (year: number, monthIndex: number, day: number) {
  const date = new Date(0)

  date.setUTCFullYear(year, monthIndex, day)

  return date
}

function stamp (date: Date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isoOf<T> (adapter: DateAdapter<T>) {
  const today = adapter.date(new Date())

  if (isNull(today)) return '1970-01-01'

  const iso = adapter.toISO(today)

  return real(iso) ? iso : '1970-01-01'
}

function untilMidnight<T> (adapter: DateAdapter<T>) {
  const current = adapter.date(new Date())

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

function untilNextDay<T> (adapter: DateAdapter<T>, current: T, now: number) {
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

function sameDay<T> (adapter: DateAdapter<T>, ms: number, day: string) {
  const at = adapter.date(new Date(ms))

  return isNull(at) || adapter.toISO(at) === day
}

function refineDay<T> (adapter: DateAdapter<T>, day: string, lo: number, hi: number) {
  let low = lo
  let high = hi

  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2)

    if (sameDay(adapter, mid, day)) low = mid
    else high = mid
  }

  return high
}

function singlePresets (today: string): DatePreset[] {
  return [{ id: 'today', label: 'Today', value: today }]
}

function rangePresets (today: string): DatePreset[] {
  return [
    { id: 'today', label: 'Today', value: { start: today, end: today } },
    { id: 'last-7', label: 'Last 7 days', value: { start: shift(today, -6), end: today } },
    { id: 'month', label: 'This month', value: { start: `${today.slice(0, 7)}-01`, end: monthEnd(today) } },
  ]
}
