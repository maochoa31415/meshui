import { Vector2 } from 'three'
import { BestFit, DirtyFlag } from '../core/constants'
import type { ResolvedSpacing } from '../core/types'
import {
  computeBlockChildrenLayout,
  computeGapTotal,
} from '../layout/block-layout'
import { ContentDirection } from '../layout/constants'
import {
  computeBestFit,
  computeInlineLines,
  computeInlinesLayout,
} from '../layout/inline-layout'
import type {
  BoxPosition,
  InlineChildSource,
  InlineGlyph,
  InlineLinesResult,
  LayoutBoxInput,
} from '../layout/types'
import { Frame } from '../rendering/frame'
import { MaterialController } from '../rendering/material-controller'
import { UINode, type UINodeOptions } from './ui-node'

export interface BlockOptions extends UINodeOptions {
  readonly width?: number
  readonly height?: number
}

interface InlineMeasurableChild extends UINode {
  inlines: InlineGlyph[] | null
  fitFontSize?: number
  calculateInlines?(fontSize: number): void
}

interface MutableLayoutBoxInput {
  id: number
  width: number
  height: number
  margin: ResolvedSpacing
  hasExplicitWidth: boolean
  hasExplicitHeight: boolean
}

export class Block extends UINode {
  override readonly isBlock: boolean = true
  override readonly isBoxComponent: boolean = true

  readonly size = new Vector2(1, 1)
  readonly materials: MaterialController
  readonly frame: Frame

  override childrenPos = new Map<number, BoxPosition>()
  lines: InlineLinesResult | undefined = undefined

  private readonly layoutBoxInputsBuffer: MutableLayoutBoxInput[] = []
  private lastBestFitWidth = -1
  private lastBestFitHeight = -1

  constructor(options?: BlockOptions) {
    super(options)
    this.materials = new MaterialController(this.styles)
    this.frame = new Frame(this.materials.getBackgroundMaterial())
    this.frame.onBeforeRender = () => {
      this.materials.setClippingPlanes(this.getClippingPlanes())
    }

    this.add(this.frame)
    this.set(options)
    this.requestUpdate(DirtyFlag.Layout)
  }

  override getWidth(): number {
    if (
      this.hasLayoutSize
      && !this.context.scheduler.hasPendingFlag(this.id, DirtyFlag.Layout)
    ) {
      return this.layoutWidth
    }

    const localWidth = this.styles.getLocal('width')

    if (localWidth !== undefined) {
      return localWidth
    }

    const pad = this.getResolvedPadding()

    return this.computeIntrinsicInnerWidth(false) + pad.left + pad.right
  }

  override getHeight(): number {
    if (
      this.hasLayoutSize
      && !this.context.scheduler.hasPendingFlag(this.id, DirtyFlag.Layout)
    ) {
      return this.layoutHeight
    }

    const localHeight = this.styles.getLocal('height')

    if (localHeight !== undefined) {
      return localHeight
    }

    const pad = this.getResolvedPadding()

    return this.computeIntrinsicInnerHeight(false) + pad.top + pad.bottom
  }

  getInnerWidth(): number {
    const direction = this.getContentDirection()
    const isRow =
      direction === ContentDirection.ROW
      || direction === ContentDirection.ROW_REVERSE
    const localWidth = this.styles.getLocal('width')

    if (isRow && localWidth !== undefined) {
      const pad = this.getResolvedPadding()

      return localWidth - pad.left - pad.right
    }

    return this.computeIntrinsicInnerWidth(false)
  }

  getInnerHeight(): number {
    const direction = this.getContentDirection()
    const isRow =
      direction === ContentDirection.ROW
      || direction === ContentDirection.ROW_REVERSE
    const localHeight = this.styles.getLocal('height')

    if (!isRow && localHeight !== undefined) {
      const pad = this.getResolvedPadding()

      return localHeight - pad.top - pad.bottom
    }

    return this.computeIntrinsicInnerHeight(false)
  }

