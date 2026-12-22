import { DEFAULT_INLINE_BLOCK_SIZE } from '../core/constants'
import { LineBreakKind } from '../layout/constants'
import type { InlineGlyph } from '../layout/types'
import { Block, type BlockOptions } from './block'

export type InlineBlockOptions = BlockOptions

export class InlineBlock extends Block {
  override readonly isBlock = false
  override readonly isInlineBlock = true
  override readonly isInline = true
  override readonly isBoxComponent = false

  inlines: InlineGlyph[] | null = null

  constructor(options?: InlineBlockOptions) {
    super(options?.context ? { context: options.context } : undefined)
    this.set(options)
  }

  override parseParams(): void {
    const localWidth = this.styles.getLocal('width')
    const localHeight = this.styles.getLocal('height')

    if (!localWidth) {
      console.warn(
        `inlineBlock has no width. Set to ${DEFAULT_INLINE_BLOCK_SIZE} by default`,
      )
    }

    if (!localHeight) {
      console.warn(
        `inlineBlock has no height. Set to ${DEFAULT_INLINE_BLOCK_SIZE} by default`,
      )
    }

    const nextWidth = localWidth ?? DEFAULT_INLINE_BLOCK_SIZE
    const nextHeight = localHeight ?? DEFAULT_INLINE_BLOCK_SIZE

    if (this.inlines && this.inlines.length > 0) {
      const box = this.inlines[0]

      box.width = nextWidth
      box.height = nextHeight
      box.anchor = 0
      box.lineBreak = LineBreakKind.POSSIBLE
    } else {
      this.inlines = [
        {
          width: nextWidth,
          height: nextHeight,
          anchor: 0,
          offsetX: 0,
          offsetY: 0,
          lineBreak: LineBreakKind.POSSIBLE,
        },
      ]
    }
  }

  override measureLayout(): void {
    super.measureLayout()

    if (this.measuredWidth === 0 && this.inlines && this.inlines.length > 0) {
      this.measuredWidth = this.inlines[0].width
      this.layoutWidth = this.measuredWidth
    }

    if (this.measuredHeight === 0 && this.inlines && this.inlines.length > 0) {
      this.measuredHeight = this.inlines[0].height
      this.layoutHeight = this.measuredHeight
    }
  }

  override updateLayout(): void {
    if (!this.hasLayoutSize) {
      this.measureLayout()
    }

    const width = this.layoutWidth
    const height = this.layoutHeight

    if (this.inlines && this.inlines.length > 0) {
      const box = this.inlines[0]

      this.position.set(
        box.width / 2 + box.offsetX,
        box.height / 2 + box.offsetY,
        0,
      )
    }

    const depth = this.getParentsNumber()

    this.size.set(width, height)
    this.frame.scale.set(width, height, 1)
    this.materials.updateBackgroundUniforms(this.size)
    this.materials.updateDepthLayer(depth)
    this.frame.renderOrder = depth * 2

    if (this.childrenInlines.length > 0) {
      this.computeInlinesPosition()
    }

    this.computeChildrenPosition()
    this.position.z = this.getOffset()
  }

  override updateInner(): void {
    this.position.z = this.getOffset()
    this.materials.updateBackgroundUniforms(this.size)
  }
}
