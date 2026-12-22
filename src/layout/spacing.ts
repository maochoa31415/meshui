import type { ResolvedSpacing, SpacingValue } from '../core/types'

export interface MutableResolvedSpacing {
  top: number
  right: number
  bottom: number
  left: number
}

export function writeResolvedSpacing(
  value: SpacingValue,
  out: MutableResolvedSpacing,
): ResolvedSpacing {
  if (typeof value === 'number') {
    out.top = value
    out.right = value
    out.bottom = value
    out.left = value

    return out
  }

  if (value.length === 2) {
    out.top = value[0]
    out.right = value[1]
    out.bottom = value[0]
    out.left = value[1]

    return out
  }

  out.top = value[0]
  out.right = value[1]
  out.bottom = value[2]
  out.left = value[3]

  return out
}

function isResolvedSpacing(
  value: SpacingValue | ResolvedSpacing,
): value is ResolvedSpacing {
  return typeof value === 'object' && 'top' in value
}

export function toResolvedSpacing(
  value: SpacingValue | ResolvedSpacing,
  out: MutableResolvedSpacing,
): ResolvedSpacing {
  if (isResolvedSpacing(value)) {
    return value
  }

  return writeResolvedSpacing(value, out)
}

export function resolveSpacing(value: SpacingValue): ResolvedSpacing {
  return writeResolvedSpacing(value, {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  })
}
