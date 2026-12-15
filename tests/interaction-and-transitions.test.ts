import {
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Ray,
  Vector3,
} from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  Block,
  createUIContext,
  Easings,
  InteractionManager,
} from 'three-mesh-ui'

describe('State transitions and InteractionManager', () => {
  it('interpolates offset, opacity, and color smoothly and handles interruptions', () => {
    const context = createUIContext()
    const parent = new Block({ context, width: 2, height: 1 })
    const button = new Block({
      context,
      width: 0.4,
      height: 0.2,
      offset: 0,
      backgroundOpacity: 0.2,
      backgroundColor: new Color(0x000000),
    })

    parent.add(button)
    button.setupState({
      state: 'hovered',
      attributes: {
        offset: 0.1,
        backgroundOpacity: 1,
        backgroundColor: new Color(0xffffff),
      },
      transition: { duration: 0.2, easing: Easings.linear },
    })
    button.setupState({
      state: 'idle',
      attributes: {
        offset: 0,
        backgroundOpacity: 0.2,
      },
      transition: { duration: 0.2, easing: Easings.linear },
    })

    context.update(0)
    expect(button.position.z).toBeCloseTo(0)

    button.setState('hovered')
    context.update(0.1)

    // Halfway through linear 0.2s transition
    expect(button.position.z).toBeCloseTo(0.05)
    expect(button.styles.get('backgroundOpacity')).toBeCloseTo(0.6)
    expect(button.styles.get('backgroundColor').r).toBeCloseTo(0.5)

    // Interrupt mid-transition back to idle: starts smoothly from 0.05
    button.setState('idle')
    context.update(0.1)

    expect(button.position.z).toBeCloseTo(0.025)
    expect(button.styles.get('backgroundOpacity')).toBeCloseTo(0.4)

    // Complete transition
    context.update(0.1)
    expect(button.position.z).toBeCloseTo(0)
    expect(button.styles.get('backgroundOpacity')).toBeCloseTo(0.2)
    expect(button.transitions.hasActive).toBe(false)

    parent.dispose()
  })

  it('drives hover, select, click, leave, occluders, and visibility via InteractionManager', () => {
    const context = createUIContext()
    const root = new Group()
    const button = new Block({
      context,
      width: 1,
      height: 1,
    })

    button.position.set(0, 0, -2)
    button.setupState({ state: 'idle' })
    button.setupState({ state: 'hovered' })
    button.setupState({ state: 'selected' })
    root.add(button)
    context.update(0)
    root.updateMatrixWorld(true)

    const onHover = vi.fn()
    const onLeave = vi.fn()
    const onSelectStart = vi.fn()
    const onSelectEnd = vi.fn()
    const onClick = vi.fn()
    const manager = new InteractionManager()

    manager.add(button, {
      onHover,
      onLeave,
      onSelectStart,
      onSelectEnd,
      onClick,
    })

    const hitRay = new Ray(new Vector3(0, 0, 0), new Vector3(0, 0, -1))
    const missRay = new Ray(new Vector3(5, 5, 0), new Vector3(0, 0, -1))

    // Hover
    const hoverHit = manager.updateFromRay(hitRay, false)

    expect(hoverHit?.node).toBe(button)
    expect(button.currentState).toBe('hovered')
    expect(onHover).toHaveBeenCalledTimes(1)

    // Select start
    manager.updateFromRay(hitRay, true)
    expect(button.currentState).toBe('selected')
    expect(onSelectStart).toHaveBeenCalledTimes(1)

    // Select end on same button => click
    manager.updateFromRay(hitRay, false)
    expect(button.currentState).toBe('hovered')
    expect(onSelectEnd).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)

    // Move ray away => leave & idle
    manager.updateFromRay(missRay, false)
    expect(button.currentState).toBe('idle')
    expect(onLeave).toHaveBeenCalledTimes(1)

    // Occluder in front blocks hit
    const wall = new Mesh(
      new BoxGeometry(2, 2, 0.2),
      new MeshBasicMaterial(),
    )

    wall.position.set(0, 0, -1)
    wall.updateMatrixWorld(true)
    manager.addOccluder(wall)

    expect(manager.updateFromRay(hitRay, false)).toBeNull()
    expect(button.currentState).toBe('idle')

    // Remove occluder, hide ancestor => ignored
    manager.removeOccluder(wall)
    root.visible = false
    expect(manager.updateFromRay(hitRay, false)).toBeNull()

    manager.dispose()
    wall.geometry.dispose()
    wall.material.dispose()
    button.dispose()
  })

  it('attaches and cleans up DOM pointer listeners on dispose()', () => {
    const domElement = document.createElement('div')
    const addSpy = vi.spyOn(domElement, 'addEventListener')
    const removeSpy = vi.spyOn(domElement, 'removeEventListener')
    const manager = new InteractionManager({ domElement })

    expect(addSpy).toHaveBeenCalledTimes(4)

    manager.dispose()
    expect(removeSpy).toHaveBeenCalledTimes(4)
  })
})
