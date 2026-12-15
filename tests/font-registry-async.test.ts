import { type FileLoader, LinearFilter, Texture } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { FontRegistry } from 'three-mesh-ui'
import robotoJson from '../examples/assets/Roboto-msdf.json'

const VALID_JSON_STR = JSON.stringify(robotoJson)

describe('FontRegistry async loadFont, deduplication, and error resilience', () => {
  it('loads JSON and texture concurrently, configures texture, and caches by name', async () => {
    const mockTexture = new Texture()
    const fileLoader = {
      load: vi.fn((_url, onLoad) => {
        onLoad?.(VALID_JSON_STR)
      }),
    }
    const textureLoader = {
      load: vi.fn((_url, onLoad) => {
        onLoad?.(mockTexture)

        return mockTexture
      }),
    }
    const registry = new FontRegistry({ fileLoader, textureLoader })
    const asset = await registry.loadFont({
      name: 'Roboto',
      jsonUrl: '/fonts/roboto.json',
      textureUrl: '/fonts/roboto.png',
    })

    expect(asset.name).toBe('Roboto')
    expect(asset.texture).toBe(mockTexture)
    expect(mockTexture.generateMipmaps).toBe(false)
    expect(mockTexture.minFilter).toBe(LinearFilter)
    expect(registry.hasFont('Roboto')).toBe(true)
    expect(registry.hasFont('/fonts/roboto.json')).toBe(true)
    expect(registry.getFont('Roboto')).toBe(asset)

    const disposeSpy = vi.spyOn(mockTexture, 'dispose')

    registry.dispose()
    expect(disposeSpy).toHaveBeenCalledTimes(1)
    expect(registry.hasFont('Roboto')).toBe(false)
    expect(registry.getFont('Roboto')).toBeUndefined()
  })

  it('deduplicates concurrent in-flight requests for the same URL', async () => {
    let resolveFile: ((data: string) => void) | null = null
    let resolveTex: ((tex: Texture) => void) | null = null
    const mockTexture = new Texture()
    const fileLoader = {
      load: vi.fn((_url, onLoad) => {
        resolveFile = onLoad ?? null
      }),
    }
    const textureLoader = {
      load: vi.fn((_url, onLoad) => {
        resolveTex = onLoad ?? null

        return mockTexture
      }),
    }
    const registry = new FontRegistry({ fileLoader, textureLoader })
    const p1 = registry.loadFont({
      name: 'SharedFont',
      jsonUrl: '/shared.json',
      textureUrl: '/shared.png',
    })
    const p2 = registry.loadFont({
      name: 'SharedFont',
      jsonUrl: '/shared.json',
      textureUrl: '/shared.png',
    })

    expect(fileLoader.load).toHaveBeenCalledTimes(1)
    expect(textureLoader.load).toHaveBeenCalledTimes(1)

    resolveFile!(VALID_JSON_STR)
    resolveTex!(mockTexture)

    const [a1, a2] = await Promise.all([p1, p2])

    expect(a1.charsByChar.size).toBeGreaterThan(0)
    expect(a2.texture).toBe(mockTexture)
  })

  it('evicts failed network requests and allows retrying successfully', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let attempt = 0
    const fileLoader = {
      load: vi.fn((...args: Parameters<typeof FileLoader.prototype.load>) => {
        const [, onLoad, , onError] = args

        attempt += 1

        if (attempt === 1) {
          onError?.(new Error('404 Not Found'))
        } else {
          onLoad?.(VALID_JSON_STR)
        }
      }),
    }
    const registry = new FontRegistry({ fileLoader })

    await expect(
      registry.loadFont({ jsonUrl: '/flaky.json' }),
    ).rejects.toThrow('404 Not Found')
    expect(registry.hasFont('/flaky.json')).toBe(false)

    const asset = await registry.loadFont({ jsonUrl: '/flaky.json' })

    expect(asset.charsByChar.size).toBeGreaterThan(0)
    expect(fileLoader.load).toHaveBeenCalledTimes(2)
    expect(registry.hasFont('/flaky.json')).toBe(true)

    errorSpy.mockRestore()
  })

  it('rejects malformed JSON cleanly and allows subsequent retry', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let attempt = 0
    const fileLoader = {
      load: vi.fn((_url, onLoad) => {
        attempt += 1
        onLoad?.(attempt === 1 ? '{ invalid json' : VALID_JSON_STR)
      }),
    }
    const registry = new FontRegistry({ fileLoader })

    await expect(
      registry.loadFont({ jsonUrl: '/bad.json' }),
    ).rejects.toThrow()
    expect(registry.hasFont('/bad.json')).toBe(false)

    const asset = await registry.loadFont({ jsonUrl: '/bad.json' })

    expect(asset.charsByChar.size).toBeGreaterThan(0)
    expect(fileLoader.load).toHaveBeenCalledTimes(2)

    errorSpy.mockRestore()
  })
})
