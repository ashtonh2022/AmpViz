# AmpViz: Implementation Planning Document

This document is the master reference for vibe-coding AmpViz with Claude Code. It defines the module architecture, class relationships, dependency boundaries, detailed requirements, and UI system design.

---

## 1. Module Architecture and Class Relationships

### 1.1 Dependency Graph (simplified)

```
                          ┌─────────────┐
                          │  AppState    │  (central state bus)
                          └──────┬──────┘
              ┌──────────────────┼──────────────────────┐
              │                  │                       │
     ┌────────▼────────┐  ┌─────▼──────┐  ┌────────────▼────────────┐
     │  PlaybackController │  │ AnalysisEngine │  │ VisualizationEngine     │
     └────────┬────────┘  └─────┬──────┘  └────────────┬────────────┘
              │                  │                       │
    ┌─────────┼──────┐     ┌────┼────┐          ┌──────┼──────────┐
    │         │      │     │    │    │          │      │          │
 AudioPlayer  │  SpotifyClient  │    │   VisualEventDetector  │          │
              │           RealtimeAnalyzer  │   LayerCompositor  PostProcessor
         CaptureBridge         EssentiaWorker
```

### 1.2 Module Definitions and What They Know

Each module listing specifies: what it does, what it imports/depends on, and what it exposes. This determines what context Claude Code needs when writing each file or group of files.

---

#### CORE STATE LAYER

**`AppState`** (`src/core/state.ts`)
- Central reactive state store (Zustand or similar)
- Holds: PlaybackState, AnalysisState, UIState, PreferencesState
- Knows about: nothing (pure data container)
- Exposes: typed state slices, subscribe/dispatch
- Claude Code context needed: just the state type definitions

**`PlaybackState`** (state slice)
```ts
{
  currentTrack: TrackMetadata | null
  queue: TrackMetadata[]
  position: number        // seconds
  duration: number
  isPlaying: boolean
  volume: number          // 0-1
  shuffle: boolean
  repeat: 'off' | 'one' | 'all'
  source: 'local' | 'spotify'
}
```

**`AnalysisState`** (state slice)
```ts
{
  currentFrame: AnalysisFrame    // updated every animation frame
  precomputed: PrecomputedAnalysis | null  // cached per track
  isAnalyzing: boolean           // true during Essentia offline pass
}
```

**`UIState`** (state slice)
```ts
{
  activeThemePack: string        // theme pack ID
  activeLayout: LayoutConfig
  activeVisualStyle: string      // style ID
  isFullscreen: boolean
  isMiniMode: boolean
  widgetStates: Record<string, WidgetState>  // per-widget open/closed/position
}
```

---

#### AUDIO LAYER

**`AudioPlayer`** (`src/audio/player.ts`)
- Plays local audio files via Web Audio API
- Manages AudioContext, creates source nodes, connects to AnalyserNode and destination
- Knows about: file system (reads audio files), AudioContext API
- Does NOT know about: UI, visualization, state store (receives commands via PlaybackController)
- Exposes: play(file), pause(), seek(t), setVolume(v), getAudioContext(), getAnalyserNode()
- Claude Code context needed: Web Audio API patterns, file loading

**`RealtimeAnalyzer`** (`src/audio/realtime-analyzer.ts`)
- Wraps AnalyserNode, extracts per-frame data every requestAnimationFrame tick
- Computes: waveform, FFT, 7-band split, RMS, spectral centroid, spectral flux, ZCR, pitch estimate
- Knows about: AnalyserNode (passed in), FFT math utilities
- Does NOT know about: file playback, Essentia, visualization, UI
- Exposes: getFrame() -> RealtimeFrame (the real-time portion of AnalysisFrame)
- Claude Code context needed: Web Audio AnalyserNode API, the frequency band definitions, spectral feature math

**`EssentiaWorker`** (`src/audio/essentia-worker.ts`)
- ⚠️ MANUAL IMPLEMENTATION. Claude Code should stub this with an interface and mock data.
- Runs Essentia.js in a Web Worker for offline track analysis
- Knows about: audio file buffer (ArrayBuffer), Essentia.js WASM API
- Exposes: analyze(buffer) -> PrecomputedAnalysis (BPM, beats, sections, key, onsets)

**`CaptureBridge`** (`src/audio/capture-bridge.ts`)
- ⚠️ MANUAL IMPLEMENTATION. Claude Code should stub this.
- IPC bridge to native audio capture module in Electron main process
- Knows about: Electron IPC
- Exposes: startCapture(), stopCapture(), onAudioData(callback)

