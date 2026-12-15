/**
 * @module useMorph
 *
 * @see https://0.vuetifyjs.com/systems/md1/fab
 *
 * @remarks
 * The Material Design 1 surface transform: one surface becomes another, the FAB
 * turning into a sheet, a toolbar or a full-screen dialog, a card expanding
 * into its detail, an avatar carried into a header. v0 ships no transform
 * primitive, so Material Design 1 owns this one. It is FLIP on the Web
 * Animations API: the target is laid out at its end state, measured, then
 * clipped and moved back to the source and played forward. No library and no
 * View Transitions.
 *
 * Key features:
 * - Two shapes: `circle` (the transforming-material page's radial
 *   transformation, for a circular source) and `rect` (an `inset()` clip, the
 *   rectangular transformation; the page forbids a radial one between two
 *   rectangles)
 * - Movement on both axes follows an arc: a quadratic path bowed toward the
 *   corner between the two centres, travelled on the standard curve so it
 *   starts and ends at rest; a one-axis move stays straight
 * - `move: 'clip'` keeps the surface in place and moves only the clip, cut
 *   flat by the surface's box
 * - `rect` changes width and height asynchronously through `lead` and `lag`
 * - The source's shadow carries over as a `drop-shadow()` on the moving element
 *   and hands over to the surface's own shadow
 * - An optional veil in the source's colour, carrying its glyph, fades out over
 *   the surface so the colour hands over and the content arrives late
 * - Reduced motion (`useReducedMotion`, falling back to the OS preference
 *   while the mode is `system`) skips the animation
 *
 * @example
 * ```ts
 * import { useMorph } from '@paper/md1'
 *
 * const { morph } = useMorph()
 *
 * const done = await morph({ from: fab, to: sheet, duration: 'complex' })
 * done()
 * ```
 */

// Framework
import { isNumber, isString, toElement, usePrefersReducedMotion, useReducedMotion } from '@vuetify/v0'

// Composables
// Utilities
import { toRef, toValue } from 'vue'

// Types
import type { ComponentPublicInstance, MaybeRefOrGetter, Ref } from 'vue'

// Tokens
import { duration, easing } from '../../design-system'

export type MorphShape = 'circle' | 'rect'

/** An element, a component instance, or a ref or getter of either. */
export type MorphTarget = MaybeRefOrGetter<Element | { $el: unknown } | null | undefined>

export interface MorphOptions {
  /** The element that becomes the surface (hidden while the transform runs), or its measured rect. */
  from: MorphTarget | DOMRect
  /** The element that moves. It carries the transform and the shadow, so it should not be clipped itself. */
  to: MorphTarget
  /** The surface the clip reveals: `to`, a descendant of it, or a selector inside it. Defaults to `to`. */
  clip?: MorphTarget | string
  /** `circle` for a circular source, `rect` between two rectangles. Defaults to `circle`. */
  shape?: MorphShape
  /**
   * The surface travels from the source (`true`); stays while the clip travels from the source to its centre and
   * grows, cut flat by the surface's own box (`'clip'`); or stays while the shape grows over it (`false`), a circle
   * centred on the source. Defaults to `true`.
   */
  move?: boolean | 'clip'
  /** Uniformly scale the surface from the source's width instead of cropping it: a shared element. `rect` only. */
  scale?: boolean
  /** Milliseconds, or a motion token read from the surface so the device scale applies. Defaults to `standard`. */
  duration?: number | keyof typeof duration
  /** The `rect` axis that changes first; the movement runs with it. Defaults to `width`. */
  lead?: 'width' | 'height'
  /** The fraction of the duration the other axis starts late, from 0 (together) to 1. Defaults to 0. */
  lag?: number
  /** Cover the surface in the source's colour and glyph and fade it out. Defaults to `true` for `circle`. */
  veil?: boolean
  /** Elements inside the surface that fade in once the clip has opened, and out first on reverse. */
  content?: string
  /** Hide the source element while the transform runs. Defaults to `true`; a trigger that stays on screen sets `false`. */
  hide?: boolean
  /** Play from the surface back into the source. The last frame holds until the cleanup runs. */
  reverse?: boolean
}

