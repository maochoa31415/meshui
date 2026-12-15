import {
  type Camera,
  type Object3D,
  type Ray,
  Raycaster,
  Vector2,
} from 'three'
import type { UINode } from '../components/ui-node'
import type { Disposable } from '../core/types'
import type {
  InteractionHit,
  InteractionManagerOptions,
  InteractiveTargetCallbacks,
} from './types'

interface ResolvedStateNames {
  readonly idle: string
  readonly hovered: string
  readonly selected: string
}

function isVisibleInHierarchy(node: Object3D): boolean {
  let current: Object3D | null = node

  while (current) {
    if (!current.visible) {
      return false
    }

    current = current.parent
  }

  return true
}

function applyStateIfPresent(node: UINode, stateName: string): void {
  if (node.hasState(stateName)) {
    node.setState(stateName)
  }
}

export class InteractionManager implements Disposable {
  private readonly raycaster = new Raycaster()
  private readonly pointer = new Vector2()
  private readonly targets = new Map<UINode, InteractiveTargetCallbacks>()
  private readonly occluders = new Set<Object3D>()
  private readonly stateNames: ResolvedStateNames

  private camera: Camera | null
  private domElement: HTMLElement | null
  private pointerActive = false
  private pointerSelecting = false
  private listenersAttached = false
  private hoveredNode: UINode | null = null
  private selectedNode: UINode | null = null
  private wasSelecting = false

  private readonly onPointerMove = (event: PointerEvent): void => {
    this.updatePointerFromEvent(event)
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.updatePointerFromEvent(event)
    this.pointerSelecting = true
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.updatePointerFromEvent(event)
    this.pointerSelecting = false
  }

  private readonly onPointerLeave = (): void => {
    this.pointerActive = false
    this.pointerSelecting = false
  }

  constructor(options: InteractionManagerOptions = {}) {
    this.camera = options.camera ?? null
    this.domElement = options.domElement ?? null
    this.stateNames = {
      idle: options.stateNames?.idle ?? 'idle',
      hovered: options.stateNames?.hovered ?? 'hovered',
      selected: options.stateNames?.selected ?? 'selected',
    }

    if (options.occluders) {
      for (const occluder of options.occluders) {
        this.occluders.add(occluder)
      }
    }

    if (this.domElement) {
      this.attachDomListeners()
    }
  }

  setCamera(camera: Camera | null): this {
    this.camera = camera

    return this
  }

  add(node: UINode, callbacks: InteractiveTargetCallbacks = {}): this {
    this.targets.set(node, callbacks)

    return this
  }

  remove(node: UINode): this {
    if (this.hoveredNode === node) {
      this.hoveredNode = null
    }

    if (this.selectedNode === node) {
      this.selectedNode = null
    }

    this.targets.delete(node)

    return this
  }

  clear(): void {
    this.targets.clear()
    this.hoveredNode = null
    this.selectedNode = null
  }

  addOccluder(object: Object3D): this {
    this.occluders.add(object)

    return this
  }

  removeOccluder(object: Object3D): this {
    this.occluders.delete(object)

    return this
  }

  attachDomListeners(): void {
    if (!this.domElement || this.listenersAttached) {
      return
    }

    this.domElement.addEventListener('pointermove', this.onPointerMove)
    this.domElement.addEventListener('pointerdown', this.onPointerDown)
    this.domElement.addEventListener('pointerup', this.onPointerUp)
    this.domElement.addEventListener('pointerleave', this.onPointerLeave)
    this.listenersAttached = true
  }

  detachDomListeners(): void {
    if (!this.domElement || !this.listenersAttached) {
      return
    }

    this.domElement.removeEventListener('pointermove', this.onPointerMove)
    this.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.domElement.removeEventListener('pointerup', this.onPointerUp)
    this.domElement.removeEventListener('pointerleave', this.onPointerLeave)
    this.listenersAttached = false
  }

  update(): InteractionHit | null {
    if (!this.camera || !this.pointerActive) {
      this.processHit(null, this.pointerSelecting)

      return null
    }

    this.raycaster.setFromCamera(this.pointer, this.camera)

    return this.evaluateCurrentRay(this.pointerSelecting)
  }

  updateFromRay(ray: Ray, isSelecting: boolean): InteractionHit | null {
    this.raycaster.ray.copy(ray)

    return this.evaluateCurrentRay(isSelecting)
  }

  dispose(): void {
    this.detachDomListeners()
    this.clear()
    this.occluders.clear()
    this.camera = null
    this.domElement = null
  }

  private updatePointerFromEvent(event: PointerEvent): void {
    if (!this.domElement) {
      return
    }

    const rect = this.domElement.getBoundingClientRect()

    if (rect.width <= 0 || rect.height <= 0) {
      return
    }

    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.pointerActive = true
  }

  private evaluateCurrentRay(isSelecting: boolean): InteractionHit | null {
    const closestHit = this.findClosestHit()

    this.processHit(closestHit, isSelecting)

    return closestHit
  }

  private findClosestHit(): InteractionHit | null {
    let closestDistance = Infinity
    let closestHit: InteractionHit | null = null

    for (const occluder of this.occluders) {
      if (!isVisibleInHierarchy(occluder)) {
        continue
      }

      const hits = this.raycaster.intersectObject(occluder, true)

      if (hits.length > 0 && hits[0].distance < closestDistance) {
        closestDistance = hits[0].distance
      }
    }

    for (const node of this.targets.keys()) {
      if (!isVisibleInHierarchy(node)) {
        continue
      }

      const hits = this.raycaster.intersectObject(node, true)

      if (hits.length > 0 && hits[0].distance < closestDistance) {
        closestDistance = hits[0].distance
        closestHit = {
          node,
          point: hits[0].point,
          distance: hits[0].distance,
        }
      }
    }

    return closestHit
  }

  private processHit(
    hit: InteractionHit | null,
    isSelecting: boolean,
  ): void {
    const nextHovered = hit ? hit.node : null
    const prevHovered = this.hoveredNode

    if (prevHovered !== nextHovered) {
      if (prevHovered) {
        this.targets.get(prevHovered)?.onLeave?.({
          node: prevHovered,
          hit: null,
        })
      }

      this.hoveredNode = nextHovered

      if (nextHovered) {
        this.targets.get(nextHovered)?.onHover?.({
          node: nextHovered,
          hit,
        })
      }
    }

    const selectStarted = isSelecting && !this.wasSelecting
    const selectEnded = !isSelecting && this.wasSelecting

    this.wasSelecting = isSelecting

    if (selectStarted && nextHovered) {
      this.selectedNode = nextHovered
      this.targets.get(nextHovered)?.onSelectStart?.({
        node: nextHovered,
        hit,
      })
    }

    if (selectEnded && this.selectedNode) {
      const releasedNode = this.selectedNode

      this.selectedNode = null
      this.targets.get(releasedNode)?.onSelectEnd?.({
        node: releasedNode,
        hit,
      })

      if (releasedNode === nextHovered) {
        this.targets.get(releasedNode)?.onClick?.({
          node: releasedNode,
          hit,
        })
      }
    }

    for (const node of this.targets.keys()) {
      if (node === nextHovered) {
        const targetState = isSelecting
          ? this.stateNames.selected
          : this.stateNames.hovered

        applyStateIfPresent(node, targetState)
      } else {
        applyStateIfPresent(node, this.stateNames.idle)
      }
    }
  }
}
