# GEMINI.md — Project Guide & Code Style

Project instructions and conventions for **`three-vr-ui`** (with
`three-mesh-ui` compatibility alias).

## Commands

Run from `meshui/`:

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Vite dev server for examples |
| `pnpm typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint across the repository |
| `pnpm lint:fix` | Auto-fix fixable ESLint issues |
| `pnpm test` | Run Vitest unit tests (`vitest run`) |
| `pnpm build` | Typecheck + build library (`build/`) + `.d.ts` |
| `pnpm build-site` | Typecheck + build examples site (`dist/`) |
| `npm pack --dry-run` | Inspect files included in the npm tarball |

## Architecture Map

- `src/core/` — `UIContext`, `UpdateScheduler`, `FontRegistry`, `StyleStore`,
  `StateController`, `TransitionController`, `PROPERTY_REGISTRY`, `DirtyFlag`.
- `src/components/` — `UINode`, `Block`, `InlineBlock`, `Text`.
- `src/layout/` — Box/inline layout, spacing, alignment, whitespace.
- `src/rendering/` — `Frame` (shared geometry), `MaterialController`,
  `ClippingController`, shaders, `TextRendererRegistry`, `MSDFTextRenderer`.
- `src/interaction/` — `InteractionManager`, `GazePointer`, `GazeReticle`.
- `src/keyboard/` — Virtual `Keyboard`, `KeymapRegistry`, built-in keymaps
  (tree-shakeable subpath `three-vr-ui/keyboard`).
- `src/three-vr-ui.ts` — Main public entry point (`ThreeVRUI`).
- `src/three-mesh-ui.ts` — Compatibility re-export of `./three-vr-ui`.
- `config/` — Vite library build config and examples catalog/plugin.
- `examples/` — Interactive demos (registered in `config/examples-pages.ts`).
- `tests/` — Vitest + jsdom test suite (`*.test.ts`).
- `docs/` — User and API documentation guides.

## Technical Invariants

- **Zero per-frame allocations:** In hot loops (`update()`, raycasting,
  `GazeReticle.updateVisual()`), reuse pre-allocated `Vector2`, `Vector3`,
  `Ray`, and `Color` instances.
- **Resource ownership (`Disposable`):** `dispose()` must be idempotent and
  must **never** dispose shared or caller-owned resources (shared `Frame`
  geometry, user `reticleMesh`, `camera`, `InteractionManager`).
- **Public exports:** Export every new public API from `src/three-vr-ui.ts`
  (both named exports and the `ThreeVRUI` object). `src/three-mesh-ui.ts`
  re-exports everything automatically.
- **`DirtyFlag` separation:** Keep `Visual`, `Layout`, and `Parse` updates
  separate. State transitions only interpolate `DirtyFlag.Visual` properties.

## Testing & Documentation Sync

- When adding or removing a demo in `config/examples-pages.ts`, update
  `tests/vite-examples-plugin.test.ts`.
- When changing the public API, update `docs/api-reference.md`, the relevant
  guide in `docs/`, `llms.txt` (absolute GitHub URLs only),
  `skills/three-vr-ui/SKILL.md`, and `tests/exports.test.ts`.
- Keep all relative markdown links valid (`tests/docs-integrity.test.ts`).
- Before finishing code changes, run `pnpm test`, `pnpm typecheck`,
  `pnpm lint`, and `pnpm build` when library code changes.

## Code Style & Formatting Rules

All AI agents must follow these rules when creating or editing files:

1. **Indentation:** Exactly **2 spaces**. Never use tabs.
2. **Semicolons:** Never use trailing semicolons in JS/TS unless
   syntax-critical.
3. **Quotes:** Single quotes (`'`) in JS/TS/CSS. Double quotes (`"`) only
   where required (JSON, HTML attributes).
4. **Control Structures:** Always wrap `if`, `else`, `for`, `while`, `switch`
   in braces `{}`. No single-line shorthand statements.

   ```typescript
   // Correct
   if (condition) {
     doSomething()
   }

   // Incorrect
   if (condition) doSomething()
   ```

5. **Vertical Spacing:** One empty line before and after control structures
   and variable declaration blocks (`const`, `let`, `var`).

   ```typescript
   const stepX = toPixels(cellWidth.value, unit)

   if (gridType.value === GRID_TYPE_SQUARE) {
     stepY = stepX
   }

   const freq = Number(masterLinesEach.value)
   ```

6. **Inline Object Spacing:** Add spaces inside braces: `{ key: 'value' }`.
7. **Parentheses & Brackets:** No spaces inside `()` or `[]`:
   `(param)`, `[1, 2]`, `arr[0]`.
8. **Keywords & Blocks Spacing:** Space before `{` and around keywords:
   `if (`, `else {`, `for (`, `while (`, `switch (`, `function fn() {`,
   `class Foo {`.
9. **Function Parameters:** For functions with more than 2 parameters, accept
   an options object:

   ```javascript
   // Correct
   function getData({ data, pagination, meta }) {}

   // Incorrect
   function getData(data, pagination, meta) {}
   ```

10. **Max Column Width:** Keep lines within **80 columns**
    (`@stylistic/max-len: 80`).
11. **End of File:** Every file must end with exactly one trailing newline.

## Versioning (SemVer) & npm Publishing

- Version lives in `package.json` (`"version": "X.Y.Z"`).
- Always use `--no-git-tag-version` to prevent automatic git commits or tags:
  - `pnpm version patch --no-git-tag-version`: bug fixes, dependency patches,
    internal refactors (`0.1.0` -> `0.1.1`).
  - `pnpm version minor --no-git-tag-version`: backwards-compatible features
    (`0.1.0` -> `0.2.0`).
  - `pnpm version major --no-git-tag-version`: breaking changes or `1.0.0`.
- `prepublishOnly` automatically runs `pnpm build` before `npm publish`.
- `files` in `package.json` restricts the published tarball to `build/`,
  `src/`, `LICENSE`, and `README.md` (never `examples/`, `tests/`, or `docs/`).
- Standard release check: `pnpm test && npm pack --dry-run && npm publish`.
