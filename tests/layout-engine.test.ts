import { describe, expect, it } from 'vitest'
import {
  clampDimension,
  computeBlockChildrenLayout,
} from '../src/layout/block-layout'
import {
  AlignItems,
  ContentDirection,
  JustifyContent,
  LineBreakKind,
  TextAlign,
  Whitespace,
} from '../src/layout/constants'
import { computeInlineLines } from '../src/layout/inline-layout'
import { resolveSpacing } from '../src/layout/spacing'
import { applyTextAlign } from '../src/layout/text-align'
import type {
  BoxPosition,
  InlineChildSource,
  InlineGlyph,
  InlineLine,
} from '../src/layout/types'
import {
  collapseWhitespaceOnString,
  newlineBreakability,
} from '../src/layout/whitespace'

describe('Pure layout engine strategies (without Three.js)', () => {
  it('computes column and row-reverse child positions accurately', () => {
    const children = [
      { id: 1, width: 0.4, height: 0.2, margin: 0 },
      { id: 2, width: 0.4, height: 0.2, margin: 0 },
    ]
    const colPositions = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 2,
      padding: 0,
      contentDirection: ContentDirection.COLUMN,
      justifyContent: JustifyContent.CENTER,
      alignItems: AlignItems.START,
      children,
    })

    expect(colPositions.get(1)!.y).toBeGreaterThan(colPositions.get(2)!.y)
    expect(colPositions.get(1)!.x).toBeCloseTo(-0.8)

    const rowRevPositions = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 2,
      padding: 0,
      contentDirection: ContentDirection.ROW_REVERSE,
      justifyContent: JustifyContent.SPACE_BETWEEN,
      alignItems: AlignItems.END,
      children,
    })

    expect(rowRevPositions.get(1)!.x).toBeGreaterThan(rowRevPositions.get(2)!.x)
    expect(rowRevPositions.get(1)!.y).toBeCloseTo(-0.9)
  })

  it('collapses whitespace strings and determines newline breakability', () => {
    expect(
      collapseWhitespaceOnString('hello   \n  world', Whitespace.NORMAL),
    ).toBe('hello world')
    expect(
      collapseWhitespaceOnString('a   \n   b', Whitespace.PRE_LINE),
    ).toBe('a\nb')
    expect(newlineBreakability(Whitespace.PRE_LINE)).toBe('mandatory')
    expect(newlineBreakability(Whitespace.NORMAL)).toBeNull()
  })

  it('aligns inline lines left, center, and right', () => {
    const createLine = (): InlineLine => {
      const line = [
        {
          width: 0.2,
          height: 0.1,
          anchor: 0,
          offsetX: 0,
          offsetY: 0,
          lineBreak: null,
          glyph: 'a',
        },
      ] as unknown as InlineLine

      line.width = 0.2
      line.height = 0.1
      line.lineHeight = 0.1
      line.lineBase = 0.1
      line.x = 0
      line.y = 0

      return line
    }

    const leftLine = createLine()

    applyTextAlign({
      lines: [leftLine],
      alignment: TextAlign.LEFT,
      innerWidth: 2,
    })
    expect(leftLine.x).toBeCloseTo(-1)

    const rightLine = createLine()

    applyTextAlign({
      lines: [rightLine],
      alignment: TextAlign.RIGHT,
      innerWidth: 2,
    })
    expect(rightLine.x).toBeCloseTo(0.8)
  })

  it('resolves scalar, 2-tuple, and 4-tuple spacing values', () => {
    expect(resolveSpacing(0.1)).toEqual({
      top: 0.1,
      right: 0.1,
      bottom: 0.1,
      left: 0.1,
    })
    expect(resolveSpacing([0.05, 0.2])).toEqual({
      top: 0.05,
      right: 0.2,
      bottom: 0.05,
      left: 0.2,
    })
    expect(resolveSpacing([0.1, 0.2, 0.3, 0.4])).toEqual({
      top: 0.1,
      right: 0.2,
      bottom: 0.3,
      left: 0.4,
    })
  })

  it('applies gap and asymmetric padding/margin in block layout', () => {
    const children = [
      { id: 1, width: 0.4, height: 0.2, margin: [0, 0, 0, 0.1] as const },
      { id: 2, width: 0.4, height: 0.2, margin: 0 },
    ]
    const rowPos = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 1,
      padding: [0.1, 0.05, 0.2, 0.15],
      gap: 0.1,
      contentDirection: ContentDirection.ROW,
      justifyContent: JustifyContent.START,
      alignItems: AlignItems.START,
      children,
    })

    // Left edge = -1 + 0.15 = -0.85; child 1 has left margin 0.1, width 0.4
    // => center at -0.85 + 0.1 + 0.2 = -0.55
    expect(rowPos.get(1)!.x).toBeCloseTo(-0.55)
    // Child 2 starts after child 1 (-0.35) + gap (0.1) = -0.25 => center -0.05
    expect(rowPos.get(2)!.x).toBeCloseTo(-0.05)
    // Top edge = 0.5 - 0.1 = 0.4; child height 0.2 => center at 0.3
    expect(rowPos.get(1)!.y).toBeCloseTo(0.3)
    expect(rowPos.get(2)!.y).toBeCloseTo(0.3)
  })

  it('continues justifying lines after a full line and preserves glyph order on justify-right', () => {
    const makeWordLine = (width: number): InlineLine => {
      const glyphs: InlineGlyph[] = [
        {
          width: 0.2,
          height: 0.1,
          anchor: 0,
          offsetX: 0,
          offsetY: 0,
          lineBreak: null,
          glyph: 'a',
        },
        {
          width: 0.1,
          height: 0.1,
          anchor: 0,
          offsetX: 0.2,
          offsetY: 0,
          lineBreak: LineBreakKind.POSSIBLE,
          glyph: ' ',
        },
        {
          width: 0.2,
          height: 0.1,
          anchor: 0,
          offsetX: 0.3,
          offsetY: 0,
          lineBreak: null,
          glyph: 'b',
        },
      ]
      const line = glyphs as unknown as InlineLine

      line.width = width
      line.height = 0.1
      line.lineHeight = 0.1
      line.lineBase = 0.1
      line.x = 0
      line.y = 0

      return line
    }

    const fullFirstLine = makeWordLine(2)
    const middleLine = makeWordLine(0.5)
    const lastLine = makeWordLine(0.5)

    applyTextAlign({
      lines: [fullFirstLine, middleLine, lastLine],
      alignment: TextAlign.JUSTIFY_LEFT,
      innerWidth: 2,
    })

    // Middle line: base offset -1 + glyph 2 initial 0.3 + remaining 1.5 = 0.8
    expect(middleLine[2].offsetX).toBeCloseTo(0.8)
    // Last line skipped by justify-left: -1 + 0.3 = -0.7
    expect(lastLine[2].offsetX).toBeCloseTo(-0.7)

    const rightLine = makeWordLine(0.5)
    const trailingLine = makeWordLine(0.5)

    applyTextAlign({
      lines: [rightLine, trailingLine],
      alignment: TextAlign.JUSTIFY_RIGHT,
      innerWidth: 2,
    })

    expect(rightLine[0].glyph).toBe('a')
    expect(rightLine[2].glyph).toBe('b')
    // Right offset = -0.5 + 1 = 0.5; 'a' shifts left by -1.5 => -1.0
    expect(rightLine[0].offsetX).toBeCloseTo(-1)
    expect(rightLine[2].offsetX).toBeCloseTo(0.8)
  })

  it('wraps words cleanly across sibling Text and InlineBlock nodes', () => {
    const makeTextChild = (text: string): InlineChildSource => ({
      isText: true,
      isInlineBlock: false,
      fontSize: 0.2,
      letterSpacing: 0,
      whiteSpace: Whitespace.NORMAL,
      breakOn: '- ,.:?!\n',
      inlines: Array.from(text).map((ch) => ({
        width: 0.2,
        height: 0.2,
        xadvance: 0.2,
        xoffset: 0,
        anchor: 0,
        offsetX: 0,
        offsetY: 0,
        lineBreak: '- ,.:?!\n'.includes(ch) ? LineBreakKind.POSSIBLE : null,
        glyph: ch,
      })),
    })

    const makeInlineBoxChild = (width: number): InlineChildSource => ({
      isText: false,
      isInlineBlock: true,
      fontSize: 0.2,
      letterSpacing: 0,
      whiteSpace: Whitespace.NORMAL,
      breakOn: '- ,.:?!\n',
      inlines: [
        {
          width,
          height: 0.2,
          anchor: 0,
          offsetX: 0,
          offsetY: 0,
          lineBreak: LineBreakKind.POSSIBLE,
        },
      ],
    })

    // Case 1: 'Hello ' (1.2) + 'world' (1.0) in 1.7 => wraps at index 0
    const splitAfterSpace = computeInlineLines({
      innerWidth: 1.7,
      interLine: 0.02,
      whiteSpace: Whitespace.NORMAL,
      children: [makeTextChild('Hello '), makeTextChild('world')],
    })

    expect(splitAfterSpace).toHaveLength(2)
    expect(splitAfterSpace[1][0].glyph).toBe('w')

    // Case 2: 'Hi ' (0.6) + 'super' (1.0) + 'long' (0.8) in 1.8 => united
    const unitedWord = computeInlineLines({
      innerWidth: 1.8,
      interLine: 0.02,
      whiteSpace: Whitespace.NORMAL,
      children: [
        makeTextChild('Hi '),
        makeTextChild('super'),
        makeTextChild('long'),
      ],
    })

    expect(unitedWord).toHaveLength(2)
    expect(unitedWord[1][0].glyph).toBe('s')

    // Case 3: 'Tag:' (0.8) + InlineBlock(0.5) + 'Label' (1.0) in innerWidth 1.5
    const afterInlineBox = computeInlineLines({
      innerWidth: 1.5,
      interLine: 0.02,
      whiteSpace: Whitespace.NORMAL,
      children: [
        makeTextChild('Tag:'),
        makeInlineBoxChild(0.5),
        makeTextChild('Label'),
      ],
    })

    expect(afterInlineBox).toHaveLength(2)
    expect(afterInlineBox[0]).toHaveLength(5)
    expect(afterInlineBox[1][0].glyph).toBe('L')

    // Case 4: 'Tag:' (0.8) + InlineBlock(0.9) in 1.5 => breaks before box
    const beforeInlineBox = computeInlineLines({
      innerWidth: 1.5,
      interLine: 0.02,
      whiteSpace: Whitespace.NORMAL,
      children: [makeTextChild('Tag:'), makeInlineBoxChild(0.9)],
    })

    expect(beforeInlineBox).toHaveLength(2)
    expect(beforeInlineBox[0]).toHaveLength(4)
    expect(beforeInlineBox[1][0].width).toBeCloseTo(0.9)
  })

  it('stretches auto cross-axis children and aligns explicit children to START under alignItems stretch', () => {
    // Column: innerWidth = 2 - 0.1(left) - 0.2(right) = 1.7
    const colPositions = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 2,
      padding: [0.05, 0.2, 0.05, 0.1],
      contentDirection: ContentDirection.COLUMN,
      justifyContent: JustifyContent.START,
      alignItems: AlignItems.STRETCH,
      children: [
        {
          id: 1,
          width: 0,
          height: 0.3,
          margin: [0, 0.1, 0, 0.05] as const,
          hasExplicitWidth: false,
          hasExplicitHeight: true,
        },
        {
          id: 2,
          width: 0.4,
          height: 0.3,
          margin: [0, 0, 0, 0.1] as const,
          hasExplicitWidth: true,
          hasExplicitHeight: true,
        },
      ],
    })

    // Auto child 1: stretched width = 1.7 - 0.05 - 0.1 = 1.55
    // Center x = (0.1 - 0.2 + 0.05 - 0.1) / 2 = -0.075
    expect(colPositions.get(1)!.width).toBeCloseTo(1.55)
    expect(colPositions.get(1)!.height).toBeCloseTo(0.3)
    expect(colPositions.get(1)!.x).toBeCloseTo(-0.075)

    // Explicit child 2: width stays 0.4, aligned START (-1 + 0.1 + 0.1 + 0.2)
    expect(colPositions.get(2)!.width).toBeCloseTo(0.4)
    expect(colPositions.get(2)!.x).toBeCloseTo(-0.6)

    // Row: innerHeight = 1 - 0.1(top) - 0.2(bottom) = 0.7
    const rowPositions = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 1,
      padding: [0.1, 0.05, 0.2, 0.05],
      contentDirection: ContentDirection.ROW,
      justifyContent: JustifyContent.START,
      alignItems: AlignItems.STRETCH,
      children: [
        {
          id: 10,
          width: 0.4,
          height: 0,
          margin: [0.05, 0, 0.1, 0] as const,
          hasExplicitWidth: true,
          hasExplicitHeight: false,
        },
        {
          id: 11,
          width: 0.4,
          height: 0.2,
          margin: 0,
          hasExplicitWidth: true,
          hasExplicitHeight: true,
        },
      ],
    })

    // Auto child 10: stretched height = 0.7 - 0.05 - 0.1 = 0.55
    // Center y = (0.2 - 0.1 + 0.1 - 0.05) / 2 = 0.075
    expect(rowPositions.get(10)!.height).toBeCloseTo(0.55)
    expect(rowPositions.get(10)!.width).toBeCloseTo(0.4)
    expect(rowPositions.get(10)!.y).toBeCloseTo(0.075)

    // Explicit child 11: height stays 0.2, aligned to START (0.5 - 0.1 - 0.1)
    expect(rowPositions.get(11)!.height).toBeCloseTo(0.2)
    expect(rowPositions.get(11)!.y).toBeCloseTo(0.3)
  })

  it('reuses out Map and BoxPosition entries in-place and prunes removed IDs', () => {
    const out = new Map<number, BoxPosition>()
    const firstResult = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 1,
      padding: 0,
      contentDirection: ContentDirection.ROW,
      justifyContent: JustifyContent.SPACE_EVENLY,
      alignItems: AlignItems.CENTER,
      out,
      children: [
        { id: 1, width: 0.4, height: 0.2, margin: 0 },
        { id: 2, width: 0.4, height: 0.2, margin: 0 },
      ],
    })
    const pos1Ref = out.get(1)

    expect(firstResult).toBe(out)
    expect(out.size).toBe(2)

    const secondResult = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 1,
      padding: 0,
      contentDirection: ContentDirection.ROW,
      justifyContent: JustifyContent.CENTER,
      alignItems: AlignItems.CENTER,
      out,
      children: [{ id: 1, width: 0.4, height: 0.2, margin: 0 }],
    })

    expect(secondResult).toBe(out)
    expect(out.size).toBe(1)
    expect(out.has(2)).toBe(false)
    expect(out.get(1)).toBe(pos1Ref)
    expect(out.get(1)!.x).toBeCloseTo(0)
  })

  it('clamps dimensions with CSS min-over-max precedence and constrains stretch', () => {
    expect(clampDimension({ value: 0.5, min: 0.2, max: 0.8 })).toBeCloseTo(0.5)
    expect(clampDimension({ value: 0.1, min: 0.2, max: 0.8 })).toBeCloseTo(0.2)
    expect(clampDimension({ value: 1.2, min: 0.2, max: 0.8 })).toBeCloseTo(0.8)
    // CSS precedence: min wins over max when min > max
    expect(clampDimension({ value: 0.5, min: 0.9, max: 0.4 })).toBeCloseTo(0.9)
    expect(clampDimension({ value: -0.3 })).toBe(0)

    const colPositions = computeBlockChildrenLayout({
      containerWidth: 2,
      containerHeight: 2,
      padding: 0.1,
      contentDirection: ContentDirection.COLUMN,
      justifyContent: JustifyContent.START,
      alignItems: AlignItems.STRETCH,
      children: [
        {
          id: 1,
          width: 0,
          height: 0.3,
          margin: 0,
          hasExplicitWidth: false,
          hasExplicitHeight: true,
          maxWidth: 0.6,
        },
        {
          id: 2,
          width: 0,
          height: 0.3,
          margin: 0,
          hasExplicitWidth: false,
          hasExplicitHeight: true,
          minWidth: 2.2,
        },
      ],
    })

    // Inner width is 1.8; child 1 capped at maxWidth 0.6 and aligned to START
    // Left edge = -1 + 0.1 = -0.9; center = -0.9 + 0.3 = -0.6
    expect(colPositions.get(1)!.width).toBeCloseTo(0.6)
    expect(colPositions.get(1)!.x).toBeCloseTo(-0.6)

    // Child 2 expanded to minWidth 2.2
    expect(colPositions.get(2)!.width).toBeCloseTo(2.2)
  })
})
