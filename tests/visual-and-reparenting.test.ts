import { Color, DoubleSide, FrontSide, Texture } from 'three'
import { describe, expect, it } from 'vitest'
import { Block, createUIContext, Text, type FontJson } from 'three-mesh-ui'
import robotoJson from '../examples/assets/Roboto-msdf.json'

describe('Visual properties (side, backgroundGradient) and reparenting', () => {
  it('inherits side across Block and Text and updates materials dynamically', () => {
    const context = createUIContext()
    const texture = new Texture()

    context.fonts.addFont({
      name: 'VisualTestFont',
      json: robotoJson as unknown as FontJson,
      texture,
    })

    const root = new Block({
      context,
      width: 1,
      height: 0.5,
      side: DoubleSide,
      fontFamily: 'VisualTestFont',
      fontTexture: texture,
    })
    const child = new Block({ context, width: 0.4, height: 0.2 })
    const label = new Text({ context, content: 'Both sides' })

    child.add(label)
    root.add(child)
    context.update()

    expect(root.materials.getBackgroundMaterial().side).toBe(DoubleSide)
    expect(child.materials.getBackgroundMaterial().side).toBe(DoubleSide)
    expect(label.materials.getTextMaterial().side).toBe(DoubleSide)

    root.set({ side: FrontSide })
    context.update()

    expect(root.materials.getBackgroundMaterial().side).toBe(FrontSide)
    expect(child.materials.getBackgroundMaterial().side).toBe(FrontSide)
    expect(label.materials.getTextMaterial().side).toBe(FrontSide)

    root.dispose()
  })

  it('configures backgroundGradient uniforms and clears cleanly to null', () => {
    const context = createUIContext()
    const colorA = new Color(0x112233)
    const colorB = new Color(0xaabbcc)
    const panel = new Block({
      context,
      width: 1,
      height: 0.5,
      backgroundGradient: {
        colors: [colorA, colorB],
        angle: 90,
      },
    })

    context.update()

    const uniforms = panel.materials.getBackgroundMaterial().uniforms

    expect(uniforms.u_useGradient.value).toBe(true)
    expect((uniforms.u_gradientColorA.value as Color).equals(colorA)).toBe(true)
    expect((uniforms.u_gradientColorB.value as Color).equals(colorB)).toBe(true)
    expect(uniforms.u_gradientAngle.value).toBeCloseTo(Math.PI / 2)

    panel.set({ backgroundGradient: null })
    context.update()

    expect(uniforms.u_useGradient.value).toBe(false)

    panel.dispose()
  })

  it('updates inherited styles, renderOrder, and polygonOffset on reparenting', () => {
    const context = createUIContext()
    const texture = new Texture()

    context.fonts.addFont({
      name: 'ReparentFont',
      json: robotoJson as unknown as FontJson,
      texture,
    })

    const panelA = new Block({
      context,
      width: 2,
      height: 1,
      fontSize: 0.05,
      side: FrontSide,
      fontFamily: 'ReparentFont',
      fontTexture: texture,
    })
    const panelBRoot = new Block({
      context,
      width: 2,
      height: 1,
      fontSize: 0.12,
      side: DoubleSide,
      fontFamily: 'ReparentFont',
      fontTexture: texture,
    })
    const panelBInner = new Block({
      context,
      width: 1.5,
      height: 0.8,
    })
    const movable = new Block({ context, width: 0.5, height: 0.3 })
    const label = new Text({ context, content: 'Move me' })

    movable.add(label)
    panelA.add(movable)
    panelBRoot.add(panelBInner)
    context.update()

    expect(movable.parentUI).toBe(panelA)
    expect(movable.getFontSize()).toBeCloseTo(0.05)
    expect(label.inlines?.[0]?.fontSize).toBeCloseTo(0.05)
    expect(movable.frame.renderOrder).toBe(2)
    expect(label.textContent?.renderOrder).toBe(5)

    // Reparent movable from panelA (depth 0) into panelBInner (depth 1)
    panelBInner.add(movable)
    context.update()

    expect(movable.parentUI).toBe(panelBInner)
    expect(movable.getFontSize()).toBeCloseTo(0.12)
    expect(label.inlines?.[0]?.fontSize).toBeCloseTo(0.12)
    expect(movable.getSide()).toBe(DoubleSide)
    expect(movable.frame.renderOrder).toBe(4)
    expect(movable.materials.getBackgroundMaterial().polygonOffsetFactor).toBe(
      -8,
    )
    expect(label.textContent?.renderOrder).toBe(7)
    expect(label.materials.getTextMaterial().side).toBe(DoubleSide)

    panelA.dispose()
    panelBRoot.dispose()
  })
})
