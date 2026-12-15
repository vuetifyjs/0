/**
 * @module locale/messages/en
 *
 * @see https://0.vuetifyjs.com/composables/plugins/use-locale
 *
 * @remarks
 * Built-in English aria strings for @vuetify/v0 components. These are the
 * same keys that components pass to `locale.t()`. Importing this module and
 * passing it to `createLocalePlugin` satisfies WCAG 4.1.2 Name, Role, Value
 * without writing custom translations.
 *
 * @example
 * ```ts
 * import en from '@vuetify/v0/locale/messages/en'
 * import { createLocalePlugin } from '@vuetify/v0/locale'
 *
 * app.use(createLocalePlugin({ messages: { en }, default: 'en' }))
 * ```
 */

export default {
  AlertDialog: {
    close: 'Close',
  },
  Avatar: {
    indicatorLabel: '+{count} more',
  },
  Breadcrumbs: {
    expand: 'Show {count} more breadcrumbs',
    label: 'Breadcrumbs',
  },
  Button: {
    label: 'Button',
  },
  Carousel: {
    indicator: 'Go to slide {current} of {size}',
    indicators: 'Carousel indicators',
    label: 'Slides',
    liveRegion: 'Slide {current} of {size}',
    next: 'Next slide',
    prev: 'Previous slide',
    progress: '{percent}% complete',
    progressLabel: 'Carousel progress',
    slide: 'Slide {current} of {size}',
  },
  Combobox: {
    noResults: 'No results',
  },
  DataGrid: {
    resizeHandle: 'Resize column',
  },
  DatePicker: {
    end: 'End date',
    invalid: 'Invalid date',
    label: 'Date',
    next: 'Next month',
    preset: {
      'last-7': 'Last 7 days',
      'month': 'This month',
      'today': 'Today',
    },
    previous: 'Previous month',
    start: 'Start date',
  },
  DateRangePicker: {
    label: 'Date range',
  },
  Dialog: {
    close: 'Close',
  },
  Input: {
    required: 'Required',
  },
  Kanban: {
    cancelled: 'Move cancelled. {item} stays in {column}',
    dropped: '{item} dropped in {column}, position {position} of {size}',
    grabbed: '{item} picked up in {column}, position {position} of {size}. Use the arrow keys to move, Space or Enter to drop, Escape to cancel.',
    instructions: 'Press Space or Enter to pick up an item. Use the arrow keys to choose where it goes, Space or Enter to drop it, and Escape to cancel.',
    item: 'Item',
    label: 'Board',
    over: '{item} over {column}, position {position} of {size}',
    rejected: '{item} cannot move there',
    roledescription: 'draggable item',
  },
  Menu: {
    label: 'Menu',
  },
  NumberField: {
    decrement: 'Decrement',
    increment: 'Increment',
    label: 'Number',
  },
  Otp: {
    invalid: 'Invalid code',
    itemLabel: 'Digit {index} of {length}',
    label: 'Verification code',
  },
  Pagination: {
    currentPage: 'Page {page}, current',
    first: 'First page',
    goToPage: 'Go to page {page}',
    label: 'Pagination',
    last: 'Last page',
    next: 'Next page',
    prev: 'Previous page',
    status: 'Page {page} of {pages}',
  },
  Progress: {
    label: 'Loading',
  },
  Rating: {
    label: 'Rating',
    valueText: '{value} of {size} stars',
  },
  Slider: {
    label: 'Slider',
  },
  Snackbar: {
    close: 'Dismiss',
  },
  Splitter: {
    handle: 'Resize',
    releaseToHide: 'Release to hide',
    releaseToOpen: 'Release to open',
  },
  TimePicker: {
    am: 'AM',
    hour: 'Hour',
    hourText: '{hour} {period}',
    label: 'Time',
    minute: 'Minute',
    period: 'AM/PM',
    pm: 'PM',
    second: 'Second',
  },
  Tour: {
    complete: 'Complete tour',
    next: 'Go to next step',
    prev: 'Go to previous step',
    progress: 'Step {current} of {total}',
    skip: 'Dismiss tour',
  },
} as const
