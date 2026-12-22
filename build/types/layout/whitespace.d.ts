import { type LineBreakKindValue, type WhitespaceValue } from './constants';
import type { InlineChildSource, InlineGlyph } from './types';
export interface ShouldBreakParams {
    readonly children: readonly InlineChildSource[];
    readonly childIndex: number;
    readonly glyphIndex: number;
    readonly lastInlineOffset: number;
    readonly innerWidth: number;
    readonly prevInline: InlineGlyph | undefined;
    readonly prevBreakOn: string;
    readonly prevIsInlineBlock: boolean;
}
export declare function collapseWhitespaceOnString(rawText: string, whiteSpace: WhitespaceValue): string;
export declare function newlineBreakability(whiteSpace: WhitespaceValue): LineBreakKindValue;
export declare function shouldBreak(params: ShouldBreakParams): boolean;
export declare function collapseWhitespaceOnInlines(line: readonly InlineGlyph[], whiteSpace: WhitespaceValue): number;
