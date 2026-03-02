# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AmpViz is a WinAmp-inspired desktop music visualizer and player built with Electron, Three.js, React, and Web Audio API. It features deep audio-reactive visuals, a ThemePack-based UI system, and support for local files and Spotify via system audio capture.

**Status:** Pre-code. See `AMPVIZ.md` for the product spec and `AMPVIZ_PLAN.md` for the detailed implementation plan with all TypeScript interfaces.

## Tech Stack

- **App shell:** Electron (main + renderer process)
- **3D rendering:** Three.js + custom GLSL shaders
- **2D overlays:** HTML5 Canvas 2D
- **Post-processing:** Three.js EffectComposer
- **Audio analysis:** Web Audio API AnalyserNode (real-time), Essentia.js WASM (offline, manual implementation)
- **State management:** Zustand (central AppState with typed slices: PlaybackState, AnalysisState, UIState)
- **Database:** SQLite via better-sqlite3 (Electron main process, IPC bridge)
- **Auth/tokens:** Electron safeStorage

## Architecture Principles

1. **State ownership in core layer, not UI.** React is a consumer. AppState is the single source of truth.
2. **Visualization styles are pure functions of AnalysisFrame.** No access to Electron, DOM, or audio nodes.
3. **Control surface is an internal API.** UI, WebSocket, CLI all call the same PlaybackController interface.
4. **Analysis pipeline is audio-source-agnostic.** Receives PCM + metadata, outputs unified AnalysisFrame.
5. **All structured data is JSON-serializable.**
6. **Widgets never import other widgets.** They read from AppState and dispatch to controllers.
7. **No hardcoded colors/fonts in widgets.** All styling via CSS custom properties set by ThemeManager.

## Project Structure (Planned)

```
ampviz/
  electron/          # Main process, preload, native audio capture modules
  src/
    core/            # AppState (Zustand), PlaybackController
    audio/           # AudioPlayer, RealtimeAnalyzer, FrameBuilder, EssentiaWorker stub, CaptureBridge stub
    visuals/         # VisualizationEngine, EventDetector, LayerCompositor, PostProcessor, styles/, shaders/
    ui/              # ThemeManager, LayoutManager, WidgetShell, all widget components
    spotify/         # Auth, API client, playback control (Phase 4)
    db/              # DatabaseManager, TrackStore, LibraryScanner, PlaylistStore
    utils/           # Color math, interpolation, FFT utilities (fft-utils.ts)
  native/            # C++ addons (WASAPI/PulseAudio capture, manual implementation)
  assets/            # Skins, fonts, theme pack assets
```

## Key Data Flow

```
AudioSource -> AnalyserNode -> RealtimeAnalyzer -> AnalysisFrameBuilder -> AnalysisFrame
                                                        ^
                                                        |
                                              PrecomputedAnalysis (cached per track)

AnalysisFrame -> VisualEventDetector -> VisualEvents
                                            |
AnalysisFrame + VisualEvents -> Active VisualStyle layers -> LayerCompositor -> PostProcessor -> Screen
```

## Manual Implementation Items

Items marked with the warning emoji in `AMPVIZ_PLAN.md` should only be **stubbed** by Claude Code:
- **EssentiaWorker:** Create interface + mock data generator (random BPM 80-140, evenly spaced beats, etc.)
- **CaptureBridge:** Create interface + no-op implementation
- **WASAPI/PulseAudio native addons:** Interface only
- **SQLite setup in Electron main process:** Interface + IPC bridge definition

These involve WASM, native C++ addons, or complex third-party integration requiring hands-on work.

## Implementation Session Guidelines

- **One viz style per session.** Each VisualStyle is self-contained. Provide: VisualStyle interface, AnalysisFrame type, VisualEvents type, and the style description. Do NOT provide other style implementations as context.
- **One post-processing effect per session.** Each is a GLSL shader pass for Three.js EffectComposer.
- **Widgets are self-contained.** Each reads from AppState (Zustand selector) and dispatches to controllers. Provide: relevant state slice type, controller interface, and AestheticConfig types.
- **ThemePacks are data, not code** (except custom widgets). Claude Code builds the engine that consumes ThemePacks, not the packs themselves.
- **Context groupings** for implementation sessions are defined in `AMPVIZ_PLAN.md` section 1.3.

## Key Interfaces Reference

All TypeScript interfaces are defined in `AMPVIZ_PLAN.md` sections 1.2 and 2. Key ones:
- `AnalysisFrame` — unified per-frame audio state (real-time + precomputed + derived)
- `VisualStyle` — contract for all visualization styles (init, update, dispose, config)
- `VisualEvents` — discrete events derived from analysis (beatPulse, onsetFlash, sectionChanged, isClimax, etc.)
- `ThemePack` — complete UI experience package (layout + aesthetic + viz defaults + assets)
- `LayoutConfig` / `WidgetPlacement` — widget positioning system
- `AestheticConfig` — colors, fonts, textures, component styles (buttons, knobs, sliders, displays, widget chrome)

## Development Phases

1. **Foundation:** Electron shell, local playback, AnalyserNode pipeline, single viz, transport controls
2. **Analysis + Visuals:** Essentia.js (manual), SQLite, multiple styles, background layers, post-processing
3. **UI System:** LayoutManager, ThemeManager, all widgets, bundled ThemePacks
4. **Spotify:** OAuth PKCE, playback control, system audio capture
5. **Polish:** Hotkeys, mini mode, crossfade, video export, scrobbling
