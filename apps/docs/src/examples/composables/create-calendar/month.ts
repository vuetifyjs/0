import { isString } from '@vuetify/v0'

import type { CalendarMode, CalendarValue } from '@vuetify/v0'

export function day (date: number) {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const value = String(date).padStart(2, '0')

  return `${today.getFullYear()}-${month}-${value}`
}

export function caption (current: CalendarValue, mode: CalendarMode) {
  if (isString(current)) return current
  if (!current || !isString(current.start)) return mode === 'range' ? 'No range' : 'No day'
  if (!isString(current.end)) return current.start

  return `${current.start} to ${current.end}`
}