export interface MorphContext {
  /** `true` while transforms are skipped: the reduced-motion context, or the OS preference in `system` mode. */
  readonly isReduced: Readonly<Ref<boolean>>
  /**
   * Plays one transform. Resolves when it lands, with the cleanup that drops
   * the held frame, the veil and the inline styles. Call it once the DOM shows
   * the end state; after a forward transform, that is at once.
   */
  morph: (options: MorphOptions) => Promise<() => void>
}

type Curve = (x: number) => number

interface Point {
  x: number
  y: number
}

interface Frames {
  a: DOMRect
  b: DOMRect
  box: DOMRect
  from: CSSStyleDeclaration | undefined
  to: CSSStyleDeclaration
  shape: MorphShape
  move: NonNullable<MorphOptions['move']>
  scale: boolean
  lead: NonNullable<MorphOptions['lead']>
  lag: number
  ms: number
}

function bezier (css: string): Curve {
  const [x1, y1, x2, y2] = css.match(/[\d.]+/g)!.map(Number) as [number, number, number, number]

  function at (a: number, b: number, t: number) {
    return 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3
  }

  return function (x: number) {
    let low = 0
    let high = 1

    for (let index = 0; index < 24; index++) {
      const t = (low + high) / 2

      if (at(x1, x2, t) < x) low = t
      else high = t
    }

    return at(y1, y2, (low + high) / 2)
  }
}

const standard = bezier(easing.standard)

/** A curve played inside part of the duration: 0 before `start`, 1 after `end`. */
function window (curve: Curve, start: number, end: number): Curve {
  return t => t <= start ? 0 : (t >= end ? 1 : curve((t - start) / (end - start)))
}

function lerp (a: number, b: number, t: number) {
  return a + (b - a) * t
}

// A getter, so toElement never reads a component's own `value` prop as a ref's value.
function resolve (target: MorphTarget): HTMLElement | undefined {
  return toElement(() => toValue(target) as ComponentPublicInstance | Element | null | undefined) as HTMLElement | undefined
}

/** A computed corner radius in px; a percentage resolves against the shorter side. */
function corner (value: string | undefined, rect: DOMRect): number {
  const number = Number.parseFloat(value ?? '') || 0

  return value?.endsWith('%') ? number / 100 * Math.min(rect.width, rect.height) : number
}

/** A computed box-shadow as `drop-shadow()` filters, so it follows the clip. Spread has no equivalent. */
function shadows (value: string): string[] {
  if (value === 'none') return []

  return value.split(/,(?![^(]*\))/).map(layer => {
    const color = layer.match(/rgba?\([^)]*\)|#\w+/)?.[0] ?? 'transparent'
    const [x = '0px', y = '0px', blur = '0px'] = layer.replace(color, '').trim().split(/\s+/)

    return `drop-shadow(${x} ${y} ${blur} ${color})`
  })
}

function targets (options: MorphOptions) {
  const host = resolve(options.to)
  const surface = isString(options.clip) ? host?.querySelector<HTMLElement>(options.clip) ?? undefined : (options.clip ? resolve(options.clip) : host)
  const source = options.from instanceof DOMRect ? undefined : resolve(options.from)
  const rect = options.from instanceof DOMRect ? options.from : source?.getBoundingClientRect()

  return { host, surface, source, rect }
}

/** Milliseconds, a token read from the surface so the device scale applies. */
function length (token: number | keyof typeof duration, surface: HTMLElement): number {
  return isNumber(token) ? token : Number.parseFloat(getComputedStyle(surface).getPropertyValue(`--md1-duration-${token}`) || duration[token])
}

