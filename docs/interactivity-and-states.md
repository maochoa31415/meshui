# Interactivity & States

`three-vr-ui` provides declarative component states, opt-in smooth visual transitions (`Easings`), an optional `InteractionManager` for desktop pointer/touch and WebXR raycasting, and a virtual `Keyboard` component.

---

## Component States (`setupState` / `setState`)

Any `UINode` (`Block`, `InlineBlock`, `Text`, `Keyboard` keys) can register named states and transition between them at runtime:

```typescript
import * as THREE from 'three'
import { Block, Easings, Text } from 'three-vr-ui'

const button = new Block({
  width: 0.4,
  height: 0.15,
  justifyContent: 'center',
  offset: 0.035,
  borderRadius: 0.075,
})

button.add(new Text({ content: 'Start' }))

button.setupState({
  state: 'idle',
  attributes: {
    offset: 0.035,
    backgroundColor: new THREE.Color(0x334155),
    backgroundOpacity: 0.85,
  },
  transition: { duration: 0.15, easing: Easings.easeOutCubic },
})

button.setupState({
  state: 'hovered',
  attributes: {
    offset: 0.045,
    backgroundColor: new THREE.Color(0x475569),
    backgroundOpacity: 1,
  },
  transition: { duration: 0.15, easing: Easings.easeOutCubic },
})

button.setupState({
  state: 'selected',
  attributes: {
    offset: 0.015,
    backgroundColor: new THREE.Color(0x1e293b),
    fontColor: new THREE.Color(0x93c5fd),
  },
  onSet: () => {
    console.log('Button pressed')
  },
  transition: { duration: 0.08, easing: Easings.easeOutQuad },
})

button.setState('idle')
```

### State Inspection Helpers

- `node.currentState`: active state name (`string | undefined`).
- `node.hasState(stateName)`: returns `true` if the state is registered.
- `node.states`: read-only record of registered `ComponentStateDefinition` objects.

---

## Smooth Visual Transitions (`Easings`)

Passing `transition: { duration, easing? }` to `setupState` interpolates visual attributes over `duration` seconds on each `update(deltaSeconds?)` call:

- **Zero overhead when unused:** omitting `transition` (or setting `duration <= 0`) applies attributes immediately with zero scheduler cost.
- **Zero layout cost:** only `DirtyFlag.Visual` attributes are interpolated:
  - Numeric: `offset`, `backgroundOpacity`, `fontOpacity`, `borderOpacity`, `borderWidth`
  - Color (reusing pre-allocated `THREE.Color` instances): `backgroundColor`, `fontColor`, `borderColor`
- **Non-interpolatable attributes** (e.g. `content`, `hiddenOverflow`, `width`) apply immediately when entering the state.
- **Smooth interruptions:** switching states mid-transition starts the new interpolation from the current displayed value without snapping.

Built-in easing presets on `Easings`:

| Preset | Curve |
|---|---|
| `Easings.linear` | Constant speed |
| `Easings.easeOutQuad` | Fast start, gentle stop (good for press feedback) |
| `Easings.easeInOutQuad` | Smooth acceleration and deceleration |
| `Easings.easeOutCubic` | Snappy start, smooth settle (default) |

---

## `InteractionManager` (Desktop, Touch & WebXR)

`InteractionManager` replaces manual `Raycaster` setup, DOM pointer/touch listeners, occluder checks, and per-frame state loops.

```typescript
import * as THREE from 'three'
import { InteractionManager, update } from 'three-vr-ui'

const interaction = new InteractionManager({
  camera,
  domElement: renderer.domElement,
  occluders: [roomMesh], // Optional 3D meshes that block UI behind them
})

interaction.add(button, {
  onHover: ({ node, hit }) => console.log('hover', node.id, hit?.point),
  onLeave: () => console.log('leave'),
  onSelectStart: () => console.log('select start'),
  onSelectEnd: () => console.log('select end'),
  onClick: () => console.log('clicked!'),
})
```

### Render Loop (Desktop & WebXR)

```typescript
const controllerRay = new THREE.Ray()
let vrSelectState = false

vrControl.controllers[0].addEventListener('selectstart', () => {
  vrSelectState = true
})
vrControl.controllers[0].addEventListener('selectend', () => {
  vrSelectState = false
})

renderer.setAnimationLoop(() => {
  update()
  renderer.render(scene, camera)

  if (renderer.xr.isPresenting) {
    vrControl.setFromController(0, controllerRay)

    const hit = interaction.updateFromRay(controllerRay, vrSelectState)

    if (hit) {
      vrControl.setPointerAt(0, hit.point)
    }
  } else {
    interaction.update()
  }
})
```

### Key Behaviors

- **Safe automatic state switching:** applies `'idle'`, `'hovered'`, and `'selected'` (customizable via `stateNames`) only if `node.hasState(...)` is `true`.
- **`onClick` semantics:** fires when selection ends (`selectEnd` / `pointerup`) while still hovering the same node where selection started.
- **Hierarchy visibility filtering:** automatically ignores nodes with `visible === false` on the node or any ancestor (such as inactive `Keyboard` panels).
- **3D occlusion:** raycasts registered `occluders` so walls or props in front of UI block interaction.
- **Zero per-frame allocations:** reuses a single `Raycaster` and `Vector2`.
- **Cleanup:** call `interaction.dispose()` to remove DOM listeners and release references.