  override measureLayout(): void {
    const localWidth = this.styles.getLocal('width')
    const localHeight = this.styles.getLocal('height')
    const pad = this.getResolvedPadding()

    this.measuredWidth =
      localWidth !== undefined
        ? localWidth
        : this.computeIntrinsicInnerWidth(true) + pad.left + pad.right
    this.measuredHeight =
      localHeight !== undefined
        ? localHeight
        : this.computeIntrinsicInnerHeight(true) + pad.top + pad.bottom
    this.layoutWidth = this.measuredWidth
    this.layoutHeight = this.measuredHeight
    this.hasLayoutSize = true
  }

  parseParams(): void {
    const bestFit = this.getBestFit()
    const inlineChildren = this.childrenInlines as InlineMeasurableChild[]

    if (bestFit !== BestFit.NONE && this.childrenTexts.length > 0) {
      this.ensureInlineBlocksParsed(inlineChildren)

      const pad = this.getResolvedPadding()
      const innerWidth = this.getWidth() - pad.left - pad.right
      const innerHeight = this.getHeight() - pad.top - pad.bottom

      if (innerWidth > 0 && innerHeight > 0) {
        const applied = this.applyBestFit({
          mode: bestFit,
          inlineChildren,
          innerWidth,
          innerHeight,
        })

        this.lastBestFitWidth = applied ? innerWidth : -1
        this.lastBestFitHeight = applied ? innerHeight : -1

        for (const child of this.childrenTexts) {
          this.context.scheduler.clearPendingFlags(child.id, DirtyFlag.Parse)
        }
      } else {
        this.lastBestFitWidth = -1
        this.lastBestFitHeight = -1
      }
    } else {
      this.lastBestFitWidth = -1
      this.lastBestFitHeight = -1

      for (const child of this.childrenTexts as InlineMeasurableChild[]) {
        if (child.fitFontSize !== undefined) {
          child.fitFontSize = undefined
          child.requestUpdate(DirtyFlag.Parse)
        }
      }
    }
  }

  updateLayout(): void {
    if (!this.hasLayoutSize) {
      this.measureLayout()
    }

    const width = this.layoutWidth
    const height = this.layoutHeight

    if (!width || !height) {
      console.warn(
        'Block got no dimension from its parameters or from children parameters',
      )

      return
    }

    const depth = this.getParentsNumber()

    this.size.set(width, height)
    this.frame.scale.set(width, height, 1)
    this.materials.updateBackgroundUniforms(this.size)
    this.materials.updateDepthLayer(depth)
    this.frame.renderOrder = depth * 2

    if (this.autoLayout) {
      this.applyPositionFromParent()
    }

    const bestFit = this.getBestFit()

    if (bestFit !== BestFit.NONE && this.childrenTexts.length > 0) {
      const pad = this.getResolvedPadding()
      const innerWidth = width - pad.left - pad.right
      const innerHeight = height - pad.top - pad.bottom

      if (
        innerWidth > 0
        && innerHeight > 0
        && (
          innerWidth !== this.lastBestFitWidth
          || innerHeight !== this.lastBestFitHeight
        )
      ) {
        const inlineChildren = this.childrenInlines as InlineMeasurableChild[]

        this.ensureInlineBlocksParsed(inlineChildren)

        const applied = this.applyBestFit({
          mode: bestFit,
          inlineChildren,
          innerWidth,
          innerHeight,
        })

        this.lastBestFitWidth = applied ? innerWidth : -1
        this.lastBestFitHeight = applied ? innerHeight : -1
      }
    }

    if (this.childrenInlines.length > 0) {
      this.computeInlinesPosition()
    }

    this.computeChildrenPosition()

    if (this.parentUI) {
      this.position.z = this.getOffset()
    }
  }

  updateInner(): void {
    if (this.parentUI) {
      this.position.z = this.getOffset()
    }

    this.materials.updateBackgroundUniforms(this.size)
  }

