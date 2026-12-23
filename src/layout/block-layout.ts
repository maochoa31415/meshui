import type { ResolvedSpacing } from '../core/types'
import {
  AlignItems,
  ContentDirection,
  JustifyContent,
  type AlignItemsValue,
  type ContentDirectionValue,
  type JustifyContentValue,
} from './constants'
import {
  toResolvedSpacing,
  type MutableResolvedSpacing,
} from './spacing'
import type {
  BlockLayoutParams,
  BoxPosition,
  LayoutBoxInput,
} from './types'

interface DirectionConfig {
  readonly isRow: boolean
  readonly reverse: 1 | -1
  readonly primaryAxis: 'x' | 'y'
  readonly secondaryAxis: 'x' | 'y'
}

const DIRECTION_CONFIGS: Record<ContentDirectionValue, DirectionConfig> = {
  [ContentDirection.ROW]: {
    isRow: true,
    reverse: 1,
    primaryAxis: 'x',
    secondaryAxis: 'y',
  },
  [ContentDirection.ROW_REVERSE]: {
    isRow: true,
    reverse: -1,
    primaryAxis: 'x',
    secondaryAxis: 'y',
  },
  [ContentDirection.COLUMN]: {
    isRow: false,
    reverse: -1,
    primaryAxis: 'y',
    secondaryAxis: 'x',
  },
  [ContentDirection.COLUMN_REVERSE]: {
    isRow: false,
    reverse: 1,
    primaryAxis: 'y',
    secondaryAxis: 'x',
  },
}

type JustifyShiftStrategy = (remainingSpace: number) => number

const JUSTIFY_SHIFT_STRATEGIES: Record<
  JustifyContentValue,
  JustifyShiftStrategy
> = {
  [JustifyContent.START]: () => 0,
  [JustifyContent.CENTER]: (remainingSpace) => remainingSpace / 2,
  [JustifyContent.END]: (remainingSpace) => remainingSpace,
  [JustifyContent.SPACE_AROUND]: () => 0,
  [JustifyContent.SPACE_BETWEEN]: () => 0,
  [JustifyContent.SPACE_EVENLY]: () => 0,
}

interface JustificationMarginParams {
  readonly justifyContent: JustifyContentValue
  readonly index: number
  readonly count: number
  readonly remainingSpace: number
  readonly reverse: 1 | -1
}

function computeJustificationMargin(
  params: JustificationMarginParams,
): number {
  const { justifyContent, index, count, remainingSpace, reverse } = params

  if (remainingSpace <= 0 || count <= 1) {
    return 0
  }

  if (justifyContent === JustifyContent.SPACE_BETWEEN) {
    return ((remainingSpace / (count - 1)) * reverse) * index
  }

  if (justifyContent === JustifyContent.SPACE_EVENLY) {
    return ((remainingSpace / (count + 1)) * reverse) * (index + 1)
  }

  if (justifyContent === JustifyContent.SPACE_AROUND) {
    const step = (remainingSpace / count) * reverse

    return step / 2 + step * index
  }

  return 0
}

interface AlignOffsetParams {
  readonly containerWidth: number
  readonly containerHeight: number
  readonly pad: ResolvedSpacing
  readonly childCrossSize: number
  readonly childMargin: ResolvedSpacing
  readonly isRow: boolean
  readonly isStretched: boolean
}

type AlignStrategy = (params: AlignOffsetParams) => number

function alignStart(params: AlignOffsetParams): number {
  const {
    containerWidth,
    containerHeight,
    pad,
    childCrossSize,
    childMargin,
    isRow,
  } = params

  if (isRow) {
    const topEdge = containerHeight / 2 - pad.top

    return topEdge - childCrossSize / 2 - childMargin.top
  }

  const leftEdge = -containerWidth / 2 + pad.left

  return leftEdge + childCrossSize / 2 + childMargin.left
}

function alignCenter(params: AlignOffsetParams): number {
  const { pad, childMargin, isRow } = params

  if (isRow) {
    return (pad.bottom - pad.top + childMargin.bottom - childMargin.top) / 2
  }

  return (pad.left - pad.right + childMargin.left - childMargin.right) / 2
}

