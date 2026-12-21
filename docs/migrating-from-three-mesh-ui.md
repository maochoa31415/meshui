# Migrating from `three-mesh-ui` `6.x` to `three-vr-ui` `0.1.0`

**`three-vr-ui`** is a modernized TypeScript + Vite fork of `three-mesh-ui`. Most scene code transfers cleanly, with a small set of intentional breaking changes that fix long-standing rendering, color, and ergonomics issues.

---

## 1. Package Name & Imports

Update your dependency and imports from `three-mesh-ui` to `three-vr-ui`:

```bash
pnpm remove three-mesh-ui
pnpm add three-vr-ui three
```

```typescript
// Before
import ThreeMeshUI from 'three-mesh-ui'

// After (named imports recommended)
import { Block, FontLibrary, Text, update } from 'three-vr-ui'
import { Keyboard } from 'three-vr-ui/keyboard'
```

- **Pure ESM only:** CommonJS (`require()`) and UMD builds have been removed.
- **Minimum versions:** `Node.js >= 20.0.0` and `three >= 0.160.0`.
- **Browser Import Maps:** point `'three-vr-ui'` to `./build/three-vr-ui.js` and `'three-vr-ui/keyboard'` to `./build/keyboard.js`.

> For backward compatibility inside this repository, `ThreeMeshUI` is still exported as an alias of `ThreeVRUI`.

---

## 2. Coplanar Default (`DEFAULT_OFFSET` changed from `0.01` to `0`)

In `three-mesh-ui` `6.x`, every child `Block`, `InlineBlock`, and `Text` defaulted to `offset: 0.01` (1 cm in front of its parent) solely to work around *z-fighting*. This caused visible parallax between text and buttons.

In `three-vr-ui`:
- `DEFAULT_OFFSET` is now **`0`**.
- *Z-fighting* is handled automatically via depth-layered `polygonOffset`, hierarchical `renderOrder`, `depthWrite: false` on text, and alpha discard on transparent background fragments.
- Remove workaround hacks like `offset: 0.001` or `offset: 0.0001`.
- Keep explicit `offset` **only** where you want physical 3D relief (e.g. `offset: 0.035` on raised buttons).

---

## 3. Accurate Color Management (`Three.js r152+`)

`three-vr-ui` includes `#include <colorspace_fragment>` in both its background and MSDF text shaders, matching Three.js `r152+` color management. Colors that previously appeared darker or overly saturated now match native Three.js materials (`MeshBasicMaterial`, `MeshStandardMaterial`).

If you manually darkened hex colors to compensate in `three-mesh-ui` `6.x`, restore the original intended hex values.

---

## 4. Shared `Frame` Geometry & `dispose()`

All `Frame` meshes now share a single singleton `PlaneGeometry(1, 1)`.

- Calling `block.dispose()` or `block.clear()` frees the node's own material and text geometries, **without** calling `frame.geometry.dispose()`.
- Do not manually mutate vertices on `block.frame.geometry`; scale the `Frame` or adjust `width`/`height` instead.
- Use `disposeSharedFrameGeometry()` only during full application shutdown.

---

## 5. Architecture Changes for Custom Extensions

| `three-mesh-ui` `6.x` | `three-vr-ui` `0.1.0` |
|---|---|
| `MeshUIComponent` mixins | `UINode` class (`src/components/ui-node.ts`) |
| `TextManager.js` + `MSDFGlyph.js` | `TextRenderer` interface + `TextRendererRegistry` (optional `updateMesh` for in-place buffer reuse) |
| Global implicit state only | Isolated `UIContext` via `createUIContext()` (plus default context for convenience) |
| `fontSuperSampling` (wiki typo) | `fontSupersampling` (camelCase) |

---

## 6. Replace Old Boilerplate With Built-In Features

- **Raycasting loops:** Replace manual ~100-line `Raycaster` + pointer/touch + VR loop code with **`InteractionManager`** ([Interactivity & States](./interactivity-and-states.md)).
- **Instant state snaps:** Add `transition: { duration, easing: Easings.easeOutCubic }` to `setupState()` for smooth hover/press animations.
- **Button spacing:** Replace per-child `margin` with `gap` on the parent `Block`, and use tuple `padding`/`margin` (`[v, h]` or `[t, r, b, l]`) where asymmetric spacing is needed.
- **Remote font loading:** Replace manual `FileLoader` + `TextureLoader` coordination with `await FontLibrary.loadFont({ name, jsonUrl, textureUrl })`.
- **Two-sided panels:** Set `side: THREE.DoubleSide` on the root `Block` (inherited by all child `Block`s and `Text`).
- **Gradients:** Use `backgroundGradient: { colors: [colorA, colorB], angle }` instead of baked gradient PNGs.