**`AnalysisFrameBuilder`** (`src/audio/frame-builder.ts`)
- Merges RealtimeAnalyzer output with cached PrecomputedAnalysis into a complete AnalysisFrame
- Computes derived fields: isBeat, isOnset, isClimax, rhythmDensity, pitchDelta, smoothed energy
- Knows about: RealtimeFrame, PrecomputedAnalysis, current playback position
- Does NOT know about: visualization, UI
- Exposes: buildFrame(realtimeFrame, precomputed, position) -> AnalysisFrame

**`PlaybackController`** (`src/core/playback-controller.ts`)
- Unified control interface. All play/pause/skip/seek/volume commands go through here.
- Routes commands to AudioPlayer (local) or SpotifyClient (streaming)
- Updates PlaybackState in AppState
- Knows about: AudioPlayer, SpotifyClient, AppState
- Exposes: play(), pause(), skip(), prev(), seek(t), setVolume(v), loadTrack(track), setSource(source)
- Claude Code context needed: this file + AudioPlayer + SpotifyClient interfaces

---

#### VISUALIZATION LAYER

**`VisualizationEngine`** (`src/visuals/engine.ts`)
- Three.js scene manager. Creates renderer, scene, camera. Runs the render loop.
- Each tick: gets AnalysisFrame from AnalysisState, passes to EventDetector, passes events + frame to active style layers, composites, runs post-processing, renders.
- Knows about: Three.js, AnalysisFrame, VisualEventDetector, LayerCompositor, PostProcessor, active style modules
- Does NOT know about: audio nodes, playback controls, UI widgets
- Exposes: init(canvas), setStyle(styleId), addBackgroundLayer(layerId), render(), dispose()
- Claude Code context needed: Three.js scene setup, AnalysisFrame type, the VisualStyle interface

**`VisualEventDetector`** (`src/visuals/event-detector.ts`)
- Translates AnalysisFrame into discrete visual events
- Knows about: AnalysisFrame only
- Exposes: detect(frame) -> VisualEvents
```ts
VisualEvents {
  beatPulse: boolean         // true on beat frames
  beatIntensity: number      // 0-1 strength of beat
  onsetFlash: boolean        // true on onset frames
  onsetIntensity: number
  sectionChanged: boolean    // true on section boundary
  newSection: string | null
  isClimax: boolean          // sustained high energy + flux + onset density
  rhythmClass: 'sparse' | 'steady' | 'dense' | 'chaotic'
  pitchContour: 'rising' | 'falling' | 'sustained' | 'erratic' | 'none'
}
```

**`VisualStyle`** (interface, `src/visuals/styles/style.interface.ts`)
- Contract that all visualization styles implement
- Pure function of AnalysisFrame + VisualEvents. No side effects outside the provided scene/canvas.
```ts
interface VisualStyle {
  id: string
  name: string
  category: 'graph' | 'ambient' | 'particle' | 'geometric' | 'background'
  layers: number               // how many compositor layers this style uses
  init(scene: THREE.Scene, canvas?: HTMLCanvasElement): void
  update(frame: AnalysisFrame, events: VisualEvents, dt: number): void
  dispose(): void
  getConfig(): StyleConfig      // current knobs/parameters
  setConfig(config: Partial<StyleConfig>): void
}
```
- Knows about: AnalysisFrame, VisualEvents, Three.js scene (passed in), its own GLSL shaders
- Does NOT know about: Electron, DOM, audio nodes, other styles, UI

**`LayerCompositor`** (`src/visuals/compositor.ts`)
- Manages active layers from one or more styles. Handles z-order, blend modes, opacity.
- Knows about: active VisualStyle instances, Three.js renderer
- Exposes: addLayer(style, zIndex, blendMode, opacity), removeLayer(styleId), compose()

**`PostProcessor`** (`src/visuals/post-processing.ts`)
- Three.js EffectComposer chain. Applies full-screen shader effects.
- Knows about: Three.js EffectComposer, renderer, individual pass modules
- Exposes: setEffects(effectConfig[]), render(scene, camera)
- Effects: bloom, chromatic aberration, film grain, pixelation, CRT scanlines, color grading, motion blur

---

#### DATA LAYER

**`DatabaseManager`** (`src/db/index.ts`)
- SQLite connection (better-sqlite3) via Electron main process IPC
- Knows about: database file path, migration scripts
- Exposes: query(), run(), transaction wrappers

**`TrackStore`** (`src/db/tracks.ts`)
- CRUD for track metadata and cached analysis results
- Knows about: DatabaseManager
- Exposes: getTrack(id), upsertTrack(meta), getAnalysis(id), saveAnalysis(id, data), searchTracks(query)

**`LibraryScanner`** (`src/db/library-scanner.ts`)
- Walks directories, reads ID3/metadata via music-metadata, indexes into TrackStore
- Knows about: file system, music-metadata package, TrackStore
- Exposes: scan(directories), getProgress()

