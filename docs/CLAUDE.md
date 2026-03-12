# CLAUDE.md

## Status
Pre-code. No implementation exists yet. Current goal is a working prototype — see `todo.md` for scope.

## Stub-Only Items
These require WASM, native C++, or complex third-party integration. Create the TypeScript interface and a mock returning plausible fake data. Do not attempt real implementation:
- EssentiaWorker — Essentia.js WASM in Web Worker
- CaptureBridge — WASAPI/PulseAudio native audio capture
- SQLite setup — Electron main process IPC bridge definition only

## Session Scoping
- One visualization style per session. Context needed: VisualStyle interface, AnalysisFrame type, VisualEvents type, style description. Do not load other style implementations.
- One post-processing effect per session (GLSL shader pass for Three.js EffectComposer).
- Widgets are isolated. Each reads from AppState via Zustand selectors and dispatches to controllers. Widgets never import other widgets.

## Architectural Constraints
- Visualization styles are pure functions of AnalysisFrame — no Electron, DOM, or audio node access.
- All widget styling uses CSS custom properties from ThemeManager. No hardcoded colors or fonts.
- State ownership is in the Zustand store, not React components.
- ThemePacks are data (JSON + assets), not code. Build the engine that consumes them.
- All structured data must be JSON-serializable.
- Interactive widgets separate their data model from their control presentation. The model is a set of values; the visual control (slider, knob, arrows, etc.) is determined by the theme.

## Context Groupings for Implementation
When implementing a module, load these files together:

| Task | Load |
|------|------|
| Audio pipeline | `interfaces.md`, `audio-analysis.md` |
| Visualization style | `interfaces.md` (VisualStyle, AnalysisFrame, VisualEvents only) |
| Post-processing effect | `interfaces.md`, `visualization.md` |
| UI widget | `interfaces.md`, `ui-system.md` |
| ThemeManager / LayoutManager | `interfaces.md`, `ui-system.md` |

## Reference Docs
- Product spec: `AMPVIZ.md`
- TypeScript interfaces: `src/types/` (index in `interfaces.md`)
- Audio analysis requirements: `audio-analysis.md`
- Visualization requirements: `visualization.md`
- UI/theme system: `ui-system.md`
- Open design decisions: `design-decisions.md`
- Phase checklist: `todo.md`
