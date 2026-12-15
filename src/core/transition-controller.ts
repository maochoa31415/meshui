import { Color } from 'three'
import type { StyleStore } from './style-store'
import type {
  EasingFunction,
  StyleInput,
  TransitionConfig,
} from './types'

export const Easings = {
  linear: (t: number): number => t,
  easeOutQuad: (t: number): number => 1 - (1 - t) * (1 - t),
  easeInOutQuad: (t: number): number =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  easeOutCubic: (t: number): number => 1 - Math.pow(1 - t, 3),
} as const

type NumericTransitionKey =
  | 'offset'
  | 'backgroundOpacity'
  | 'fontOpacity'
  | 'borderOpacity'
  | 'borderWidth'

type ColorTransitionKey = 'backgroundColor' | 'fontColor' | 'borderColor'

const NUMERIC_KEYS = new Set<string>([
  'offset',
  'backgroundOpacity',
  'fontOpacity',
  'borderOpacity',
  'borderWidth',
])

const COLOR_KEYS = new Set<string>([
  'backgroundColor',
  'fontColor',
  'borderColor',
])

interface NumericTrack {
  from: number
  to: number
  elapsed: number
  duration: number
  easing: EasingFunction
}

interface ColorTrack {
  readonly from: Color
  readonly to: Color
  readonly current: Color
  elapsed: number
  duration: number
  easing: EasingFunction
}

export interface StartTransitionParams {
  readonly styles: StyleStore
  readonly attributes: StyleInput
  readonly transition: TransitionConfig
}

export interface StepTransitionResult {
  readonly values: StyleInput
  readonly hasValues: boolean
  readonly hasActive: boolean
}

export class TransitionController {
  private readonly numericTracks = new Map<NumericTransitionKey, NumericTrack>()
  private readonly colorTracks = new Map<ColorTransitionKey, ColorTrack>()
  private readonly stepOutput: StyleInput = {}

  get hasActive(): boolean {
    return this.numericTracks.size > 0 || this.colorTracks.size > 0
  }

  start(params: StartTransitionParams): StyleInput | null {
    const { styles, attributes, transition } = params
    const duration = transition.duration
    const easing = transition.easing ?? Easings.easeOutCubic
    const immediate: StyleInput = {}

    let hasImmediate = false

    for (const [key, rawValue] of Object.entries(attributes)) {
      if (rawValue === undefined) {
        continue
      }

      if (NUMERIC_KEYS.has(key) && typeof rawValue === 'number') {
        const numericKey = key as NumericTransitionKey
        const currentValue = styles.get(numericKey)

        if (currentValue === rawValue) {
          this.numericTracks.delete(numericKey)
          continue
        }

        this.numericTracks.set(numericKey, {
          from: currentValue,
          to: rawValue,
          elapsed: 0,
          duration,
          easing,
        })
        continue
      }

      if (COLOR_KEYS.has(key) && rawValue instanceof Color) {
        const colorKey = key as ColorTransitionKey
        const currentColor = styles.get(colorKey)

        if (currentColor.equals(rawValue)) {
          this.colorTracks.delete(colorKey)
          continue
        }

        const existing = this.colorTracks.get(colorKey)

        if (existing) {
          existing.from.copy(currentColor)
          existing.to.copy(rawValue)
          existing.current.copy(currentColor)
          existing.elapsed = 0
          existing.duration = duration
          existing.easing = easing
        } else {
          this.colorTracks.set(colorKey, {
            from: currentColor.clone(),
            to: rawValue.clone(),
            current: currentColor.clone(),
            elapsed: 0,
            duration,
            easing,
          })
        }

        continue
      }

      immediate[key] = rawValue
      hasImmediate = true
    }

    return hasImmediate ? immediate : null
  }

  step(deltaSeconds: number): StepTransitionResult {
    const dt = Math.max(0, deltaSeconds)

    for (const key of Object.keys(this.stepOutput)) {
      delete this.stepOutput[key]
    }

    let hasValues = false

    for (const [key, track] of this.numericTracks) {
      track.elapsed += dt

      const progress = Math.min(1, track.elapsed / track.duration)
      const eased = track.easing(progress)

      this.stepOutput[key] = track.from + (track.to - track.from) * eased
      hasValues = true

      if (progress >= 1) {
        this.numericTracks.delete(key)
      }
    }

    for (const [key, track] of this.colorTracks) {
      track.elapsed += dt

      const progress = Math.min(1, track.elapsed / track.duration)
      const eased = track.easing(progress)

      track.current.lerpColors(track.from, track.to, eased)
      this.stepOutput[key] = track.current
      hasValues = true

      if (progress >= 1) {
        this.colorTracks.delete(key)
      }
    }

    return {
      values: this.stepOutput,
      hasValues,
      hasActive: this.hasActive,
    }
  }

  cancel(): void {
    this.numericTracks.clear()
    this.colorTracks.clear()
  }
}