**`PlaylistStore`** (`src/db/playlists.ts`)
- Local playlist CRUD
- Knows about: DatabaseManager
- Exposes: getPlaylist(id), createPlaylist(name), addTrack(playlistId, trackId), etc.

---

#### INTEGRATION LAYER

**`SpotifyClient`** (`src/spotify/client.ts`)
- ⚠️ Phase 4. Claude Code can stub the interface early.
- OAuth PKCE auth, Web API calls for playback state and control
- Knows about: Electron BrowserWindow (for auth redirect), HTTP/fetch, Electron safeStorage (tokens)
- Does NOT know about: audio analysis, visualization, UI
- Exposes: auth(), getCurrentTrack(), play(), pause(), skip(), seek(), getPlaylists()

---

### 1.3 File Grouping for Claude Code Sessions

When asking Claude Code to implement a module, provide these files as context:

| Task | Files to provide |
|------|-----------------|
| AudioPlayer | `player.ts`, `playback-controller.ts` interface, `state.ts` PlaybackState type |
| RealtimeAnalyzer | `realtime-analyzer.ts`, `frame-builder.ts`, `AnalysisFrame` type, `fft-utils.ts` |
| FrameBuilder | `frame-builder.ts`, `AnalysisFrame` type, `RealtimeFrame` type, `PrecomputedAnalysis` type |
| VisualizationEngine | `engine.ts`, `event-detector.ts`, `compositor.ts`, `post-processing.ts`, `VisualStyle` interface, `AnalysisFrame` type |
| Any single VisualStyle | `style.interface.ts`, `AnalysisFrame` type, `VisualEvents` type, the specific style file, relevant GLSL shaders |
| UI Widget | the widget file, `state.ts` relevant slice, `ThemePack` type, `LayoutConfig` type |
| ThemePack system | `theme-manager.ts`, `layout-manager.ts`, `ThemePack` type, `WidgetRegistry` |

---

## 2. Detailed Requirements

### 2.1 Audio Analysis: Frequency Band Definitions

These are the exact frequency ranges for the 7-band split in RealtimeAnalyzer. Claude Code implements this.

| Band | Range (Hz) | Musical Content | FFT Bin Mapping (at 44.1kHz, FFT 2048) |
|------|-----------|----------------|----------------------------------------|
| sub | 20-60 | 808s, deep bass | bins 0-2 |
| bass | 60-250 | kick, bass guitar | bins 2-11 |
| low_mid | 250-500 | body of vocals/guitar | bins 11-23 |
| mid | 500-2000 | vocal presence, snare | bins 23-92 |
| high_mid | 2000-4000 | vocal clarity, guitar bite | bins 92-185 |
| presence | 4000-6000 | definition, edge | bins 185-278 |
| brilliance | 6000-20000 | cymbals, air, sibilance | bins 278-929 |

Each band value is the average magnitude of its bin range, normalized 0-1 against a configurable ceiling (default: -30dB floor, 0dB ceiling).

### 2.2 Spectral Feature Calculations

Claude Code implements these in `fft-utils.ts`:

**Spectral Centroid:** Weighted mean of frequencies by their magnitudes. `sum(f[i] * mag[i]) / sum(mag[i])`. Indicates brightness. Normalize to 0-1 range against the Nyquist frequency.

**Spectral Flux:** Sum of positive differences between current and previous frame's magnitude spectrum. `sum(max(0, mag[i] - prevMag[i]))`. Indicates rate of spectral change. Good onset indicator. Normalize against a rolling max.

**Zero Crossing Rate:** Count of sign changes in the time-domain waveform divided by buffer length. Indicates texture roughness (high ZCR = noisy/harsh, low ZCR = tonal/smooth).

**RMS:** `sqrt(mean(samples^2))`. Overall loudness. Convert to dB for display: `20 * log10(rms)`.

**Pitch Estimate:** Autocorrelation on the time-domain buffer. Find the lag with the highest correlation above a confidence threshold. Convert lag to frequency: `sampleRate / lag`. Return null if confidence is below threshold. This is a rough estimate suitable for driving visuals, not a production pitch detector.

### 2.3 Derived Analysis Fields

Claude Code implements these in `frame-builder.ts`:

**isBeat:** True when `beatPhase` crosses from >0.9 to <0.1 (wraps around). Requires precomputed beat positions. Falls back to onset detection if precomputed data unavailable.

**isOnset:** True when `spectralFlux` exceeds a threshold (2x the rolling average of the last 20 frames).

**isClimax:** True when all three conditions are met simultaneously for >2 seconds: energy > 0.8, spectralFlux rolling average > 0.6, onsets per second > 4. Uses a 2-second sustain timer to avoid false positives on single loud hits.

