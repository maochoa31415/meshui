# AGENTS.md

Instructions for AI coding agents contributing to **`three-vr-ui`**.

- **Single source of truth:** Always read and follow [GEMINI.md](./GEMINI.md)
  for code style, architecture map, technical invariants, SemVer versioning,
  and npm publishing rules.
- **Follow the current architecture:** Keep changes aligned with the existing
  modular structure (`src/core/`, `src/components/`, `src/layout/`,
  `src/rendering/`, `src/interaction/`, `src/keyboard/`), `DirtyFlag`
  separation, zero per-frame allocations, `Disposable` ownership, and public
  exports through `src/three-vr-ui.ts`.
- **Verification commands** (run from `meshui/`):
  - `pnpm test`
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm build` (when changing library code)
- **Documentation & tests sync:** When changing public APIs, update
  `docs/api-reference.md`, the relevant guide in `docs/`, `llms.txt` (absolute
  GitHub URLs only), `skills/three-vr-ui/SKILL.md`, and `tests/exports.test.ts`.
- **Git rule:** Never run `git commit` or `git push` automatically unless the
  user explicitly asks for it.
