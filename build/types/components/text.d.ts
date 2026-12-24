import type { Mesh } from 'three';
import type { InlineGlyph } from '../layout/types';
import { MaterialController } from '../rendering/material-controller';
import { UINode, type UINodeOptions } from './ui-node';
export interface TextOptions extends UINodeOptions {
    readonly content?: string;
}
export declare class Text extends UINode {
    readonly isText = true;
    readonly isInline = true;
    readonly materials: MaterialController;
    inlines: InlineGlyph[] | null;
    fitFontSize: number | undefined;
    textContent: Mesh | null;
    private activeTextType;
    private uploadedInlinesRef;
    private uploadedFontRef;
    private uploadedGlyphSnapshot;
    private uploadedGlyphCount;
    constructor(options?: TextOptions);
    parseParams(): void;
    updateLayout(): void;
    updateInner(): void;
    calculateInlines(fontSize: number): void;
    dispose(): void;
    private hasGlyphLayoutChanged;
    private recordUploadedGlyphSnapshot;
    private disposeTextMesh;
}
