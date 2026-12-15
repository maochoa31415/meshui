import { FileLoader, LinearFilter, Texture, TextureLoader } from 'three'
import type {
  Disposable,
  FontAsset,
  FontCharMetrics,
  FontJson,
  FontSubscriber,
} from './types'

export interface FontRecord {
  readonly component: FontSubscriber
  jsonKey?: string
  textureKey?: string
  asset?: FontAsset
}

export interface AddFontParams {
  readonly name: string
  readonly json: FontJson
  readonly texture?: Texture
}

export interface LoadFontParams {
  readonly name?: string
  readonly jsonUrl: string
  readonly textureUrl?: string
}

export interface FontFileLoaderLike {
  load(
    url: string,
    onLoad?: (data: string | ArrayBuffer) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void,
  ): void
}

export interface FontTextureLoaderLike {
  load(
    url: string,
    onLoad?: (texture: Texture) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void,
  ): Texture | void
}

export interface FontRegistryOptions {
  readonly fileLoader?: FontFileLoaderLike
  readonly textureLoader?: FontTextureLoaderLike
}

export function createFontAsset(params: AddFontParams): FontAsset {
  const { name, json, texture } = params
  const charsByChar = new Map<string, FontCharMetrics>()

  for (const charEntry of json.chars) {
    charsByChar.set(charEntry.char, charEntry)
  }

  const kernings = new Map<string, number>()

  if (json.kernings) {
    for (const entry of json.kernings) {
      if (entry.amount === 0) {
        continue
      }

      const pair = String.fromCharCode(entry.first, entry.second)

      kernings.set(pair, entry.amount)
    }
  }

  return {
    name,
    json,
    charsByChar,
    kernings,
    texture,
  }
}

function configureFontTexture(texture: Texture): Texture {
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter

  return texture
}

export class FontRegistry implements Disposable {
  private readonly fileLoader: FontFileLoaderLike
  private readonly textureLoader: FontTextureLoaderLike
  private readonly fonts = new Map<string, FontAsset>()
  private readonly textures = new Map<string, Texture>()
  private readonly requestedFonts = new Set<string>()
  private readonly requestedTextures = new Set<string>()
  private readonly pendingFontLoads = new Map<string, Promise<FontAsset>>()
  private readonly pendingTextureLoads = new Map<string, Promise<Texture>>()
  private readonly records = new Map<number, FontRecord>()

  constructor(options: FontRegistryOptions = {}) {
    this.fileLoader = options.fileLoader ?? new FileLoader()
    this.textureLoader = options.textureLoader ?? new TextureLoader()
  }

  addFont(params: AddFontParams): FontAsset {
    const { name, json, texture } = params
    const configuredTexture = texture
      ? configureFontTexture(texture)
      : undefined
    const asset = createFontAsset({
      name,
      json,
      texture: configuredTexture,
    })

    this.requestedFonts.add(name)
    this.fonts.set(name, asset)

    if (configuredTexture) {
      this.requestedTextures.add(name)
      this.textures.set(name, configuredTexture)
    }

    return asset
  }

  async loadFont(params: LoadFontParams): Promise<FontAsset> {
    const { name, jsonUrl, textureUrl } = params
    const fontPromise = this.loadFontJsonAsync(jsonUrl)
    const texturePromise = textureUrl
      ? this.loadTextureAsync(textureUrl)
      : Promise.resolve(undefined)
    const [baseAsset, loadedTexture] = await Promise.all([
      fontPromise,
      texturePromise,
    ])
    const resolvedName = name ?? jsonUrl
    const asset: FontAsset =
      loadedTexture || resolvedName !== baseAsset.name
        ? {
          ...baseAsset,
          name: resolvedName,
          texture: loadedTexture ?? baseAsset.texture,
        }
        : baseAsset

    this.fonts.set(jsonUrl, asset)
    this.requestedFonts.add(jsonUrl)
    this.fonts.set(resolvedName, asset)
    this.requestedFonts.add(resolvedName)

    if (loadedTexture) {
      this.textures.set(resolvedName, loadedTexture)
      this.requestedTextures.add(resolvedName)
    }

    return asset
  }

  hasFont(name: string): boolean {
    return this.fonts.has(name)
  }

  getFont(name: string): FontAsset | undefined {
    return this.fonts.get(name)
  }

  setFontFamily(
    subscriber: FontSubscriber,
    fontFamily: string | FontJson | FontAsset,
  ): void {
    if (typeof fontFamily === 'string') {
      this.loadFontJson(subscriber, fontFamily)

      return
    }

    const asset = 'charsByChar' in fontFamily
      ? fontFamily
      : createFontAsset({ name: 'inline', json: fontFamily })
    const record = this.ensureRecord(subscriber)

    record.asset = asset
    subscriber.onFontFamilyLoaded(asset)
  }