const ALIGN_STRATEGIES: Record<AlignItemsValue, AlignStrategy> = {
  [AlignItems.CENTER]: alignCenter,
  [AlignItems.STRETCH]: (params) => {
    if (params.isStretched) {
      return alignCenter(params)
    }

    return alignStart(params)
  },
  [AlignItems.START]: alignStart,
  [AlignItems.END]: ({
    containerWidth,
    containerHeight,
    pad,
    childCrossSize,
    childMargin,
    isRow,
  }) => {
    if (isRow) {
      const bottomEdge = -containerHeight / 2 + pad.bottom

      return bottomEdge + childCrossSize / 2 + childMargin.bottom
    }

    const rightEdge = containerWidth / 2 - pad.right

    return rightEdge - childCrossSize / 2 - childMargin.right
  },
}

function getPrimaryStartPos(params: {
  readonly containerWidth: number
  readonly containerHeight: number
  readonly pad: ResolvedSpacing
  readonly config: DirectionConfig
}): number {
  const { containerWidth, containerHeight, pad, config } = params

  if (config.isRow) {
    return config.reverse === 1
      ? -containerWidth / 2 + pad.left
      : containerWidth / 2 - pad.right
  }

  return config.reverse === -1
    ? containerHeight / 2 - pad.top
    : -containerHeight / 2 + pad.bottom
}

function getPrimaryMarginStart(
  margin: ResolvedSpacing,
  config: DirectionConfig,
): number {
  if (config.isRow) {
    return config.reverse === 1 ? margin.left : margin.right
  }

  return config.reverse === -1 ? margin.top : margin.bottom
}

function getPrimaryMarginEnd(
  margin: ResolvedSpacing,
  config: DirectionConfig,
): number {
  if (config.isRow) {
    return config.reverse === 1 ? margin.right : margin.left
  }

  return config.reverse === -1 ? margin.bottom : margin.top
}

const SCRATCH_CHILD_MARGIN: MutableResolvedSpacing = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

const SCRATCH_CONTAINER_PAD: MutableResolvedSpacing = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

const ACTIVE_CHILD_IDS = new Set<number>()

export interface ClampDimensionParams {
  readonly value: number
  readonly min?: number
  readonly max?: number
}

export function clampDimension(params: ClampDimensionParams): number {
  let result = params.value

  if (params.max !== undefined && result > params.max) {
    result = params.max
  }

  if (params.min !== undefined && result < params.min) {
    result = params.min
  }

  return Math.max(0, result)
}

export function computeGapTotal(count: number, gap: number): number {
  return count > 1 ? gap * (count - 1) : 0
}

export function sumChildrenSide(
  children: readonly LayoutBoxInput[],
  side: 'width' | 'height',
): number {
  let total = 0

  for (const child of children) {
    const margin = toResolvedSpacing(child.margin, SCRATCH_CHILD_MARGIN)

    if (side === 'width') {
      total += child.width + margin.left + margin.right
    } else {
      total += child.height + margin.top + margin.bottom
    }
  }

  return total
}

export function getHighestChildSide(
  children: readonly LayoutBoxInput[],
  side: 'width' | 'height',
): number {
  let max = 0

  for (const child of children) {
    const margin = toResolvedSpacing(child.margin, SCRATCH_CHILD_MARGIN)
    const candidate =
      side === 'width'
        ? child.width + margin.left + margin.right
        : child.height + margin.top + margin.bottom

    if (candidate > max) {
      max = candidate
    }
  }

  return max
}