  override dispose(): void {
    super.dispose()
    this.materials.dispose()
  }

  protected computeChildrenPosition(): void {
    if (this.childrenBoxes.length === 0) {
      this.childrenPos.clear()

      return
    }

    const inputs = this.fillLayoutBoxInputsBuffer()

    computeBlockChildrenLayout({
      containerWidth: this.layoutWidth,
      containerHeight: this.layoutHeight,
      padding: this.getResolvedPadding(),
      gap: this.getGap(),
      contentDirection: this.getContentDirection(),
      justifyContent: this.getJustifyContent(),
      alignItems: this.getAlignItems(),
      children: inputs,
      out: this.childrenPos,
    })

    for (let i = 0; i < this.childrenBoxes.length; i++) {
      const child = this.childrenBoxes[i]
      const slot = this.childrenPos.get(child.id)

      if (slot) {
        child.applyStretchedLayoutSize(slot.width, slot.height)
      }
    }
  }

  protected computeInlinesPosition(): void {
    const pad = this.getResolvedPadding()
    const innerWidth = this.layoutWidth - pad.left - pad.right
    const innerHeight = this.layoutHeight - pad.top - pad.bottom
    const lines = computeInlinesLayout({
      innerWidth,
      innerHeight,
      interLine: this.getInterLine(),
      justifyContent: this.getJustifyContent(),
      textAlign: this.getTextAlign(),
      whiteSpace: this.getWhiteSpace(),
      children: this.toInlineChildSources(),
    })
    const shiftX = (pad.left - pad.right) / 2
    const shiftY = (pad.bottom - pad.top) / 2

    if (shiftX !== 0 || shiftY !== 0) {
      for (const line of lines) {
        line.x += shiftX
        line.y += shiftY

        for (const inline of line) {
          inline.offsetX += shiftX
          inline.offsetY += shiftY
        }
      }
    }

    this.lines = lines
  }

  private computeIntrinsicInnerWidth(useMeasured: boolean): number {
    const direction = this.getContentDirection()
    const isRow =
      direction === ContentDirection.ROW
      || direction === ContentDirection.ROW_REVERSE

    if (isRow) {
      let total = 0

      for (let i = 0; i < this.childrenBoxes.length; i++) {
        const child = this.childrenBoxes[i]
        const margin = child.getResolvedMargin()
        const childW = useMeasured
          ? child.getMeasuredWidth()
          : child.getWidth()

        total += childW + margin.left + margin.right
      }

      return total + computeGapTotal(this.childrenBoxes.length, this.getGap())
    }

    let max = 0

    for (let i = 0; i < this.childrenBoxes.length; i++) {
      const child = this.childrenBoxes[i]
      const margin = child.getResolvedMargin()
      const childW = useMeasured
        ? child.getMeasuredWidth()
        : child.getWidth()
      const candidate = childW + margin.left + margin.right

      if (candidate > max) {
        max = candidate
      }
    }

    return max
  }

  private computeIntrinsicInnerHeight(useMeasured: boolean): number {
    const direction = this.getContentDirection()
    const isRow =
      direction === ContentDirection.ROW
      || direction === ContentDirection.ROW_REVERSE

    if (isRow) {
      let max = 0

      for (let i = 0; i < this.childrenBoxes.length; i++) {
        const child = this.childrenBoxes[i]
        const margin = child.getResolvedMargin()
        const childH = useMeasured
          ? child.getMeasuredHeight()
          : child.getHeight()
        const candidate = childH + margin.top + margin.bottom

        if (candidate > max) {
          max = candidate
        }
      }

      return max
    }

    let total = 0

    for (let i = 0; i < this.childrenBoxes.length; i++) {
      const child = this.childrenBoxes[i]
      const margin = child.getResolvedMargin()
      const childH = useMeasured
        ? child.getMeasuredHeight()
        : child.getHeight()

      total += childH + margin.top + margin.bottom
    }

    return total + computeGapTotal(this.childrenBoxes.length, this.getGap())
  }

