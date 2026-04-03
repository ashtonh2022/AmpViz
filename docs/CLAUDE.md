# CLAUDE.md

## Status
Phase 0 prototype is functional. Local audio playback, real-time analysis, and reactive visuals work end-to-end. See `todo.md` for what's done and what's next.

## How to Run
```bash
npm run electron:dev
```
This starts Vite dev server, compiles Electron main/preload in watch mode, and launches the app. If the Electron main was never compiled, run `npx tsc -p tsconfig.electron.json` first.

## Project Structure
```
src/
  types/          # TypeScript interfaces (all defined, see interfaces.md)
  core/state.ts   # Zustand store (PlaybackState, AnalysisState, UIState, PreferencesState)
  audio/          # Audio pipeline (player, analyzer, frame builder, stubs)
  visualization/  # Three.js engine, event detector, styles/
  renderer/       # React app entry, widgets/
  main/           # Electron main process
  preload/        # Electron preload (contextBridge)
```

## Key Architecture Notes
- **File access:** Renderer can't fetch local files directly (runs on localhost:5173 in dev). Files are served via custom `ampviz://file/<encoded-path>` protocol registered in main process.
- **Analysis loop:** PlaybackController drives a `requestAnimationFrame` loop that reads RealtimeAnalyzer → FrameBuilder → pushes AnalysisFrame to Zustand store.
- **Visualization loop:** VisualizationEngine has its own rAF loop that reads AnalysisFrame from store, runs VisualEventDetector, calls active style's `update()`.
- **Two rAF loops** (PlaybackController + VisualizationEngine) run independently. The store is the sync point.

## Stub-Only Items
These require WASM, native C++, or complex third-party integration. Create the TypeScript interface and a mock returning plausible fake data. Do not attempt real implementation:
- EssentiaWorker — Essentia.js WASM in Web Worker (stub at `src/audio/essentia-worker-stub.ts`)
- CaptureBridge — WASAPI/PulseAudio native audio capture (stub at `src/audio/capture-bridge-stub.ts`)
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

## Known Issues
- Wireframe terrain visualization is rough — needs smoothing, better audio-to-visual mapping, and tuning of how each AnalysisFrame field drives visuals.
- Track metadata is minimal (filename-derived title, "Unknown Artist/Album"). No ID3 tag reading yet.
- Duration shows 0 until playback starts (AudioPlayer doesn't report duration until buffer is decoded).
- No error handling for unsupported audio formats.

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
- Hierarchical structural analysis: `structural-analysis.md`
- Visualization requirements: `visualization.md`
- UI/theme system: `ui-system.md`
- Open design decisions: `design-decisions.md`
- Song trimming, album remix, mobile app: `trim-feature.md`
- Widget brainstorming: `widget-ideas.md`
- Visual inspiration notes: `visualization-inspiration.md`
- Phase checklist & documentation gaps: `todo.md`
