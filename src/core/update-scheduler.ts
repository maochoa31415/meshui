import { DirtyFlag } from './constants'
import type { UpdatableNode } from './types'

export interface RequestUpdateParams {
  readonly node: UpdatableNode
  readonly flags: number
}

const MAX_AUTO_DELTA_SECONDS = 0.1

export class UpdateScheduler {
  private readonly components = new Set<UpdatableNode>()
  private readonly pendingFlags = new Map<number, number>()
  private readonly activeTransitions = new Set<UpdatableNode>()
  private lastTickMs: number | null = null

  register(node: UpdatableNode): void {
    this.components.add(node)
  }

  unregister(node: UpdatableNode): void {
    this.components.delete(node)
    this.pendingFlags.delete(node.id)
    this.activeTransitions.delete(node)
  }

  registerActiveTransition(node: UpdatableNode): void {
    this.activeTransitions.add(node)
  }

  unregisterActiveTransition(node: UpdatableNode): void {
    this.activeTransitions.delete(node)
  }

  hasPendingFlag(nodeId: number, flag: number): boolean {
    const existing = this.pendingFlags.get(nodeId) ?? DirtyFlag.None

    return (existing & flag) !== 0
  }

  clearPendingFlags(nodeId: number, flags: number): void {
    const existing = this.pendingFlags.get(nodeId)

    if (existing === undefined) {
      return
    }

    const next = existing & ~flags

    if (next === DirtyFlag.None) {
      this.pendingFlags.delete(nodeId)
    } else {
      this.pendingFlags.set(nodeId, next)
    }
  }

  requestUpdate(params: RequestUpdateParams): void {
    const { node, flags } = params

    if (flags === DirtyFlag.None) {
      return
    }

    node.traverse((child) => {
      const candidate = child as Partial<UpdatableNode>

      if (!candidate.isUI || typeof candidate.id !== 'number') {
        return
      }

      const existing = this.pendingFlags.get(candidate.id) ?? DirtyFlag.None

      this.pendingFlags.set(candidate.id, existing | flags)
    })
  }

  update(deltaSeconds?: number): void {
    this.stepActiveTransitions(deltaSeconds)

    if (this.pendingFlags.size === 0) {
      return
    }

    const roots: UpdatableNode[] = []

    for (const component of this.components) {
      if (!component.parentUI) {
        roots.push(component)
      }
    }

    for (const root of roots) {
      this.traverseParsing(root)
    }

    for (const root of roots) {
      this.traverseUpdates(root)
    }
  }

  get registeredCount(): number {
    return this.components.size
  }

  private stepActiveTransitions(deltaSeconds?: number): void {
    if (this.activeTransitions.size === 0) {
      this.lastTickMs = null

      return
    }

    const dt = this.resolveDeltaSeconds(deltaSeconds)

    for (const node of this.activeTransitions) {
      const stillActive = node.stepTransitions?.(dt) ?? false

      if (!stillActive) {
        this.activeTransitions.delete(node)
      }
    }

    if (this.activeTransitions.size === 0) {
      this.lastTickMs = null
    }
  }

  private resolveDeltaSeconds(explicitDelta?: number): number {
    if (typeof explicitDelta === 'number') {
      return Math.max(0, explicitDelta)
    }

    const now =
      typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt =
      this.lastTickMs !== null
        ? Math.min((now - this.lastTickMs) / 1000, MAX_AUTO_DELTA_SECONDS)
        : 0

    this.lastTickMs = now

    return Math.max(0, dt)
  }

  private traverseParsing(node: UpdatableNode): void {
    const flags = this.pendingFlags.get(node.id) ?? DirtyFlag.None

    if ((flags & DirtyFlag.Parse) !== 0) {
      node.parseParams()
      this.pendingFlags.set(node.id, flags & ~DirtyFlag.Parse)
    }

    for (const child of node.childrenUIs) {
      this.traverseParsing(child)
    }
  }

  private traverseUpdates(node: UpdatableNode): void {
    const flags = this.pendingFlags.get(node.id) ?? DirtyFlag.None

    this.pendingFlags.delete(node.id)

    if ((flags & DirtyFlag.Layout) !== 0) {
      node.updateLayout()
    }

    if ((flags & DirtyFlag.Visual) !== 0) {
      node.updateInner()
    }

    for (const child of node.childrenUIs) {
      this.traverseUpdates(child)
    }

    if (flags !== DirtyFlag.None) {
      node.onAfterUpdate()
    }
  }
}