/** One transform and one clip keyframe per frame along the path. */
function keyframes ({ a, b, box, from, to, shape, move, scale, lead, lag, ms }: Frames) {
  const start: Point = { x: a.left + a.width / 2, y: a.top + a.height / 2 }
  const end: Point = shape === 'circle' && move === false ? start : { x: b.left + b.width / 2, y: b.top + b.height / 2 }
  const ra = shape === 'circle' ? Math.min(a.width, a.height) / 2 : corner(from?.borderTopLeftRadius, a)
  const rb = corner(to.borderTopLeftRadius, b)
  const frames = Math.max(2, Math.round(ms / 16))
  const dx = end.x - start.x
  const dy = end.y - start.y

  // The movement page: two-axis moves arc, shallow first when rising and steep first when falling. The path is a
  // quadratic curve bowed halfway toward the corner between the two centres, travelled on the standard curve, so the
  // surface leaves the source and lands at rest; a deceleration curve on one axis would start (and, reversed, end) at
  // full speed. Bowed only halfway, the trailing axis still keeps pace with a circle growing from the source.
  const first = window(standard, 0, shape === 'rect' ? 1 - lag : 1)
  const arc = Math.abs(dx) > 1 && Math.abs(dy) > 1

  function leading (t: number) {
    const s = first(t)

    return s + s * (1 - s) / 2
  }

  function trailing (t: number) {
    const s = first(t)

    return s - s * (1 - s) / 2
  }

  const px = arc ? (dy < 0 ? leading : trailing) : first
  const py = arc ? (dy >= 0 ? leading : trailing) : first
  const second = window(standard, lag, 1)
  const pw = lead === 'width' ? first : second
  const ph = lead === 'width' ? second : first
  const far = Math.max(...[[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]].map(([x, y]) => Math.hypot(x! - end.x, y! - end.y)))
  const origin = `${b.left + b.width / 2 - box.left}px ${b.top + b.height / 2 - box.top}px`
  const transforms: Keyframe[] = []
  const clips: Keyframe[] = []

  for (let index = 0; index <= frames; index++) {
    const t = index / frames
    const x = lerp(start.x, end.x, px(t))
    const y = lerp(start.y, end.y, py(t))
    const w = lerp(a.width, b.width, pw(t))
    const h = lerp(a.height, b.height, ph(t))
    const s = scale ? w / b.width : 1
    const cx = move === true ? b.width / 2 : x - b.left
    const cy = move === true ? b.height / 2 : y - b.top

    transforms.push({ transform: move === true ? `translate(${x - b.left - b.width / 2}px, ${y - b.top - b.height / 2}px) scale(${s})` : 'none', transformOrigin: origin })

    if (shape === 'circle') {
      clips.push({ clipPath: `circle(${lerp(ra, far, standard(t))}px at ${cx}px ${cy}px)` })
    } else {
      const hw = w / 2 / s
      const hh = h / 2 / s
      const r = lerp(ra, rb, (lead === 'width' ? ph : pw)(t)) / s

      clips.push({ clipPath: `inset(${cy - hh}px ${b.width - cx - hw}px ${b.height - cy - hh}px ${cx - hw}px round ${r}px)` })
    }
  }

  return { transforms, clips }
}

/** The FAB's shadow follows the clip and hands over to the surface's own. */
function lift (host: HTMLElement, from: string, to: string, timing: KeyframeAnimationOptions): Animation | undefined {
  const a = shadows(from)
  const b = shadows(to)
  const count = Math.max(a.length, b.length)

  if (count === 0) return

  // Filter lists interpolate only between equal lengths.
  function pad (list: string[]) {
    return [...list, ...Array.from({ length: count - list.length }, () => 'drop-shadow(0px 0px 0px transparent)')].join(' ')
  }

  return host.animate([{ filter: pad(a) }, { filter: pad(b) }], timing)
}

