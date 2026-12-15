import type { ScrollAreaVisibility } from '@vuetify/v0'

export interface Mode {
  id: ScrollAreaVisibility
  detail: string
}

export const modes: Mode[] = [
  {
    id: 'hover',
    detail: 'Shows while the pointer is over the area or it is scrolling, then hides after the delay.',
  },
  {
    id: 'scroll',
    detail: 'Shows only while the content is moving.',
  },
  {
    id: 'auto',
    detail: 'Shows a bar whenever that axis overflows.',
  },
  {
    id: 'always',
    detail: 'Keeps the track up even when the content fits.',
  },
]

export const rows = Array.from({ length: 30 }, (_, row) => row + 1)

export const columns = Array.from({ length: 12 }, (_, column) => String.fromCodePoint(65 + column))