**rhythmDensity:** Onsets per second, averaged over a 2-second window. Classification: sparse (<1), steady (1-3), dense (3-6), chaotic (>6).

**pitchDelta:** Difference between current pitch estimate and the estimate from 100ms ago (6 frames at 60fps). Classification: rising (>50 Hz/s), falling (<-50 Hz/s), sustained (within +/-50 Hz/s with valid pitch), erratic (direction changes >3 times in 500ms), none (no valid pitch).

**smoothed energy:** Exponential moving average of RMS with a smoothing factor of 0.15. `smoothed = smoothed * 0.85 + rms * 0.15`.

### 2.4 Pre-computed Analysis (Essentia.js)

⚠️ **MANUAL IMPLEMENTATION.** Claude Code should create the `PrecomputedAnalysis` type and a mock/stub that returns plausible fake data for development. The actual Essentia.js WASM integration, worker thread setup, and offline analysis pipeline will be implemented manually.

```ts
interface PrecomputedAnalysis {
  bpm: number
  beats: number[]           // timestamps in seconds of each beat
  sections: Section[]       // { start: number, end: number, label: string, energy: number }
  key: string               // e.g. "C major", "F# minor"
  timeSignature: string     // e.g. "4/4", "3/4"
  onsets: number[]          // timestamps of detected onsets
  onsetStrengths: number[]  // parallel array, strength 0-1 per onset
}
```

The mock stub should generate:
- BPM: random 80-140
- Beats: evenly spaced at BPM intervals
- Sections: 4-6 sections covering the track duration, labeled verse/chorus/bridge/intro/outro
- Key: random from common keys
- Onsets: beats + some random offbeats

### 2.5 System Audio Capture

⚠️ **MANUAL IMPLEMENTATION.** Claude Code should create the `CaptureBridge` interface and a stub. The native C++ addon (WASAPI, PulseAudio) and Electron main process integration will be implemented manually.

```ts
interface CaptureBridge {
  isAvailable(): boolean
  startCapture(sampleRate: number, bufferSize: number): void
  stopCapture(): void
  onData(callback: (pcmData: Float32Array) => void): void
}
```

### 2.6 Background Visualization Requirements

These are always-on layers that run underneath the primary visualization style. They respond to specific audio features and must be subtle enough to not compete with the primary style.

**Rhythmic Rattle**
- Trigger: sub band energy > 0.4
- Effect: translate the entire scene by a small random offset (max 3px in any direction) per frame while triggered
- Intensity scaling: offset magnitude = sub_energy * 3px
- On sub band energy > 0.8 (heavy 808s): add a 1-frame chromatic aberration spike (2px RGB channel offset) in addition to the shake
- Decay: when sub drops below threshold, offset lerps back to zero over 100ms

**Geometric Shatter**
- Trigger: bass band energy > 0.6 AND isOnset
- Effect: render thin white lines (1px, 40% opacity) radiating from 2-4 random points on the screen edges toward the center, extending 10-30% of screen width
- Each trigger spawns a new set of 3-6 lines
- Lines appear instantly and fade out over 800ms (opacity lerp to 0)
- Max concurrent line sets: 5 (oldest are culled)
- Line count and extension distance scale with bass energy

**Bass Pulse**
- Trigger: continuous, driven by sub+bass energy
- Effect: radial vignette darkening. Screen edges darken proportional to combined sub+bass energy.
- Vignette radius: lerps between 0.9 (quiet, barely visible) and 0.5 (loud, pronounced darkening) based on smoothed bass energy
- Should be implemented as a post-processing pass (simple radial gradient shader multiplied over the frame)
- Smoothing: exponential moving average with factor 0.2 to avoid jittery edges

### 2.7 Post-Processing Effects

Claude Code implements these as Three.js EffectComposer passes:

| Effect | Parameters | Notes |
|--------|-----------|-------|
| Bloom | threshold (0-1), intensity (0-3), radius (0-1) | UnrealBloomPass from three/examples |
| Chromatic Aberration | offset (0-10px) | Custom shader: sample R/G/B at slightly offset UVs |
| Film Grain | intensity (0-0.5), speed | Noise overlay, animated per frame |
| Pixelation | pixel size (1-20) | Downsample + nearest neighbor |
| CRT Scanlines | line spacing, line opacity, curvature | Custom shader: darken every Nth row + barrel distortion |
| Color Grading | hue shift, saturation, brightness, contrast | Custom shader on final output |
| Motion Blur | intensity (0-1) | Accumulation buffer: blend current frame with previous at ratio |

---

## 3. UI System Design

### 3.1 The ThemePack Concept

