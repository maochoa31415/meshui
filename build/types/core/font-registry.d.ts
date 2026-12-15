import { Texture } from 'three';
import type { Disposable, FontAsset, FontJson, FontSubscriber } from './types';
export interface FontRecord {
    readonly component: FontSubscriber;
    jsonKey?: string;
    textureKey?: string;
    asset?: FontAsset;
}
export interface AddFontParams {
    readonly name: string;
    readonly json: FontJson;
    readonly texture?: Texture;
}
export interface LoadFontParams {
    readonly name?: string;
    readonly jsonUrl: string;
    readonly textureUrl?: string;
}
export interface FontFileLoaderLike {
    load(url: string, onLoad?: (data: string | ArrayBuffer) => void, onProgress?: (event: ProgressEvent) => void, onError?: (err: unknown) => void): void;
}
export interface FontTextureLoaderLike {
    load(url: string, onLoad?: (texture: Texture) => void, onProgress?: (event: ProgressEvent) => void, onError?: (err: unknown) => void): Texture | void;
}
export interface FontRegistryOptions {
    readonly fileLoader?: FontFileLoaderLike;
    readonly textureLoader?: FontTextureLoaderLike;
}
export declare function createFontAsset(params: AddFontParams): FontAsset;
export declare class FontRegistry implements Disposable {
    private readonly fileLoader;
    private readonly textureLoader;
    private readonly fonts;
    private readonly textures;
    private readonly requestedFonts;
    private readonly requestedTextures;
    private readonly pendingFontLoads;
    private readonly pendingTextureLoads;
    private readonly records;
    constructor(options?: FontRegistryOptions);
    addFont(params: AddFontParams): FontAsset;
    loadFont(params: LoadFontParams): Promise<FontAsset>;
    hasFont(name: string): boolean;
    getFont(name: string): FontAsset | undefined;
    setFontFamily(subscriber: FontSubscriber, fontFamily: string | FontJson | FontAsset): void;
    setFontTexture(subscriber: FontSubscriber, textureOrUrl: string | Texture): void;
    getFontOf(subscriber: FontSubscriber): FontRecord | undefined;
    unregister(componentId: number): void;
    get recordCount(): number;
    dispose(): void;
    private ensureRecord;
    private loadFontJson;
    private loadFontJsonAsync;
    private loadTextureAsync;
}
