import type { ResolvedSpacing, SpacingValue } from '../core/types';
import type { AlignItemsValue, AlignSelfValue, ContentDirectionValue, FlexWrapValue, JustifyContentValue, LineBreakKindValue, TextAlignValue, VerticalAlignValue, WhitespaceValue } from './constants';
export interface LayoutBoxInput {
    readonly id: number;
    readonly width: number;
    readonly height: number;
    readonly margin: SpacingValue | ResolvedSpacing;
    readonly hasExplicitWidth?: boolean;
    readonly hasExplicitHeight?: boolean;
    readonly minWidth?: number;
    readonly maxWidth?: number;
    readonly minHeight?: number;
    readonly maxHeight?: number;
    readonly flexGrow?: number;
    readonly flexShrink?: number;
    readonly alignSelf?: AlignSelfValue;
}
export interface BoxPosition {
    x: number;
    y: number;
    width?: number;
    height?: number;
}
export interface BlockLayoutParams {
    readonly containerWidth: number;
    readonly containerHeight: number;
    readonly padding: SpacingValue | ResolvedSpacing;
    readonly gap?: number;
    readonly contentDirection: ContentDirectionValue;
    readonly justifyContent: JustifyContentValue;
    readonly alignItems: AlignItemsValue;
    readonly flexWrap?: FlexWrapValue;
    readonly children: readonly LayoutBoxInput[];
    readonly out?: Map<number, BoxPosition>;
}
export interface InlineGlyph {
    width: number;
    height: number;
    anchor: number;
    xadvance?: number;
    xoffset?: number;
    kerning?: number;
    offsetX: number;
    offsetY: number;
    lineBreak: LineBreakKindValue;
    glyph?: string;
    fontSize?: number;
    lineHeight?: number;
    lineBase?: number;
    verticalAlign?: VerticalAlignValue;
}
export type InlineLine = InlineGlyph[] & {
    lineHeight: number;
    lineBase: number;
    width: number;
    height: number;
    x: number;
    y: number;
};
export type InlineLinesResult = InlineLine[] & {
    width: number;
    height: number;
    interLine: number;
};
export interface InlineChildSource {
    readonly isText: boolean;
    readonly isInlineBlock: boolean;
    readonly inlines: InlineGlyph[] | null;
    readonly fontSize: number;
    readonly letterSpacing: number;
    readonly whiteSpace: WhitespaceValue;
    readonly breakOn: string;
}
export interface InlineLayoutParams {
    readonly innerWidth: number;
    readonly innerHeight: number;
    readonly interLine: number;
    readonly justifyContent: JustifyContentValue;
    readonly textAlign: TextAlignValue;
    readonly whiteSpace: WhitespaceValue;
    readonly children: readonly InlineChildSource[];
}
