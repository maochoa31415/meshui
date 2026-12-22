import { DirtyFlag } from './constants'
import type { UpdatableNode } from './types'

export interface RequestUpdateParams {
  readonly node: UpdatableNode
  readonly flags: number
}

const MAX_AUTO_DELTA_SECONDS = 0.1

export class UpdateScheduler {
  private readonly components = new Set<UpdatableNode>()
  private readonly componentsById = new Map<number, UpdatableNode>()
  private readonly pendingFlags = new Map<number, number>()
  private readonly activeTransitions = new Set<UpdatableNode>()
  private readonly visualNodesBuffer: UpdatableNode[] = []
  private readonly dirtyRootsBuffer: UpdatableNode[] = []
  private lastTickMs: number | null = null

  register(node: UpdatableNode): void {
    this.components.add(node)
    this.componentsById.set(node.id, node)
  }

  unregister(node: UpdatableNode): void {
    this.components.delete(node)
    this.componentsById.delete(node.id)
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

    this.markSubtreeDirty(node, flags)
  }

  update(deltaSeconds?: number): void {
    this.stepActiveTransitions(deltaSeconds)

    if (this.pendingFlags.size === 0) {
      return
    }

    let combinedFlags: number = DirtyFlag.None

    for (const flags of this.pendingFlags.values()) {
      combinedFlags |= flags
    }

    if ((combinedFlags & (DirtyFlag.Parse | DirtyFlag.Layout)) === 0) {
      this.runVisualFastPath()

      return
    }

    const roots = this.collectDirtyRoots()
    const hasParse = (combinedFlags & DirtyFlag.Parse) !== 0
    const hasLayout = (combinedFlags & DirtyFlag.Layout) !== 0

    if (hasParse) {
      for (let i = 0; i < roots.length; i++) {
        this.traverseParsing(roots[i])
      }
    }

    if (hasLayout) {
      for (let i = 0; i < roots.length; i++) {
        this.traverseMeasure(roots[i])
      }
    }

    for (let i = 0; i < roots.length; i++) {
      this.traverseUpdates(roots[i])
    }

    roots.length = 0
  }

  get registeredCount(): number {
    return this.components.size
  }

  private markSubtreeDirty(node: UpdatableNode, flags: number): void {
    if (!this.componentsById.has(node.id)) {
      return
    }

    const existing = this.pendingFlags.get(node.id) ?? DirtyFlag.None

    this.pendingFlags.set(node.id, existing | flags)

    for (let i = 0; i < node.childrenUIs.length; i++) {
      this.markSubtreeDirty(node.childrenUIs[i], flags)
    }
  }

  private runVisualFastPath(): void {
    const nodes = this.visualNodesBuffer

    nodes.length = 0

    for (const nodeId of this.pendingFlags.keys()) {
      const node = this.componentsById.get(nodeId)

      if (node) {
        nodes.push(node)
      }
    }

    this.pendingFlags.clear()

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]

      node.updateInner()
      node.onAfterUpdate()
    }

    nodes.length = 0
  }

  private collectDirtyRoots(): UpdatableNode[] {
    const roots = this.dirtyRootsBuffer

    roots.length = 0

    for (const nodeId of this.pendingFlags.keys()) {
      const node = this.componentsById.get(nodeId)

      if (!node) {
        this.pendingFlags.delete(nodeId)
        continue
      }

      let ancestor = node.parentUI
      let hasDirtyAncestor = false

      while (ancestor) {
        if (this.pendingFlags.has(ancestor.id)) {
          hasDirtyAncestor = true
          break
        }

        ancestor = ancestor.parentUI
      }

      if (!hasDirtyAncestor) {
        roots.push(node)
      }
    }

    return roots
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

    for (let i = 0; i < node.childrenUIs.length; i++) {
      this.traverseParsing(node.childrenUIs[i])
    }
  }

  private traverseMeasure(node: UpdatableNode): void {
    for (let i = 0; i < node.childrenUIs.length; i++) {
      this.traverseMeasure(node.childrenUIs[i])
    }

    const flags = this.pendingFlags.get(node.id) ?? DirtyFlag.None

    if ((flags & DirtyFlag.Layout) !== 0) {
      node.measureLayout?.()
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

    for (let i = 0; i < node.childrenUIs.length; i++) {
      this.traverseUpdates(node.childrenUIs[i])
    }

    if (flags !== DirtyFlag.None) {
      node.onAfterUpdate()
    }
  }
}