  setFontTexture(
    subscriber: FontSubscriber,
    textureOrUrl: string | Texture,
  ): void {
    if (typeof textureOrUrl !== 'string') {
      const configured = configureFontTexture(textureOrUrl)

      this.ensureRecord(subscriber)
      subscriber.onFontTextureLoaded(configured)

      return
    }

    const url = textureOrUrl
    const record = this.ensureRecord(subscriber)

    record.textureKey = url

    const existingTexture = this.textures.get(url)

    if (existingTexture) {
      subscriber.onFontTextureLoaded(existingTexture)

      return
    }

    void this.loadTextureAsync(url).catch(() => {})
  }

  getFontOf(subscriber: FontSubscriber): FontRecord | undefined {
    const direct = this.records.get(subscriber.id)

    if (direct) {
      return direct
    }

    if (subscriber.parentUI) {
      return this.getFontOf(subscriber.parentUI)
    }

    return undefined
  }

  unregister(componentId: number): void {
    this.records.delete(componentId)
  }

  get recordCount(): number {
    return this.records.size
  }

  dispose(): void {
    const disposed = new Set<Texture>()

    for (const texture of this.textures.values()) {
      if (!disposed.has(texture)) {
        disposed.add(texture)
        texture.dispose()
      }
    }

    this.fonts.clear()
    this.textures.clear()
    this.requestedFonts.clear()
    this.requestedTextures.clear()
    this.pendingFontLoads.clear()
    this.pendingTextureLoads.clear()
    this.records.clear()
  }

  private ensureRecord(subscriber: FontSubscriber): FontRecord {
    const existing = this.records.get(subscriber.id)

    if (existing) {
      return existing
    }

    const created: FontRecord = { component: subscriber }

    this.records.set(subscriber.id, created)

    return created
  }

  private loadFontJson(subscriber: FontSubscriber, url: string): void {
    const record = this.ensureRecord(subscriber)

    record.jsonKey = url

    const existing = this.fonts.get(url)

    if (existing) {
      record.asset = existing
      subscriber.onFontFamilyLoaded(existing)

      return
    }

    void this.loadFontJsonAsync(url).catch(() => {})
  }

  private loadFontJsonAsync(url: string): Promise<FontAsset> {
    const cached = this.fonts.get(url)

    if (cached) {
      return Promise.resolve(cached)
    }

    const pending = this.pendingFontLoads.get(url)

    if (pending) {
      return pending
    }

    this.requestedFonts.add(url)

    let settled = false

    const promise = new Promise<FontAsset>((resolve, reject) => {
      this.fileLoader.load(
        url,
        (response) => {
          settled = true

          try {
            const parsed = JSON.parse(String(response)) as FontJson
            const asset = createFontAsset({ name: url, json: parsed })

            this.fonts.set(url, asset)
            this.pendingFontLoads.delete(url)

            for (const record of this.records.values()) {
              if (record.jsonKey === url) {
                record.asset = asset
                record.component.onFontFamilyLoaded(asset)
              }
            }

            resolve(asset)
          } catch (error) {
            this.pendingFontLoads.delete(url)
            this.requestedFonts.delete(url)
            console.error(`Failed to parse font JSON from '${url}':`, error)
            reject(error)
          }
        },
        undefined,
        (error) => {
          settled = true
          this.pendingFontLoads.delete(url)
          this.requestedFonts.delete(url)
          console.error(`Failed to load font JSON from '${url}':`, error)
          reject(error)
        },
      )
    })

    if (!settled) {
      this.pendingFontLoads.set(url, promise)
    }

    return promise
  }

  private loadTextureAsync(url: string): Promise<Texture> {
    const cached = this.textures.get(url)

    if (cached) {
      return Promise.resolve(cached)
    }

    const pending = this.pendingTextureLoads.get(url)

    if (pending) {
      return pending
    }

    this.requestedTextures.add(url)

    let settled = false

    const promise = new Promise<Texture>((resolve, reject) => {
      this.textureLoader.load(
        url,
        (loadedTexture) => {
          settled = true

          const configured = configureFontTexture(loadedTexture)

          this.textures.set(url, configured)
          this.pendingTextureLoads.delete(url)

          for (const record of this.records.values()) {
            if (record.textureKey === url) {
              record.component.onFontTextureLoaded(configured)
            }
          }

          resolve(configured)
        },
        undefined,
        (error) => {
          settled = true
          this.pendingTextureLoads.delete(url)
          this.requestedTextures.delete(url)
          console.error(`Failed to load font texture from '${url}':`, error)
          reject(error)
        },
      )
    })

    if (!settled) {
      this.pendingTextureLoads.set(url, promise)
    }

    return promise
  }
}