A ThemePack is a complete experience package that defines both the visual appearance AND the layout of the application. Themes are not just color swaps. They define which widgets are visible, where they're positioned, what they look like, and can include custom widgets unique to that theme.

```ts
interface ThemePack {
  id: string
  name: string
  author: string
  version: string
  description: string

  // Layout
  layout: LayoutConfig              // widget positions, sizes, visibility
  customWidgets?: CustomWidgetDef[] // theme-specific widgets not in the base set

  // Aesthetic
  aesthetic: AestheticConfig        // colors, fonts, textures, component styles
  
  // Visualization defaults
  vizDefaults?: {
    preferredStyles: string[]       // style IDs this theme pairs well with
    postProcessing: EffectConfig[]  // default post-processing chain
    colorPalette: string[]          // hex colors for viz color system
  }

  // Assets
  assets: {
    textures: Record<string, string>    // texture name -> file path within pack
    fonts: Record<string, string>
    icons: Record<string, string>
    sounds?: Record<string, string>     // optional UI sounds (click, hover)
  }
}
```

ThemePacks are distributed as folders (or zipped folders) containing the manifest JSON and asset files. Open source, shareable, forkable.

### 3.2 LayoutConfig

```ts
interface LayoutConfig {
  // Base grid
  windowSize: { width: number, height: number }   // default window dimensions
  resizable: boolean
  
  // Widget placement
  widgets: WidgetPlacement[]
  
  // Snap behavior
  snapToGrid: number | null         // grid size in px, null = freeform
  snapToWidgets: boolean
  snapToEdges: boolean
}

interface WidgetPlacement {
  widgetId: string                  // references base widget or custom widget
  x: number                        // position (px from top-left)
  y: number
  width: number
  height: number
  visible: boolean
  locked: boolean                   // prevent drag
  zIndex: number
  config?: Record<string, any>      // widget-specific config overrides
}
```

### 3.3 AestheticConfig

```ts
interface AestheticConfig {
  // Global
  backgroundColor: string
  backgroundTexture?: string        // asset key for tiled/stretched bg texture
  borderRadius: number              // global corner radius (0 = sharp, retro)
  fontFamily: string
  fontFamilyMono: string

  // Color tokens
  colors: {
    primary: string
    secondary: string
    accent: string
    text: string
    textMuted: string
    surface: string                 // widget background
    surfaceBorder: string
    highlight: string               // selected/active state
    danger: string
  }

  // Component styles
  buttons: {
    style: 'flat' | 'raised' | 'skeuomorphic' | 'outlined' | 'custom'
    texture?: string                // asset key for button texture
    hoverEffect: 'glow' | 'brighten' | 'scale' | 'none'
    activeEffect: 'depress' | 'invert' | 'glow' | 'none'
    borderRadius: number
  }

  knobs: {
    style: 'minimal' | 'metallic' | 'wooden' | 'digital' | 'custom'
    texture?: string
    indicatorStyle: 'line' | 'dot' | 'glow'
    size: number                    // px diameter
  }

  sliders: {
    trackStyle: 'thin' | 'groove' | 'channel'
    thumbStyle: 'circle' | 'rectangle' | 'custom'
    thumbTexture?: string
    fillColor: string
  }

  displays: {
    style: 'lcd' | 'led' | 'oled' | 'crt' | 'plain'
    fontFamily?: string             // override for display text
    textColor: string
    backgroundColor: string
    scanlines: boolean
    glow: boolean
    glowColor?: string
  }

  // Widget chrome (the border/frame around each widget)
  widgetChrome: {
    borderWidth: number
    borderColor: string
    borderStyle: 'solid' | 'groove' | 'ridge' | 'double' | 'none'
    headerHeight: number            // title bar height, 0 = no title bar
    headerColor: string
    shadow: string                  // CSS box-shadow value
    texture?: string                // asset key for widget frame texture
  }
}
```

### 3.4 Base Widget Registry

These are the core widgets that every theme has access to. Themes control their visibility, position, and styling, but the functionality is built into the app.

| Widget ID | Description | Required | Resizable |
|-----------|------------|----------|-----------|
| `transport` | Play/pause, skip, prev, shuffle, repeat buttons | Yes | Width only |
| `seek-bar` | Track progress bar with scrubbing | Yes | Width only |
| `volume` | Volume control (slider or knob depending on theme aesthetic) | Yes | No |
| `track-info` | Track name, artist, album text display | Yes | Both |
| `album-art` | Album artwork image | No | Both (maintains aspect) |
| `visualizer` | Main visualization canvas (Three.js) | Yes | Both |
| `oscilloscope` | Small real-time waveform display (Canvas 2D) | No | Both |
| `spectrum` | Frequency spectrum bar display (Canvas 2D) | No | Both |
| `playlist` | Scrollable track list for current queue | No | Both |
| `library` | Browse local media by artist/album/genre/folder | No | Both |
| `equalizer` | Visual EQ bars display, optionally functional for local playback | No | Both |
| `style-picker` | Browse/preview/assign visualization styles | No | Both |
| `clock` | Current time display, styled per theme (digital/analog/text) | No | No |
| `track-timer` | Elapsed / remaining time display | No | No |
| `bpm-display` | Current BPM readout | No | No |
| `key-display` | Current musical key | No | No |
| `section-display` | Current section label (verse, chorus, etc.) | No | No |

