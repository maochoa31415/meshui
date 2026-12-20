# Getting Started

This guide walks you through installing `three-vr-ui`, loading MSDF fonts, building your first 3D panel, and integrating it into your Three.js render loop.

---

## Requirements

- **Node.js** `>= 20.0.0`
- **three.js** `>= 0.160.0` (peer dependency)
- Modern bundler (Vite, Rollup, webpack 5, esbuild) or Browser Import Maps

---

## Installation

### Package Manager (Recommended)

```bash
pnpm add three-vr-ui three
# or
npm install three-vr-ui three
```

Import core APIs from `'three-vr-ui'` and the virtual keyboard from its tree-shakeable subpath `'three-vr-ui/keyboard'`:

```typescript
import { Block, FontLibrary, Text, update } from 'three-vr-ui'
import { Keyboard, KeymapRegistry } from 'three-vr-ui/keyboard'
```

### Browser Import Map

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.187.0/build/three.module.js",
      "three/examples/jsm/": "https://unpkg.com/three@0.187.0/examples/jsm/",
      "three-vr-ui": "./build/three-vr-ui.js",
      "three-vr-ui/keyboard": "./build/keyboard.js"
    }
  }
</script>

<script type="module">
  import * as THREE from 'three'
  import { Block, Text, update } from 'three-vr-ui'

  // Your Three.js scene setup here
</script>
```

---

## Your First 3D Panel

Every `Block` extends `THREE.Object3D`, so you add it to a `THREE.Scene` and transform it with standard `.position`, `.rotation`, and `.scale` properties.

```typescript
import * as THREE from 'three'
import { Block, FontLibrary, Text, update } from 'three-vr-ui'

// 1. Preload an MSDF font before building UI (recommended)
await FontLibrary.loadFont({
  name: 'Roboto',
  jsonUrl: './assets/Roboto-msdf.json',
  textureUrl: './assets/Roboto-msdf.png',
})

// 2. Create a root container Block
const container = new Block({
  width: 1.4,
  height: 0.9,
  padding: 0.06,
  gap: 0.04,
  contentDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: 0.05,
  backgroundColor: new THREE.Color(0x181c24),
  backgroundOpacity: 0.9,
  fontFamily: 'Roboto',
  fontTexture: 'Roboto',
})

container.position.set(0, 1.3, -1.8)
container.rotation.x = -0.35
scene.add(container)

// 3. Add a title Text (inherits fontFamily, fontTexture, and styles from parent)
container.add(
  new Text({
    content: 'three-vr-ui',
    fontSize: 0.09,
    fontColor: new THREE.Color(0xffffff),
  }),
)

// 4. Add a nested child Block with body text
const bodyBox = new Block({
  width: 1.1,
  padding: [0.04, 0.06],
  backgroundColor: new THREE.Color(0x232a36),
  borderRadius: 0.03,
})

bodyBox.add(
  new Text({
    content: 'Crisp MSDF text and flexbox-inspired layout in WebGL and WebXR.',
    fontSize: 0.045,
    fontColor: new THREE.Color(0xcfd8e3),
  }),
)

container.add(bodyBox)

// 5. Call update() inside your render loop
renderer.setAnimationLoop(() => {
  update()
  renderer.render(scene, camera)
})
```

> **Note:** `update(deltaSeconds?)` schedules layout computation, shader uniform updates, and active state transitions. When `deltaSeconds` is omitted, elapsed time is computed automatically via `performance.now()`.

---

## Loading Fonts

`three-vr-ui` renders text using **MSDF (Multi-Channel Signed Distance Field)** fonts, which remain razor-sharp at any distance or headset resolution. Each font consists of:

1. A **JSON metrics file** (e.g., `Roboto-msdf.json`) describing glyph bounding boxes, advances, offsets, kerning, and `distanceField.distanceRange`.
2. An **atlas PNG texture** (e.g., `Roboto-msdf.png`) containing the encoded MSDF channels.

### Async Loading (Recommended)

`FontLibrary.loadFont()` fetches the JSON and texture concurrently, deduplicates simultaneous requests for the same URL, configures MSDF filtering (`generateMipmaps = false`, `LinearFilter`), and evicts failed URLs from cache so retries succeed cleanly:

```typescript
const fontAsset = await FontLibrary.loadFont({
  name: 'Roboto',
  jsonUrl: './assets/Roboto-msdf.json',
  textureUrl: './assets/Roboto-msdf.png',
})

console.log(FontLibrary.hasFont('Roboto')) // true
console.log(FontLibrary.getFont('Roboto') === fontAsset) // true
```

### Synchronous Preloaded Fonts

If you already imported the JSON and loaded a `THREE.Texture` (for example with Vite asset imports or `THREE.TextureLoader`), register it synchronously:

```typescript
import FontJSON from './assets/Roboto-msdf.json'
import FontImage from './assets/Roboto-msdf.png'
import { TextureLoader } from 'three'
import { FontLibrary } from 'three-vr-ui'

const fontTexture = await new TextureLoader().loadAsync(FontImage)

FontLibrary.addFont('Roboto', FontJSON, fontTexture)
```

You can also pass imported `FontJSON` and a `Texture` directly to a `Block`'s `fontFamily` and `fontTexture` options without registering a global name.

### Creating Your Own MSDF Fonts

To generate MSDF assets from any `.ttf` or `.otf` font:

1. Use [`msdf-bmfont-xml`](https://github.com/soimy/msdf-bmfont-xml) (CLI) or an online MSDF atlas generator (`msdf-bmfont`).
2. Export with **`fieldType: "msdf"`** and a **`distanceRange`** of at least `4` (recommended `4`–`6`).
3. Keep the atlas texture dimensions power-of-two (e.g. `512×512` or `1024×1024`) and include every character your UI needs (including accented characters and symbols if localized).
4. Load the resulting `.json` and `.png` with `FontLibrary.loadFont()`.

---

## Cleanup

When removing a UI subtree permanently, call `dispose()` on the root `Block` to unregister it from the scheduler and font registry and free owned materials and text geometries:

```typescript
container.dispose()
scene.remove(container)
```

To release cached font textures across the default `FontLibrary`, call `FontLibrary.dispose()`.

---

## Next Steps

- [Layout & Styling](./layout-and-styling.md) — Flexbox 3D, `gap`, spacing tuples, inline flow, clipping, gradients, and coplanar layering.
- [Interactivity & States](./interactivity-and-states.md) — Hover/press states, smooth `Easings` transitions, `InteractionManager`, and `Keyboard`.
