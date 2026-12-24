import { Color, Texture } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  Block,
  createUIContext,
  DirtyFlag,
  StateController,
  StyleStore,
  type FontJson,
} from 'three-mesh-ui'
import robotoJson from '../examples/assets/Roboto-msdf.json'

describe('Core StyleStore, StateController and isolated UIContext', () => {
  it('resolves inherited properties through parent StyleStore and defaults', () => {
    const parentStore = new StyleStore()
    const childStore = new StyleStore()

    childStore.setParent(parentStore)
    parentStore.apply({
      input: { fontSize: 0.12, padding: 0.08 },
      nodeKind: { isBlock: true, isInlineBlock: false, isText: false },
    })

    expect(childStore.get('fontSize')).toBeCloseTo(0.12)
    expect(childStore.get('padding')).toBe(0)
  })

  it('computes precise DirtyFlag bitmasks without JSON.stringify', () => {
    const store = new StyleStore()
    const visualOnly = store.apply({
      input: {
        backgroundColor: new Color(0x123456),
        backgroundOpacity: 0.5,
      },
      nodeKind: { isBlock: true, isInlineBlock: false, isText: false },
    })

    expect(visualOnly.dirtyFlags).toBe(DirtyFlag.Visual)
    expect(visualOnly.propagateLayoutToRoot).toBe(false)

    const textParse = store.apply({
      input: { content: 'Updated' },
      nodeKind: { isBlock: false, isInlineBlock: false, isText: true },
    })

    expect(textParse.dirtyFlags & DirtyFlag.Parse).toBe(DirtyFlag.Parse)
    expect(textParse.dirtyFlags & DirtyFlag.Layout).toBe(DirtyFlag.Layout)
    expect(textParse.propagateLayoutToRoot).toBe(true)
  })

  it('manages state transitions and avoids redundant callbacks', () => {
    const controller = new StateController()
    const onEnter = vi.fn()

    controller.setupState({
      state: 'active',
      attributes: { backgroundOpacity: 1 },
      onSet: onEnter,
    })

    const first = controller.transitionTo('active')
    const second = controller.transitionTo('active')

    expect(first.changed).toBe(true)
    expect(first.attributes?.backgroundOpacity).toBe(1)
    expect(second.changed).toBe(false)
    expect(controller.currentState).toBe('active')
    expect(controller.states.active?.state).toBe('active')
    expect(controller.hasState('active')).toBe(true)
    expect(controller.hasState('idle')).toBe(false)
  })

  it('isolates contexts and cleans scheduler and font records on dispose()', () => {
    const ctxA = createUIContext()
    const ctxB = createUIContext()
    const texture = new Texture()

    ctxA.fonts.addFont({
      name: 'CtxAFont',
      json: robotoJson as unknown as FontJson,
      texture,
    })

    const blockA = new Block({
      context: ctxA,
      width: 1,
      height: 0.5,
      fontFamily: 'CtxAFont',
      fontTexture: texture,
    })

    expect(ctxA.scheduler.registeredCount).toBe(1)
    expect(ctxB.scheduler.registeredCount).toBe(0)
    expect(ctxA.fonts.recordCount).toBe(1)

    blockA.dispose()

    expect(ctxA.scheduler.registeredCount).toBe(0)
    expect(ctxA.fonts.recordCount).toBe(0)
  })

  it('skips updates when equal numeric tuples are re-applied', () => {
    const store = new StyleStore()
    const blockKind = { isBlock: true, isInlineBlock: false, isText: false }
    const firstPad = store.apply({
      input: { padding: [0.05, 0.1], borderRadius: [0.01, 0.02, 0.03, 0.04] },
      nodeKind: blockKind,
    })
    const secondPad = store.apply({
      input: { padding: [0.05, 0.1], borderRadius: [0.01, 0.02, 0.03, 0.04] },
      nodeKind: blockKind,
    })

    expect(firstPad.hasChanges).toBe(true)
    expect(secondPad.hasChanges).toBe(false)
    expect(secondPad.dirtyFlags).toBe(DirtyFlag.None)
  })

  it('sets DirtyFlag.Parse on containers only for inheritable text-parse styles', () => {
    const store = new StyleStore()
    const blockKind = { isBlock: true, isInlineBlock: false, isText: false }
    const inheritedFontOnBlock = store.apply({
      input: { fontSize: 0.09 },
      nodeKind: blockKind,
    })
    const inheritedWhitespaceOnBlock = store.apply({
      input: { whiteSpace: 'nowrap' },
      nodeKind: blockKind,
    })
    const inheritedKerningOnBlock = store.apply({
      input: { fontKerning: 'none' },
      nodeKind: blockKind,
    })
    const inheritedBreakOnBlock = store.apply({
      input: { breakOn: '- ' },
      nodeKind: blockKind,
    })
    const nonInheritedContentOnBlock = store.apply({
      input: { content: 'ignored-parse-on-block' },
      nodeKind: blockKind,
    })

    expect(inheritedFontOnBlock.dirtyFlags & DirtyFlag.Parse).toBe(
      DirtyFlag.Parse,
    )
    expect(inheritedWhitespaceOnBlock.dirtyFlags & DirtyFlag.Parse).toBe(
      DirtyFlag.Parse,
    )
    expect(inheritedKerningOnBlock.dirtyFlags & DirtyFlag.Parse).toBe(
      DirtyFlag.Parse,
    )
    expect(inheritedBreakOnBlock.dirtyFlags & DirtyFlag.Parse).toBe(
      DirtyFlag.Parse,
    )
    expect(nonInheritedContentOnBlock.dirtyFlags & DirtyFlag.Parse).toBe(0)
  })

  it('checks and clears specific pending flags on UpdateScheduler', () => {
    const ctx = createUIContext()
    const block = new Block({ context: ctx, width: 1, height: 1 })

    block.requestUpdate(DirtyFlag.Parse | DirtyFlag.Layout)
    expect(ctx.scheduler.hasPendingFlag(block.id, DirtyFlag.Parse)).toBe(true)

    ctx.scheduler.clearPendingFlags(block.id, DirtyFlag.Parse)
    expect(ctx.scheduler.hasPendingFlag(block.id, DirtyFlag.Parse)).toBe(false)
    expect(ctx.scheduler.hasPendingFlag(block.id, DirtyFlag.Layout)).toBe(true)

    block.dispose()
  })

  it('distinguishes outer-box style changes from inner-layout style changes', () => {
    const store = new StyleStore()
    const blockKind = { isBlock: true, isInlineBlock: false, isText: false }
    const innerChange = store.apply({
      input: { padding: 0.05, gap: 0.02, justifyContent: 'center' },
      nodeKind: blockKind,
    })
    const widthChange = store.apply({
      input: { width: 1.2 },
      nodeKind: blockKind,
    })
    const marginChange = store.apply({
      input: { margin: [0.02, 0.04] },
      nodeKind: blockKind,
    })

    expect(innerChange.affectsOuterBox).toBe(false)
    expect(widthChange.affectsOuterBox).toBe(true)
    expect(marginChange.affectsOuterBox).toBe(true)
  })

  it('runs DirtyFlag.Visual updates directly without traversing ancestor roots', () => {
    const ctx = createUIContext()
    const root = new Block({ context: ctx, width: 2, height: 1 })
    const mid = new Block({ context: ctx, width: 1, height: 0.6 })
    const leaf = new Block({ context: ctx, width: 0.4, height: 0.2 })

    mid.add(leaf)
    root.add(mid)
    ctx.update()

    const rootLayoutSpy = vi.spyOn(root, 'updateLayout')
    const midLayoutSpy = vi.spyOn(mid, 'updateLayout')
    const leafInnerSpy = vi.spyOn(leaf, 'updateInner')
    const leafAfterSpy = vi.fn()
    const rootAfterSpy = vi.fn()

    leaf.onAfterUpdate = leafAfterSpy
    root.onAfterUpdate = rootAfterSpy

    const rootChildren = root.childrenUIs
    const childrenGetterSpy = vi.fn(() => rootChildren)

    Object.defineProperty(root, 'childrenUIs', {
      configurable: true,
      get: childrenGetterSpy,
    })

    leaf.set({ backgroundOpacity: 0.35 })
    ctx.update()

    expect(leafInnerSpy).toHaveBeenCalledTimes(1)
    expect(leafAfterSpy).toHaveBeenCalledTimes(1)
    expect(rootLayoutSpy).not.toHaveBeenCalled()
    expect(midLayoutSpy).not.toHaveBeenCalled()
    expect(rootAfterSpy).not.toHaveBeenCalled()
    expect(childrenGetterSpy).not.toHaveBeenCalled()

    root.dispose()
  })

  it('invokes measureLayout post-order before updateLayout pre-order in UpdateScheduler', () => {
    const ctx = createUIContext()
    const order: string[] = []
    const root = new Block({ context: ctx, width: 1, height: 1 })
    const child = new Block({ context: ctx, width: 0.4, height: 0.4 })

    root.add(child)
    ctx.update()

    const rootNode = root as unknown as {
      measureLayout: () => void
      updateLayout: () => void
    }
    const childNode = child as unknown as {
      measureLayout: () => void
      updateLayout: () => void
    }

    rootNode.measureLayout = () => order.push('measure:root')
    childNode.measureLayout = () => order.push('measure:child')
    vi.spyOn(rootNode, 'updateLayout').mockImplementation(() => {
      order.push('arrange:root')
    })
    vi.spyOn(childNode, 'updateLayout').mockImplementation(() => {
      order.push('arrange:child')
    })

    root.requestUpdate(DirtyFlag.Layout)
    ctx.update()

    expect(order).toEqual([
      'measure:child',
      'measure:root',
      'arrange:root',
      'arrange:child',
    ])

    root.dispose()
  })

  it('ignores requestUpdate on disposed nodes without leaking pendingFlags', () => {
    const ctx = createUIContext()
    const disposed = new Block({ context: ctx, width: 1, height: 1 })

    ctx.update()
    disposed.dispose()

    disposed.requestUpdate(DirtyFlag.Layout)
    ctx.update()

    expect(ctx.scheduler.hasPendingFlag(disposed.id, DirtyFlag.Layout)).toBe(
      false,
    )
  })

  it('registers min/max size constraints as outer-box layout properties', () => {
    const store = new StyleStore()
    const blockKind = { isBlock: true, isInlineBlock: false, isText: false }
    const result = store.apply({
      input: {
        minWidth: 0.2,
        maxWidth: 1.5,
        minHeight: 0.1,
        maxHeight: 0.9,
      },
      nodeKind: blockKind,
    })

    expect(result.hasChanges).toBe(true)
    expect(result.dirtyFlags & DirtyFlag.Layout).toBe(DirtyFlag.Layout)
    expect(result.propagateLayoutToRoot).toBe(true)
    expect(result.affectsOuterBox).toBe(true)
    expect(store.get('minWidth')).toBeCloseTo(0.2)
    expect(store.get('maxWidth')).toBeCloseTo(1.5)
    expect(store.get('minHeight')).toBeCloseTo(0.1)
    expect(store.get('maxHeight')).toBeCloseTo(0.9)
  })

  it('registers flexGrow, flexShrink, alignSelf, flexWrap, and verticalAlign with proper dirty flags', () => {
    const store = new StyleStore()
    const blockKind = { isBlock: true, isInlineBlock: false, isText: false }
    const inlineKind = { isBlock: false, isInlineBlock: true, isText: false }

    expect(store.get('flexGrow')).toBe(0)
    expect(store.get('flexShrink')).toBe(0)
    expect(store.get('alignSelf')).toBe('auto')
    expect(store.get('flexWrap')).toBe('nowrap')
    expect(store.get('verticalAlign')).toBe('top')

    const itemFlex = store.apply({
      input: { flexGrow: 1, flexShrink: 2, alignSelf: 'stretch' },
      nodeKind: blockKind,
    })

    expect(itemFlex.hasChanges).toBe(true)
    expect(itemFlex.dirtyFlags & DirtyFlag.Layout).toBe(DirtyFlag.Layout)
    expect(itemFlex.affectsOuterBox).toBe(true)

    const wrapResult = store.apply({
      input: { flexWrap: 'wrap' },
      nodeKind: blockKind,
    })

    expect(wrapResult.dirtyFlags & DirtyFlag.Layout).toBe(DirtyFlag.Layout)
    expect(wrapResult.affectsOuterBox).toBe(false)

    const inlineMarginAlign = store.apply({
      input: { verticalAlign: 'middle', margin: [0.01, 0.02] },
      nodeKind: inlineKind,
    })

    expect(inlineMarginAlign.dirtyFlags & DirtyFlag.Parse).toBe(DirtyFlag.Parse)
    expect(inlineMarginAlign.dirtyFlags & DirtyFlag.Layout).toBe(
      DirtyFlag.Layout,
    )
  })
})