### 3.5 Custom Theme Widgets

Themes can define additional widgets that are unique to their aesthetic. These are React components bundled with the theme pack.

Examples of what custom widgets could look like per theme:

**Retro Radio theme:**
- `vu-meter`: Animated needle VU meter responding to RMS levels (left/right or mono)
- `tuning-dial`: Large rotary dial that acts as a seek control, styled as a radio tuning dial
- `preset-buttons`: Row of physical-looking push buttons mapped to playlists or saved stations
- `band-selector`: Toggle switches styled as AM/FM/SW band selectors (maps to library categories)

**Cyberpunk theme:**
- `data-terminal`: Scrolling text readout of analysis data in a monospace terminal aesthetic (BPM, key, section, spectral features updating in real-time)
- `hex-viewer`: Raw waveform bytes displayed as hex dump, scrolling in sync with playback
- `file-tree`: Library browser styled as a CLI file tree with directory traversal
- `system-monitor`: CPU/GPU/memory usage display (actual metrics from Electron) styled as a cyberpunk system HUD
- `glitch-overlay`: Decorative widget that applies random glitch artifacts to widgets near it

**Vapor theme:**
- `mood-orb`: A floating gradient sphere that shifts color with the current analysis mood
- `lyric-scroller`: If lyrics are available, displays them with vaporwave typography and color effects
- `aesthetic-text`: Randomly displayed fullwidth unicode text snippets related to the track

```ts
interface CustomWidgetDef {
  id: string                        // must be prefixed with theme id: "retro-radio.vu-meter"
  name: string
  description: string
  defaultSize: { width: number, height: number }
  resizable: boolean | 'width' | 'height'
  component: string                 // path to React component file within theme pack
  defaultConfig?: Record<string, any>
}
```

### 3.6 Bundled ThemePacks

These are shipped with the app. Each description below defines the layout philosophy and key aesthetic decisions.

#### Classic WinAmp
- Layout: Stacked horizontal bars. Transport + track info on top, small visualizer in middle, playlist on bottom. Compact, all widgets the same width.
- Aesthetic: Pixel-art chrome, beveled borders, green/amber LCD text on dark background, tiny bitmap fonts, groove-style widget borders
- Custom widgets: none (pure classic)
- Viz defaults: oscillograph, spectral waterfall
- Window: 275x580 default, not freely resizable (snaps to classic dimensions)

