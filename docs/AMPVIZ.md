# AmpViz

A WinAmp-inspired desktop music visualizer and player with deep audio-reactive visuals, extensive customization, and support for streaming services and local media libraries.

## Tech Stack

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| App Shell | Electron | Full Node.js backend, Chromium renderer (WebGL/Web Audio), cross-platform |
| 3D Rendering | Three.js + Custom GLSL | Scene graph, particles, geometry, shader-driven effects |
| 2D Overlays | HTML5 Canvas 2D | Waveform displays, oscillograph lines, HUD |
| Post-Processing | Three.js EffectComposer | Bloom, chromatic aberration, CRT filter, motion blur |
| Audio Analysis | Essentia.js (WASM) | BPM, beats, key, chords, onsets, mood/genre classification |
| Supplemental Metadata | SoundNet API, ListenBrainz | Quick track metadata lookup, recommendations |
| Database | SQLite (better-sqlite3) | Track analysis cache, local playlists |
| Auth/Tokens | Electron safeStorage | Encrypted credential storage |

## Audio Pipeline

### Sources

- **Local files:** Web Audio API `AudioContext` + `AnalyserNode` (direct PCM access, no capture needed)
- **Spotify/external:** OS-level system audio capture routed into `AnalyserNode`
  - Windows: WASAPI Loopback (native addon)
  - Linux: PulseAudio monitor / PipeWire
  - macOS: Virtual audio device (BlackHole/Soundflower required)

### Unified AnalysisFrame

Every frame (~16ms at 60fps), both real-time and pre-computed data merge into a single state object:

- **Real-time:** waveform, FFT spectrum, 7-band frequency split (sub through brilliance), RMS, spectral centroid, spectral flux, zero-crossing rate, pitch estimate
- **Pre-computed (Essentia.js, cached per track):** BPM, beat positions, beat phase, current section (verse/chorus/bridge/etc.), key, time signature, onset strength
- **Derived:** `isBeat`, `isOnset`, `isClimax`, `rhythmDensity`, `pitchDelta`, smoothed `energy`

## Visualization System

### Rendering Pipeline

```
[AnalysisFrame] → [Visual Event Detector] → [Layer Compositor] → [Post-Processing] → [Screen]
```

Styles are composable layer stacks with z-order, blend modes, and opacity. The event detector translates analysis into discrete visual events (beat pulse, onset flash, section transition, climax detection).

### Style Categories

**Graph-Plot:** Oscillograph Sweep, Spectral Waterfall, Beat Staircase, Pulse Train
**Ambient/Gradient:** Tidal Gradient, Nebula Drift, Ink Bloom
**Particle/Explosion:** Eruption Field, Shatter Burst, Streak Swarm
**Geometric:** Ping-Pong Grid, Kaleidoscope, Wireframe Terrain
**Background (always-on):** Rhythmic Rattle, Geometric Shatter, Bass Pulse

### Audio-to-Visual Mapping (High-Level)

| Audio Property | Visual Response |
|---------------|----------------|
| Low freq | Large shapes, slow movement, deep colors, screen shake |
| High freq | Fine shapes, fast movement, bright accents, shimmer |
| Smooth timbre | Rounded shapes, soft edges, blur |
| Harsh timbre | Angular shapes, sharp edges, noise |
| Beat hit | Impulse: flash, burst, expansion |
| Section change | Palette shift, style morph/swap |
| Climax | Max intensity across all parameters |

> **TODO:** Detailed spec needed for exact frequency breakpoints, mapping functions, intensity thresholds, background layer interaction rules, and conflict resolution.

### Style Selection

Random (default, genre-weighted), playlist-assigned, genre-mapped, section-reactive, manual pin, or style queue.

### Color System

Mood presets, album art palette extraction, custom/per-playlist palettes, adaptive brightness scaling.

## UI/UX

### Widgets

Transport Controls, Track Info, Visualizer Canvas, Playlist, Library Browser, Equalizer, Style Picker, Mini Mode (always-on-top).

### Layout & Theming

- Drag-and-drop widget positioning with snap alignment
- Save/load/export custom layouts; widgets can pop out to separate windows
- Bundled themes: Classic WinAmp, Dark Minimal, Retro CRT, Vapor, Paper, Terminal
- Custom themes via JSON (background, accent, text, borders, font, buttons)

## Spotify Integration

OAuth 2.0 PKCE via Electron `BrowserWindow`. Reads playback state, controls playback, accesses playlists/library. Audio analysis handled via system capture + Essentia.js (Spotify's Audio Analysis/Features endpoints are deprecated).

## Architecture Principles

1. **State ownership in a core layer**, not the UI. React is a consumer, not the owner.
2. **Visualization styles are pure functions of AnalysisFrame.** No Electron/DOM/audio node access.
3. **Control surface is an internal API.** UI, WebSocket, CLI all call the same interface.
4. **Analysis pipeline is audio-source-agnostic.** Receives PCM + metadata, outputs unified frames.
5. **All structured data is JSON-serializable.** Enables future mobile companion over WebSocket.

## Project Structure

```
ampviz/
  electron/          # Main process, preload, native audio capture modules
  src/
    app/             # React UI (components, layouts, themes)
    audio/           # Analyzer, real-time pipeline, Essentia worker, player, capture bridge
    visuals/         # Three.js engine, event detector, post-processing, styles/, shaders/
    spotify/         # Auth, API client, playback control
    db/              # SQLite connection, migrations, track/playlist storage
    utils/           # Color math, interpolation, FFT utilities
  native/            # C++ addons (audio capture)
  assets/            # Skins, fonts
```

## Development Phases

| Phase | Scope |
|-------|-------|
| 1. Foundation | Electron shell, local file playback, AnalyserNode pipeline, single hardcoded viz, transport controls |
| 2. Analysis Engine | Essentia.js offline analysis, SQLite caching, unified AnalysisFrame, beat-synced events |
| 3. Visual Variety | 3-4 styles per category, random selection, post-processing pipeline, background layers |
| 4. Spotify | OAuth flow, playback state/control, system audio capture (Windows/Linux), SoundNet API |
| 5. Customization | Layout system, theme engine, style assignment, palette editor, save/load/export |
| 6. Polish | Hotkeys, mini mode, crossfade, normalization, sleep timer, video export, scrobbling |
| 7. Stretch | Plugin API for community styles, community skin/style gallery, macOS capture docs, tab data parser, mobile companion |

## Build & Distribution

electron-builder targeting .exe/.zip (Windows), .AppImage/.deb/.rpm (Linux), .dmg (macOS). Auto-update via electron-updater, releases on GitHub.

## Open Questions

- **Tab data sources:** Legal API-accessible guitar tab / MusicXML databases for pitch timeline extraction?
- **Essentia.js perf:** Benchmark offline analysis blocking time vs. background queue with loading indicator.
- **Capture latency:** WASAPI/PulseAudio loopback introduces ~20-50ms delay. Configurable offset needed?
- **Style transitions:** Hard cut, crossfade (dual render + blend), or parameter interpolation on section boundaries?
