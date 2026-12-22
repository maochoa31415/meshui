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
})