/** A veil in the source's colour carrying its glyph at `at`; the glyph holds until `hold`. */
function cover (surface: HTMLElement, from: CSSStyleDeclaration, svg: SVGElement | null | undefined, at: Point, hold: number, timing: KeyframeAnimationOptions) {
  const element = document.createElement('div')
  const glyph = svg?.cloneNode(true) as SVGElement | undefined

  // The glyph holds through a `rect` lag (the FAB is still a FAB while it travels), then leaves in the next
  // 15% of the remaining time; the veil fades from 10% to 50%, so the surface's own colour lands while the
  // circle still travels.
  const fade = hold + 0.15 * (1 - hold)
  const begin = hold + 0.1 * (1 - hold)
  const gone = hold + 0.5 * (1 - hold)

  element.style.cssText = `position:absolute;inset:0;z-index:2147483647;pointer-events:none;background:${from.backgroundColor};color:${from.color}`
  surface.append(element)

  const animations = [element.animate([{ opacity: 1 }, { opacity: 1, offset: begin, easing: easing.standard }, { opacity: 0, offset: gone }, { opacity: 0 }], timing)]

  if (glyph) {
    glyph.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;translate:-50% -50%`
    element.append(glyph)
    animations.push(glyph.animate([{ opacity: 1 }, { opacity: 1, offset: hold, easing: easing.standard }, { opacity: 0, offset: fade }, { opacity: 0 }], timing))
  }

  return { element, animations }
}

/**
 * Creates the Material Design 1 surface transform.
 *
 * @returns A `MorphContext`.
 *
 * @see https://0.vuetifyjs.com/systems/md1/fab
 *
 * @example
 * ```ts
 * const { morph } = useMorph()
 *
 * const done = await morph({ from: card, to: detail, shape: 'rect' })
 * done()
 * ```
 */
export function useMorph (): MorphContext {
  const motion = useReducedMotion()
  const media = usePrefersReducedMotion()

  const isReduced = toRef(() => (
    motion.isReduced.value || (motion.selectedMode.value === 'system' && media.matches.value)
  ))

  async function morph (options: MorphOptions): Promise<() => void> {
    const { host, surface, source, rect } = targets(options)

    if (!host || !surface || !rect || isReduced.value) return () => {}

    const { shape = 'circle', move = true, lead = 'width', lag = 0, hide = true, reverse = false } = options
    const scale = shape === 'rect' && move === true && !!options.scale
    const restore = { transition: host.style.transition, position: surface.style.position, visibility: source?.style.visibility }

    // A component's own CSS transitions outrank animations in the cascade, and would also skew the measurement.
    host.style.transition = 'none'
    if (getComputedStyle(surface).position === 'static') surface.style.position = 'relative'

    const ms = length(options.duration ?? 'standard', surface)
    const b = surface.getBoundingClientRect()
    const from = source ? getComputedStyle(source) : undefined
    const to = getComputedStyle(surface)
    const { transforms, clips } = keyframes({ a: rect, b, box: host.getBoundingClientRect(), from, to, shape, move, scale, lead, lag, ms })
    const timing: KeyframeAnimationOptions = { duration: ms, fill: 'forwards', direction: reverse ? 'reverse' : 'normal' }
    const animations = [
      host.animate(transforms, timing),
      surface.animate(clips, timing),
    ]

    const handover = lift(host, from?.boxShadow ?? 'none', to.boxShadow, { ...timing, easing: easing.standard })
    if (handover) animations.push(handover)

    const veil = (options.veil ?? shape === 'circle') && from
      ? cover(surface, from, source?.querySelector('svg'), move === true ? { x: b.width / 2, y: b.height / 2 } : { x: rect.left + rect.width / 2 - b.left, y: rect.top + rect.height / 2 - b.top }, shape === 'rect' ? lag : 0, timing)
      : undefined

    if (veil) animations.push(...veil.animations)

    for (const element of options.content ? surface.querySelectorAll<HTMLElement>(options.content) : []) {
      animations.push(element.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55, easing: easing.standard }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], timing))
    }

    // The source is the surface now; it comes back with the cleanup.
    if (hide) source?.style.setProperty('visibility', 'hidden')

    await Promise.all(animations.map(animation => animation.finished)).catch(() => {})

    return function () {
      for (const animation of animations) animation.cancel()
      veil?.element.remove()
      host.style.transition = restore.transition
      surface.style.position = restore.position
      if (source) source.style.visibility = restore.visibility ?? ''
    }
  }

  return { isReduced, morph }
}