---

## Gaze Pointer & Reticle (`GazePointer` / `GazeReticle`)

`GazePointer` projects a ray from the center of the camera and feeds it into `InteractionManager.updateFromRay(...)`. It is designed for mobile/Cardboard VR headsets with a capacitive button, WebXR `viewer` sessions without 6DoF controllers, and hands-free dwell interaction.

### Basic Setup (Cardboard / Capacitive Button + Optional Dwell)

```typescript
import * as THREE from 'three'
import { GazePointer, InteractionManager, update } from 'three-vr-ui'

const interaction = new InteractionManager({
  camera,
  occluders: [roomMesh],
})

interaction.add(button, {
  onHover: () => console.log('gaze hover'),
  onClick: () => console.log('gaze click'),
})

const gaze = new GazePointer({
  camera,
  interaction,
  domElement: renderer.domElement, // Listens to pointerdown/pointerup/pointercancel/pointerleave
  dwellTime: 1.5, // Optional: auto-click after 1.5s of sustained gaze
  reticle: {
    color: 0xffffff,
    hoverColor: 0x38bdf8,
    hoverScale: 1.25, // Subtle enlargement on hover (use 1 to disable)
    radius: 0.015,
    distance: 2,
  },
})

if (gaze.reticle) {
  scene.add(gaze.reticle)
}

renderer.setAnimationLoop(() => {
  update()
  gaze.update()
  renderer.render(scene, camera)
})
```

### WebXR `XRSession` Input

For WebXR sessions that emit `selectstart` / `selectend` (for example, screen-touch `viewer` sessions):

```typescript
renderer.xr.addEventListener('sessionstart', () => {
  gaze.setXRSession(renderer.xr.getSession())
})

renderer.xr.addEventListener('sessionend', () => {
  gaze.setXRSession(null)
})
```

You can also trigger selection manually with `gaze.setSelecting(true/false)` or fire a single immediate click pulse on the hovered target with `gaze.trigger()`.

### Custom Textured Reticle Mesh

Pass any `THREE.Object3D` (mesh, sprite, or group with textures/custom materials) via `reticleMesh`. `GazeReticle` positions it along the gaze ray, billboards it toward the camera, and multiplies its initial scale by `hoverScale` when hovering (set `hoverScale: 1` to keep its scale fixed):

```typescript
const texture = new THREE.TextureLoader().load('/reticle.png')
const customReticle = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: texture, depthTest: false }),
)
customReticle.scale.set(0.06, 0.06, 1)

const gaze = new GazePointer({
  camera,
  interaction,
  domElement: renderer.domElement,
  reticle: {
    reticleMesh: customReticle,
    hoverScale: 1.2,
  },
})
```

> `gaze.dispose()` removes DOM/XR listeners and disposes built-in reticle geometries/materials, but never disposes a user-provided `reticleMesh`, `camera`, or `InteractionManager`.

### Headless Mode

Set `reticle: false` to use gaze raycasting and dwell logic without creating any 3D reticle (`gaze.reticle === null`), reading `gaze.dwellProgress` (`0..1`) to drive your own UI.

---

## Virtual `Keyboard` (`three-vr-ui/keyboard`)

The virtual keyboard is exported from the tree-shakeable subpath `'three-vr-ui/keyboard'` and includes built-in layouts for `eng`, `fr`, `de`, `es`, `el`, `nord`, and `ru`:

```typescript
import { Block, InteractionManager, Text } from 'three-vr-ui'
import { Keyboard } from 'three-vr-ui/keyboard'

const keyboard = new Keyboard({
  language: 'eng',
  fontFamily: 'Roboto',
  fontTexture: 'Roboto',
  backgroundColor: new THREE.Color(0x111827),
  backgroundOpacity: 0.9,
})

scene.add(keyboard)

const output = new Text({ content: '' })
const interaction = new InteractionManager({
  camera,
  domElement: renderer.domElement,
})

for (const key of keyboard.keys) {
  key.setupState({
    state: 'idle',
    attributes: { offset: 0, backgroundColor: new THREE.Color(0x374151) },
  })
  key.setupState({
    state: 'hovered',
    attributes: { offset: 0, backgroundColor: new THREE.Color(0x4b5563) },
  })
  key.setupState({
    state: 'selected',
    attributes: { offset: -0.009, backgroundColor: new THREE.Color(0x1f2937) },
  })

  interaction.add(key, {
    onClick: () => {
      switch (key.info.command) {
        case 'switch':
          keyboard.setNextPanel()
          break
        case 'switch-set':
          keyboard.setNextCharset()
          break
        case 'shift':
          keyboard.toggleCase()
          break
        case 'enter':
          output.set({ content: `${output.content ?? ''}\n` })
          break
        case 'backspace':
          output.set({ content: (output.content ?? '').slice(0, -1) })
          break
        default:
          if (key.info.input) {
            output.set({ content: `${output.content ?? ''}${key.info.input}` })
          }
          break
      }
    },
  })
}
```

> To register custom language layouts, see [Architecture & Extensibility](./architecture-and-extensibility.md#custom-keyboard-keymaps).