#### Dark Minimal
- Layout: Large visualizer taking 80% of window. Thin transport bar at bottom. Track info overlaid on visualizer with transparency. Everything else hidden by default, accessible via a slide-out drawer.
- Aesthetic: Matte black (#0a0a0a), 1px borders, no textures, system sans-serif font, flat buttons with subtle hover glow
- Viz defaults: nebula drift, tidal gradient, ink bloom (ambient styles)
- Window: 900x600, freely resizable

#### Retro Radio
- Layout: Centered visualizer "screen" (like a radio display window) surrounded by physical controls. Volume and EQ as rotary knobs below the screen. Transport as tactile push buttons. VU meters flanking the display. Preset buttons across the bottom.
- Aesthetic: Wood panel or brushed metal background texture. Warm amber or green display glow. Skeuomorphic knobs with metallic highlights. Heavy beveled borders. Serif or art deco display font.
- Custom widgets: vu-meter, tuning-dial, preset-buttons
- Viz defaults: oscillograph (in the "display window"), spectral waterfall
- Window: 800x500, not freely resizable

#### Cyberpunk Terminal
- Layout: Left panel is a file-tree library browser. Right panel is stacked: data terminal on top (analysis readouts), small visualizer in middle, playlist as a scrollable log on bottom. Transport controls are text commands or minimal icon buttons in a status bar.
- Aesthetic: Pure black background. Neon cyan/magenta/green accent colors. Monospace font everywhere. No border radius. Scanline overlay on all displays. Glitch effects on hover. Widget borders are 1px neon with subtle glow.
- Custom widgets: data-terminal, file-tree, hex-viewer, system-monitor
- Viz defaults: wireframe terrain (green/cyan palette), pulse train
- Window: 1100x700, freely resizable

#### Vapor
- Layout: Visualizer fills entire window as background. All other widgets float on top with heavy transparency. Widgets have rounded corners and frosted glass effect. Track info is large and centered. Transport is minimal, bottom-center.
- Aesthetic: Pastel pink/purple/teal gradient backgrounds. Frosted glass widget surfaces (backdrop-filter blur). Rounded everything. Display font is a retro-futuristic serif. Soft shadows. No hard edges.
- Custom widgets: mood-orb, aesthetic-text
- Viz defaults: tidal gradient, nebula drift (with vapor color palette)
- Window: 1000x700, freely resizable

### 3.7 Modular Tile System Implementation

The layout engine is a React-based widget container system. Each widget is an absolutely positioned div within a main container. The layout engine handles:

**Positioning:** Widgets are positioned via CSS `position: absolute` with `top`, `left`, `width`, `height` from their WidgetPlacement config. The container div fills the Electron window.

**Drag and drop:** React-dnd or a lightweight custom implementation. Widgets get a drag handle (the header/title bar area defined by the theme). On drag, the widget follows the cursor. On drop, position snaps to grid/edge/widget as configured.

**Resize:** Resize handles on widget edges/corners (only for resizable widgets). Minimum size constraints per widget type.

**Z-ordering:** zIndex from WidgetPlacement. Click-to-front behavior (clicked widget moves to highest zIndex).

**Widget communication:** Widgets don't talk to each other directly. They read from AppState and dispatch commands to controllers. A widget never imports another widget.

**Pop-out windows:** Any widget can be popped out into a separate Electron BrowserWindow. The widget component renders identically; only the container changes. Useful for putting the visualizer on a second monitor.

**Implementation approach for Claude Code:**
- `LayoutManager` component: the container that reads LayoutConfig and renders widget shells
- `WidgetShell` component: the draggable/resizable wrapper. Applies chrome styling from AestheticConfig.widgetChrome. Contains the actual widget component as children.
- Each base widget is a standalone React component that receives its slice of AppState via Zustand selectors
- Theme-specific styling applied via CSS custom properties set by ThemeManager at the container level

### 3.8 Theme Application Mechanics

**ThemeManager** (`src/ui/theme-manager.ts`)
- Loads a ThemePack from disk (or bundled assets)
- Sets CSS custom properties on the root element for all color/font/border tokens
- Loads and caches texture/font/icon assets
- Registers custom widgets from the theme pack into the widget registry
- Applies LayoutConfig by updating UIState
- Exposes: loadTheme(themeId), getCurrentTheme(), getAvailableThemes(), exportTheme(), importTheme(path)

**CSS Variable Approach:**
```css
:root {
  --ampviz-bg: #0a0a0a;
  --ampviz-surface: #1a1a1a;
  --ampviz-primary: #00ff88;
  --ampviz-text: #ffffff;
  --ampviz-border-radius: 0px;
  --ampviz-font: 'Courier New', monospace;
  /* ... all AestheticConfig tokens mapped to CSS vars */
}
```

Widgets use these variables exclusively for styling. No hardcoded colors or fonts in widget components. This means a theme swap is instant: update the CSS variables and re-render the layout.

**Texture/Asset Application:**
Textures are applied as CSS `background-image` on widget shells, buttons, knobs, etc. The theme pack includes the image files and the AestheticConfig references them by asset key. ThemeManager resolves asset keys to actual file URLs.

---

## 4. TODO Checklist

### Phase 1: Foundation

- [ ] Electron shell: main process, preload, basic window
- [ ] Define all TypeScript interfaces: AnalysisFrame, PrecomputedAnalysis, VisualEvents, PlaybackState, AnalysisState, UIState, ThemePack, LayoutConfig, AestheticConfig, VisualStyle, WidgetPlacement
- [ ] AppState store (Zustand) with all state slices
- [ ] AudioPlayer: local file playback via Web Audio API
- [ ] RealtimeAnalyzer: AnalyserNode wrapper, 7-band split, spectral features
- [ ] fft-utils: band splitting, spectral centroid, spectral flux, ZCR, pitch estimate
- [ ] AnalysisFrameBuilder: merge realtime + precomputed, compute derived fields
- [ ] EssentiaWorker stub: interface + mock data generator
- [ ] CaptureBridge stub: interface + no-op implementation
- [ ] PlaybackController: unified control API routing to AudioPlayer
- [ ] Single visualization style (oscillograph or wireframe terrain)
- [ ] VisualizationEngine: Three.js scene setup, render loop consuming AnalysisFrame
- [ ] VisualEventDetector: AnalysisFrame -> VisualEvents translation
- [ ] Basic React UI: transport controls, track info, visualizer canvas, file picker
- [ ] Basic file drag-and-drop support for adding audio files

### Phase 2: Analysis + Visuals

- [ ] ⚠️ MANUAL: Essentia.js WASM integration in Web Worker
- [ ] ⚠️ MANUAL: SQLite setup in Electron main process, IPC bridge
- [ ] TrackStore: track metadata and analysis cache operations
- [ ] LibraryScanner: directory walking, ID3 tag extraction, indexing
- [ ] PlaylistStore: local playlist CRUD
- [ ] Library browser widget
- [ ] Playlist widget
- [ ] Implement 2-3 styles per category (see visualization style list in AMPVIZ.md)
- [ ] Background layers: rhythmic rattle, geometric shatter, bass pulse
- [ ] PostProcessor: EffectComposer with bloom, chromatic aberration, CRT, film grain, pixelation, color grading, motion blur
- [ ] LayerCompositor: multi-layer rendering with blend modes
- [ ] Style selection system (random, pinned, per-playlist)

### Phase 3: UI System

- [ ] LayoutManager: absolute positioning, drag-and-drop, resize, snap, z-order
- [ ] WidgetShell: draggable/resizable wrapper with theme chrome
- [ ] ThemeManager: load theme, apply CSS variables, resolve assets
- [ ] All base widgets built as standalone React components
- [ ] ThemePack file format: JSON manifest + asset folder structure
- [ ] Bundled theme: Dark Minimal
- [ ] Bundled theme: Classic WinAmp
- [ ] Bundled theme: Retro Radio (with custom widgets: VU meter, tuning dial, presets)
- [ ] Bundled theme: Cyberpunk Terminal (with custom widgets: data terminal, file tree)
- [ ] Bundled theme: Vapor (with custom widgets: mood orb)
- [ ] Theme import/export
- [ ] Widget pop-out to separate Electron windows
- [ ] Oscilloscope widget (Canvas 2D waveform)
- [ ] Spectrum widget (Canvas 2D frequency bars)
- [ ] Clock, BPM display, key display, section display widgets
- [ ] Equalizer widget (visual + optionally functional via Web Audio BiquadFilters)
- [ ] Style picker widget

### Phase 4: Spotify + System Capture

- [ ] SpotifyClient: OAuth PKCE flow via Electron BrowserWindow
- [ ] Spotify playback state reading + transport controls
- [ ] Spotify playlist access
- [ ] ⚠️ MANUAL: WASAPI loopback capture (Windows native addon)
- [ ] ⚠️ MANUAL: PulseAudio monitor capture (Linux native addon)
- [ ] CaptureBridge: connect native capture to RealtimeAnalyzer pipeline
- [ ] Latency offset configuration for system capture

### Phase 5: Polish

- [ ] Keyboard shortcuts + global hotkeys (Electron globalShortcut)
- [ ] Mini mode / always-on-top
- [ ] Crossfade for local playback
- [ ] Audio normalization (ReplayGain)
- [ ] Sleep timer
- [ ] Visualizer video recording (MediaRecorder API)
- [ ] Last.fm / ListenBrainz scrobbling
- [ ] Album art color palette extraction for visualization color system

### Stretch

- [ ] Plugin API for community visualization styles
- [ ] Community theme/style gallery (future, requires backend)
- [ ] macOS system audio capture documentation + guided setup
- [ ] Songsterr / MusicXML tab data parser
- [ ] Mobile companion app via WebSocket

---

## 5. Notes for Claude Code Sessions

1. Always provide the relevant TypeScript interfaces when asking Claude Code to implement a module. The type definitions ARE the contract.

2. Items marked ⚠️ MANUAL should only be stubbed by Claude Code. Create the interface, create a mock implementation that returns plausible fake data, and move on. The actual implementation involves WASM, native C++ addons, or complex third-party library integration that needs hands-on work.

3. Visualization styles should be implemented one at a time. Each style is a self-contained module. Provide: the VisualStyle interface, the AnalysisFrame type, the VisualEvents type, and a description of what the style should do. Do not provide other style implementations as context (they'll just confuse things).

4. UI widgets are also self-contained. Each widget reads from AppState and dispatches to controllers. Provide: the relevant state slice type, the controller interface it calls, and the AestheticConfig/ThemePack types for styling.

5. ThemePacks are data, not code (except for custom widgets). The JSON structure can be authored by hand or generated. Claude Code builds the engine that consumes ThemePacks, not the packs themselves (though it can generate the bundled defaults).

6. Post-processing effects are GLSL shaders. Provide Three.js EffectComposer patterns and the specific effect description. One effect per Claude Code session is a good pace.