export function computeBlockChildrenLayout(
  params: BlockLayoutParams,
): Map<number, BoxPosition> {
  const {
    containerWidth,
    containerHeight,
    padding,
    gap = 0,
    contentDirection,
    justifyContent,
    alignItems,
    children,
    out,
  } = params
  const positions = out ?? new Map<number, BoxPosition>()

  if (children.length === 0) {
    positions.clear()

    return positions
  }

  const config =
    DIRECTION_CONFIGS[contentDirection]
    ?? DIRECTION_CONFIGS[ContentDirection.COLUMN]
  const pad = toResolvedSpacing(padding, SCRATCH_CONTAINER_PAD)
  const innerWidth = containerWidth - pad.left - pad.right
  const innerHeight = containerHeight - pad.top - pad.bottom
  const innerPrimary = config.isRow ? innerWidth : innerHeight
  const isStretchMode = alignItems === AlignItems.STRETCH

  let cursor = getPrimaryStartPos({
    containerWidth,
    containerHeight,
    pad,
    config,
  })
  let usedChildrenSpace = 0

  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    const childPrimary = config.isRow ? child.width : child.height
    const resolvedMargin = toResolvedSpacing(
      child.margin,
      SCRATCH_CHILD_MARGIN,
    )
    const marginStart = getPrimaryMarginStart(resolvedMargin, config)
    const marginEnd = getPrimaryMarginEnd(resolvedMargin, config)

    usedChildrenSpace += childPrimary + marginStart + marginEnd

    if (i > 0 && gap !== 0) {
      cursor += gap * config.reverse
    }

    cursor += marginStart * config.reverse

    let pos = positions.get(child.id)

    if (!pos) {
      pos = { x: 0, y: 0 }
      positions.set(child.id, pos)
    }

    pos[config.primaryAxis] = cursor + (childPrimary / 2) * config.reverse
    cursor += config.reverse * (childPrimary + marginEnd)
  }

  if (positions.size > children.length) {
    ACTIVE_CHILD_IDS.clear()

    for (let i = 0; i < children.length; i++) {
      ACTIVE_CHILD_IDS.add(children[i].id)
    }

    for (const id of positions.keys()) {
      if (!ACTIVE_CHILD_IDS.has(id)) {
        positions.delete(id)
      }
    }

    ACTIVE_CHILD_IDS.clear()
  }

  const usedSpace = usedChildrenSpace + computeGapTotal(children.length, gap)
  const remainingSpace = innerPrimary - usedSpace
  const shiftStrategy =
    JUSTIFY_SHIFT_STRATEGIES[justifyContent]
    ?? JUSTIFY_SHIFT_STRATEGIES[JustifyContent.START]
  const justificationShift = shiftStrategy(remainingSpace) * config.reverse
  const alignStrategy =
    ALIGN_STRATEGIES[alignItems] ?? ALIGN_STRATEGIES[AlignItems.CENTER]

  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    const pos = positions.get(child.id)!
    const resolvedMargin = toResolvedSpacing(
      child.margin,
      SCRATCH_CHILD_MARGIN,
    )
    const justifyMargin = computeJustificationMargin({
      justifyContent,
      index: i,
      count: children.length,
      remainingSpace,
      reverse: config.reverse,
    })

    let effectiveWidth = child.width
    let effectiveHeight = child.height
    let isStretched = false

    if (isStretchMode) {
      if (config.isRow && child.hasExplicitHeight === false) {
        const stretched = Math.max(
          0,
          innerHeight - resolvedMargin.top - resolvedMargin.bottom,
        )

        effectiveHeight = clampDimension({
          value: stretched,
          min: child.minHeight,
          max: child.maxHeight,
        })
        isStretched = effectiveHeight >= stretched
      } else if (!config.isRow && child.hasExplicitWidth === false) {
        const stretched = Math.max(
          0,
          innerWidth - resolvedMargin.left - resolvedMargin.right,
        )

        effectiveWidth = clampDimension({
          value: stretched,
          min: child.minWidth,
          max: child.maxWidth,
        })
        isStretched = effectiveWidth >= stretched
      }
    }

    const childCrossSize = config.isRow ? effectiveHeight : effectiveWidth

    pos.width = effectiveWidth
    pos.height = effectiveHeight
    pos[config.primaryAxis] += justificationShift + justifyMargin
    pos[config.secondaryAxis] = alignStrategy({
      containerWidth,
      containerHeight,
      pad,
      childCrossSize,
      childMargin: resolvedMargin,
      isRow: config.isRow,
      isStretched,
    })
  }

  return positions
}
