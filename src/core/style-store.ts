import { BestFit, DirtyFlag } from './constants'
import {
  isKnownStyleProperty,
  PROPERTY_REGISTRY,
} from './property-registry'
import type {
  NodeKindFlags,
  StyleInput,
  StyleProperties,
} from './types'

export interface StyleApplyResult {
  readonly dirtyFlags: number
  readonly propagateLayoutToRoot: boolean
  readonly affectsOuterBox: boolean
  readonly fontFamilyChanged: boolean
  readonly fontTextureChanged: boolean
  readonly hasChanges: boolean
}

export interface StyleApplyParams {
  readonly input: StyleInput
  readonly nodeKind: NodeKindFlags
}

function areStyleValuesEqual(
  currentValue: unknown,
  nextValue: unknown,
): boolean {
  if (Object.is(currentValue, nextValue)) {
    return true
  }

  if (!Array.isArray(currentValue) || !Array.isArray(nextValue)) {
    return false
  }

  if (currentValue.length !== nextValue.length) {
    return false
  }

  for (let i = 0; i < currentValue.length; i++) {
    if (!Object.is(currentValue[i], nextValue[i])) {
      return false
    }
  }

  return true
}

export class StyleStore {
  private readonly values = new Map<keyof StyleProperties, unknown>()
  private parentStore: StyleStore | null = null

  setParent(parent: StyleStore | null): void {
    this.parentStore = parent
  }

  getLocal<K extends keyof StyleProperties>(
    key: K,
  ): StyleProperties[K] | undefined {
    return this.values.get(key) as StyleProperties[K] | undefined
  }

  setLocal<K extends keyof StyleProperties>(
    key: K,
    value: StyleProperties[K],
  ): void {
    this.values.set(key, value)
  }

  get<K extends keyof StyleProperties>(key: K): StyleProperties[K] {
    if (this.values.has(key)) {
      return this.values.get(key) as StyleProperties[K]
    }

    const descriptor = PROPERTY_REGISTRY[key]

    if (descriptor.inheritable && this.parentStore) {
      return this.parentStore.get(key)
    }

    return descriptor.defaultValue()
  }

  apply(params: StyleApplyParams): StyleApplyResult {
    const { input, nodeKind } = params
    const keys = Object.keys(input)

    if (keys.length === 0) {
      return {
        dirtyFlags: DirtyFlag.None,
        propagateLayoutToRoot: false,
        affectsOuterBox: false,
        fontFamilyChanged: false,
        fontTextureChanged: false,
        hasChanges: false,
      }
    }

    let dirtyFlags: number = DirtyFlag.None
    let propagateLayoutToRoot = false
    let affectsOuterBox = false
    let fontFamilyChanged = false
    let fontTextureChanged = false
    let hasChanges = false

    for (const key of keys) {
      if (key === 'fontFamily' && input.fontFamily !== undefined) {
        fontFamilyChanged = true
        hasChanges = true
        continue
      }

      if (key === 'fontTexture' && input.fontTexture !== undefined) {
        fontTextureChanged = true
        hasChanges = true
        continue
      }

      if (!isKnownStyleProperty(key)) {
        continue
      }

      const nextValue = input[key]
      const currentValue = this.values.get(key)

      if (areStyleValuesEqual(currentValue, nextValue)) {
        continue
      }

      const descriptor = PROPERTY_REGISTRY[key]

      this.values.set(key, nextValue)
      hasChanges = true
      dirtyFlags |= descriptor.dirtyFlags

      if (descriptor.propagateLayoutToRoot) {
        propagateLayoutToRoot = true
      }

      if (
        key === 'width'
        || key === 'height'
        || key === 'margin'
        || key === 'minWidth'
        || key === 'maxWidth'
        || key === 'minHeight'
        || key === 'maxHeight'
      ) {
        affectsOuterBox = true
      }

      if (
        descriptor.parseOnText
        && (nodeKind.isText || descriptor.inheritable)
      ) {
        dirtyFlags |= DirtyFlag.Parse
      }

      if (descriptor.parseOnInlineBlock && nodeKind.isInlineBlock) {
        dirtyFlags |= DirtyFlag.Parse
      }

      if (key === 'bestFit' && nodeKind.isBlock) {
        dirtyFlags |= DirtyFlag.Parse | DirtyFlag.Layout
      } else if (
        descriptor.parseOnBlockBestFit
        && nodeKind.isBlock
        && this.get('bestFit') !== BestFit.NONE
      ) {
        dirtyFlags |= DirtyFlag.Parse
      }
    }

    return {
      dirtyFlags,
      propagateLayoutToRoot,
      affectsOuterBox,
      fontFamilyChanged,
      fontTextureChanged,
      hasChanges,
    }
  }
}