  private fillLayoutBoxInputsBuffer(): readonly LayoutBoxInput[] {
    const count = this.childrenBoxes.length
    const buffer = this.layoutBoxInputsBuffer

    buffer.length = count

    for (let i = 0; i < count; i++) {
      const child = this.childrenBoxes[i]
      const margin = child.getResolvedMargin()
      const width = child.getMeasuredWidth()
      const height = child.getMeasuredHeight()
      const hasExplicitWidth = child.styles.getLocal('width') !== undefined
      const hasExplicitHeight = child.styles.getLocal('height') !== undefined
      const existing = buffer[i]

      if (existing) {
        existing.id = child.id
        existing.width = width
        existing.height = height
        existing.margin = margin
        existing.hasExplicitWidth = hasExplicitWidth
        existing.hasExplicitHeight = hasExplicitHeight
      } else {
        buffer[i] = {
          id: child.id,
          width,
          height,
          margin,
          hasExplicitWidth,
          hasExplicitHeight,
        }
      }
    }

    return buffer
  }

  private ensureInlineBlocksParsed(
    inlineChildren: readonly InlineMeasurableChild[],
  ): void {
    for (const child of inlineChildren) {
      if (
        child.isInlineBlock
        && (
          child.inlines === null
          || this.context.scheduler.hasPendingFlag(child.id, DirtyFlag.Parse)
        )
      ) {
        child.parseParams()
        this.context.scheduler.clearPendingFlags(child.id, DirtyFlag.Parse)
      }
    }
  }

  private toInlineChildSources(): InlineChildSource[] {
    const inlineChildren = this.childrenInlines as InlineMeasurableChild[]

    return inlineChildren.map((child) => ({
      isText: child.isText,
      isInlineBlock: child.isInlineBlock,
      inlines: child.inlines,
      fontSize: child.fitFontSize ?? child.getFontSize(),
      letterSpacing: child.getLetterSpacing(),
      whiteSpace: child.getWhiteSpace(),
      breakOn: child.getBreakOn(),
    }))
  }

  private applyBestFit(params: {
    readonly mode: typeof BestFit[keyof typeof BestFit]
    readonly inlineChildren: InlineMeasurableChild[]
    readonly innerWidth: number
    readonly innerHeight: number
  }): boolean {
    const { mode, inlineChildren, innerWidth, innerHeight } = params
    const firstText = inlineChildren.find((child) => child.isText)
    const hasMeasurableText = inlineChildren.some(
      (child) =>
        child.isText
        && Boolean(child.content)
        && child.getFontAsset() !== null,
    )

    if (!firstText || !hasMeasurableText) {
      for (const child of inlineChildren) {
        if (!child.isInlineBlock) {
          child.fitFontSize = undefined
        }
      }

      return false
    }

    const baseFontSize = firstText.getFontSize()
    const initialMultiplier =
      firstText.fitFontSize && baseFontSize > 0
        ? firstText.fitFontSize / baseFontSize
        : 1

    computeBestFit({
      mode,
      innerWidth,
      innerHeight,
      initialMultiplier,
      measureSize: (multiplier) => {
        for (const child of inlineChildren) {
          if (child.isInlineBlock || !child.calculateInlines) {
            continue
          }

          child.fitFontSize = child.getFontSize() * multiplier
          child.calculateInlines(child.fitFontSize)
        }

        const lines = computeInlineLines({
          innerWidth,
          interLine: this.getInterLine(),
          whiteSpace: this.getWhiteSpace(),
          children: this.toInlineChildSources(),
        })

        return {
          width: lines.width,
          height: Math.abs(lines.height),
        }
      },
      resetToBaseSize: () => {
        for (const child of inlineChildren) {
          if (child.isInlineBlock) {
            continue
          }

          child.fitFontSize = undefined
          child.calculateInlines?.(child.getFontSize())
        }
      },
    })

    return true
  }
}
