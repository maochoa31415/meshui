import type { ResolvedSpacing } from '../core/types'
import {
  AlignItems,
  AlignSelf,
  ContentDirection,
  FlexWrap,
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

interface FlexLine {
  startIndex: number
  endIndex: number
  baseUsed: number
  crossSize: number
  hasFlex: boolean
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

const WRAP_EPSILON = 1e-6
const FLEX_EPSILON = 1e-9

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
const FLEX_LINE_POOL: FlexLine[] = []
const RESOLVED_PRIMARY: number[] = []
let frozenFlags = new Uint8Array(16)

function ensureFrozenFlagsCapacity(size: number): void {
  if (frozenFlags.length < size) {
    frozenFlags = new Uint8Array(Math.max(size, frozenFlags.length * 2))
  }
}

function getPooledFlexLine(index: number): FlexLine {
  let line = FLEX_LINE_POOL[index]

  if (!line) {
    line = {
      startIndex: 0,
      endIndex: 0,
      baseUsed: 0,
      crossSize: 0,
      hasFlex: false,
    }
    FLEX_LINE_POOL[index] = line
  }

  return line
}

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

interface BandAlignParams {
  readonly bandCenter: number
  readonly bandSize: number
  readonly childCrossSize: number
  readonly childMargin: ResolvedSpacing
  readonly isRow: boolean
  readonly isStretched: boolean
}

type BandAlignStrategy = (params: BandAlignParams) => number

function alignBandStart(params: BandAlignParams): number {
  const { bandCenter, bandSize, childCrossSize, childMargin, isRow } = params

  if (isRow) {
    const topEdge = bandCenter + bandSize / 2

    return topEdge - childCrossSize / 2 - childMargin.top
  }

  const leftEdge = bandCenter - bandSize / 2

  return leftEdge + childCrossSize / 2 + childMargin.left
}

function alignBandCenter(params: BandAlignParams): number {
  const { bandCenter, childMargin, isRow } = params

  if (isRow) {
    return bandCenter + (childMargin.bottom - childMargin.top) / 2
  }

  return bandCenter + (childMargin.left - childMargin.right) / 2
}

const ALIGN_STRATEGIES: Record<AlignItemsValue, BandAlignStrategy> = {
  [AlignItems.CENTER]: alignBandCenter,
  [AlignItems.STRETCH]: (params) => {
    if (params.isStretched) {
      return alignBandCenter(params)
    }

    return alignBandStart(params)
  },
  [AlignItems.START]: alignBandStart,
  [AlignItems.END]: ({
    bandCenter,
    bandSize,
    childCrossSize,
    childMargin,
    isRow,
  }) => {
    if (isRow) {
      const bottomEdge = bandCenter - bandSize / 2

      return bottomEdge + childCrossSize / 2 + childMargin.bottom
    }

    const rightEdge = bandCenter + bandSize / 2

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

function partitionFlexLines(params: {
  readonly children: readonly LayoutBoxInput[]
  readonly maxPrimary: number
  readonly gap: number
  readonly isRow: boolean
  readonly allowWrap: boolean
}): number {
  const { children, maxPrimary, gap, isRow, allowWrap } = params
  const canWrap = allowWrap && Number.isFinite(maxPrimary)

  let lineCount = 0
  let currentLine: FlexLine | null = null

  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    const margin = toResolvedSpacing(child.margin, SCRATCH_CHILD_MARGIN)
    const primary = isRow ? child.width : child.height
    const cross = isRow ? child.height : child.width
    const outerPrimary =
      primary
      + (isRow ? margin.left + margin.right : margin.top + margin.bottom)
    const outerCross =
      cross + (isRow ? margin.top + margin.bottom : margin.left + margin.right)
    const itemHasFlex = (child.flexGrow ?? 0) > 0 || (child.flexShrink ?? 0) > 0

    if (!currentLine) {
      currentLine = getPooledFlexLine(lineCount++)
      currentLine.startIndex = i
      currentLine.endIndex = i + 1
      currentLine.baseUsed = outerPrimary
      currentLine.crossSize = outerCross
      currentLine.hasFlex = itemHasFlex
      continue
    }

    const nextUsed = currentLine.baseUsed + gap + outerPrimary

    if (canWrap && nextUsed > maxPrimary + WRAP_EPSILON) {
      currentLine = getPooledFlexLine(lineCount++)
      currentLine.startIndex = i
      currentLine.endIndex = i + 1
      currentLine.baseUsed = outerPrimary
      currentLine.crossSize = outerCross
      currentLine.hasFlex = itemHasFlex
    } else {
      currentLine.endIndex = i + 1
      currentLine.baseUsed = nextUsed

      if (outerCross > currentLine.crossSize) {
        currentLine.crossSize = outerCross
      }

      if (itemHasFlex) {
        currentLine.hasFlex = true
      }
    }
  }

  return lineCount
}

function resolveLinePrimarySizes(params: {
  readonly children: readonly LayoutBoxInput[]
  readonly line: FlexLine
  readonly innerPrimary: number
  readonly isRow: boolean
}): number {
  const { children, line, innerPrimary, isRow } = params
  const start = line.startIndex
  const end = line.endIndex
  const count = end - start

  for (let i = start; i < end; i++) {
    const child = children[i]

    RESOLVED_PRIMARY[i] = isRow ? child.width : child.height
  }

  if (!line.hasFlex || !Number.isFinite(innerPrimary)) {
    return line.baseUsed
  }

  const initialFree = innerPrimary - line.baseUsed

  if (Math.abs(initialFree) <= FLEX_EPSILON) {
    return line.baseUsed
  }

  ensureFrozenFlagsCapacity(end)

  const isGrowing = initialFree > 0

  for (let i = start; i < end; i++) {
    const child = children[i]
    const factor = isGrowing
      ? (child.flexGrow ?? 0)
      : (child.flexShrink ?? 0)

    frozenFlags[i] = factor > 0 ? 0 : 1
  }

  let remainingFree = initialFree

  for (let iter = 0; iter < count; iter++) {
    let totalWeight = 0

    for (let i = start; i < end; i++) {
      if (frozenFlags[i] !== 0) {
        continue
      }

      const child = children[i]

      if (isGrowing) {
        totalWeight += child.flexGrow ?? 0
      } else {
        const base = RESOLVED_PRIMARY[i]
        const weight = base > 0 ? base : 1

        totalWeight += (child.flexShrink ?? 0) * weight
      }
    }

    if (
      totalWeight <= FLEX_EPSILON
      || Math.abs(remainingFree) <= FLEX_EPSILON
    ) {
      break
    }

    let newlyFrozen = false
    let clampedDelta = 0

    for (let i = start; i < end; i++) {
      if (frozenFlags[i] !== 0) {
        continue
      }

      const child = children[i]
      const base = RESOLVED_PRIMARY[i]
      const weight = isGrowing
        ? (child.flexGrow ?? 0)
        : (child.flexShrink ?? 0) * (base > 0 ? base : 1)
      const target = base + remainingFree * (weight / totalWeight)
      const clamped = clampDimension({
        value: target,
        min: isRow ? child.minWidth : child.minHeight,
        max: isRow ? child.maxWidth : child.maxHeight,
      })

      if (Math.abs(clamped - target) > FLEX_EPSILON) {
        RESOLVED_PRIMARY[i] = clamped
        frozenFlags[i] = 1
        clampedDelta += clamped - base
        newlyFrozen = true
      }
    }

    if (newlyFrozen) {
      remainingFree -= clampedDelta

      if (
        (isGrowing && remainingFree <= FLEX_EPSILON)
        || (!isGrowing && remainingFree >= -FLEX_EPSILON)
      ) {
        break
      }

      continue
    }

    for (let i = start; i < end; i++) {
      if (frozenFlags[i] !== 0) {
        continue
      }

      const child = children[i]
      const base = RESOLVED_PRIMARY[i]
      const weight = isGrowing
        ? (child.flexGrow ?? 0)
        : (child.flexShrink ?? 0) * (base > 0 ? base : 1)

      RESOLVED_PRIMARY[i] = Math.max(
        0,
        base + remainingFree * (weight / totalWeight),
      )
    }

    remainingFree = 0
    break
  }

  let deltaUsed = 0

  for (let i = start; i < end; i++) {
    const base = isRow ? children[i].width : children[i].height

    deltaUsed += RESOLVED_PRIMARY[i] - base
  }

  return line.baseUsed + deltaUsed
}

function layoutFlexLine(params: {
  readonly children: readonly LayoutBoxInput[]
  readonly line: FlexLine
  readonly positions: Map<number, BoxPosition>
  readonly primaryStartPos: number
  readonly innerPrimary: number
  readonly bandCenter: number
  readonly bandSize: number
  readonly gap: number
  readonly config: DirectionConfig
  readonly justifyContent: JustifyContentValue
  readonly alignItems: AlignItemsValue
}): void {
  const {
    children,
    line,
    positions,
    primaryStartPos,
    innerPrimary,
    bandCenter,
    bandSize,
    gap,
    config,
    justifyContent,
    alignItems,
  } = params
  const start = line.startIndex
  const end = line.endIndex
  const count = end - start
  const usedSpace = resolveLinePrimarySizes({
    children,
    line,
    innerPrimary,
    isRow: config.isRow,
  })
  const remainingSpace = innerPrimary - usedSpace
  const shiftStrategy =
    JUSTIFY_SHIFT_STRATEGIES[justifyContent]
    ?? JUSTIFY_SHIFT_STRATEGIES[JustifyContent.START]
  const justificationShift = shiftStrategy(remainingSpace) * config.reverse

  let cursor = primaryStartPos

  for (let i = start; i < end; i++) {
    const child = children[i]
    const localIndex = i - start
    const childPrimary = RESOLVED_PRIMARY[i]
    const resolvedMargin = toResolvedSpacing(
      child.margin,
      SCRATCH_CHILD_MARGIN,
    )
    const marginStart = getPrimaryMarginStart(resolvedMargin, config)
    const marginEnd = getPrimaryMarginEnd(resolvedMargin, config)

    if (localIndex > 0 && gap !== 0) {
      cursor += gap * config.reverse
    }

    cursor += marginStart * config.reverse

    let pos = positions.get(child.id)

    if (!pos) {
      pos = { x: 0, y: 0 }
      positions.set(child.id, pos)
    }

    const justifyMargin = computeJustificationMargin({
      justifyContent,
      index: localIndex,
      count,
      remainingSpace,
      reverse: config.reverse,
    })

    pos[config.primaryAxis] =
      cursor
      + (childPrimary / 2) * config.reverse
      + justificationShift
      + justifyMargin
    cursor += config.reverse * (childPrimary + marginEnd)

    const effectiveAlign: AlignItemsValue =
      child.alignSelf && child.alignSelf !== AlignSelf.AUTO
        ? child.alignSelf
        : alignItems
    const isStretchAlign = effectiveAlign === AlignItems.STRETCH

    let effectiveWidth = config.isRow ? childPrimary : child.width
    let effectiveHeight = config.isRow ? child.height : childPrimary
    let isStretched = false

    if (isStretchAlign) {
      if (config.isRow && child.hasExplicitHeight === false) {
        const stretched = Math.max(
          0,
          bandSize - resolvedMargin.top - resolvedMargin.bottom,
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
          bandSize - resolvedMargin.left - resolvedMargin.right,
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
    const alignStrategy =
      ALIGN_STRATEGIES[effectiveAlign] ?? ALIGN_STRATEGIES[AlignItems.CENTER]

    pos.width = effectiveWidth
    pos.height = effectiveHeight
    pos[config.secondaryAxis] = alignStrategy({
      bandCenter,
      bandSize,
      childCrossSize,
      childMargin: resolvedMargin,
      isRow: config.isRow,
      isStretched,
    })
  }
}

export interface MeasureWrappedParams {
  readonly children: readonly LayoutBoxInput[]
  readonly maxPrimary: number
  readonly gap?: number
  readonly isRow: boolean
}

export function measureWrappedBlockSize(params: MeasureWrappedParams): {
  readonly primary: number
  readonly cross: number
} {
  const { children, maxPrimary, gap = 0, isRow } = params

  if (children.length === 0) {
    return { primary: 0, cross: 0 }
  }

  const lineCount = partitionFlexLines({
    children,
    maxPrimary,
    gap,
    isRow,
    allowWrap: true,
  })

  let maxLinePrimary = 0
  let totalCross = 0

  for (let l = 0; l < lineCount; l++) {
    const line = FLEX_LINE_POOL[l]

    if (line.baseUsed > maxLinePrimary) {
      maxLinePrimary = line.baseUsed
    }

    totalCross += line.crossSize
  }

  totalCross += computeGapTotal(lineCount, gap)

  return {
    primary: maxLinePrimary,
    cross: totalCross,
  }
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
    flexWrap = FlexWrap.NOWRAP,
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
  const innerCross = config.isRow ? innerHeight : innerWidth
  const primaryStartPos = getPrimaryStartPos({
    containerWidth,
    containerHeight,
    pad,
    config,
  })
  const allowWrap = flexWrap !== FlexWrap.NOWRAP
  const lineCount = partitionFlexLines({
    children,
    maxPrimary: innerPrimary,
    gap,
    isRow: config.isRow,
    allowWrap,
  })

  if (!allowWrap) {
    const bandCenter = config.isRow
      ? (pad.bottom - pad.top) / 2
      : (pad.left - pad.right) / 2

    layoutFlexLine({
      children,
      line: FLEX_LINE_POOL[0],
      positions,
      primaryStartPos,
      innerPrimary,
      bandCenter,
      bandSize: innerCross,
      gap,
      config,
      justifyContent,
      alignItems,
    })
  } else {
    const isWrapReverse = flexWrap === FlexWrap.WRAP_REVERSE
    const crossDir: 1 | -1 = config.isRow
      ? (isWrapReverse ? 1 : -1)
      : (isWrapReverse ? -1 : 1)

    let crossCursor: number

    if (config.isRow) {
      crossCursor = isWrapReverse
        ? -containerHeight / 2 + pad.bottom
        : containerHeight / 2 - pad.top
    } else {
      crossCursor = isWrapReverse
        ? containerWidth / 2 - pad.right
        : -containerWidth / 2 + pad.left
    }

    for (let l = 0; l < lineCount; l++) {
      const line = FLEX_LINE_POOL[l]

      if (l > 0 && gap !== 0) {
        crossCursor += gap * crossDir
      }

      const bandCenter = crossCursor + (line.crossSize / 2) * crossDir

      layoutFlexLine({
        children,
        line,
        positions,
        primaryStartPos,
        innerPrimary,
        bandCenter,
        bandSize: line.crossSize,
        gap,
        config,
        justifyContent,
        alignItems,
      })

      crossCursor += line.crossSize * crossDir
    }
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

  return positions
}
