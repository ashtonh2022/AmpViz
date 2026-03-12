# Implementation Phases

## Phase 0: Prototype (current goal)
Get a working app that plays local audio, analyzes it in real-time, and shows reactive visuals.

### Audio
- [ ] Electron shell: main process, preload, basic window
- [ ] AudioPlayer: local file playback via Web Audio API
- [ ] RealtimeAnalyzer: AnalyserNode wrapper, 7-band split, spectral features
- [ ] fft-utils: band splitting, spectral centroid, spectral flux, ZCR, pitch estimate
- [ ] Audio-reactive mock: derive beats from spectral flux, estimate BPM from onset intervals (see DD-07)
- [ ] AnalysisFrameBuilder: merge realtime + mock precomputed, compute derived fields
- [ ] PlaybackController: unified control API routing to AudioPlayer

### Visualization
- [ ] VisualizationEngine: Three.js scene, render loop consuming AnalysisFrame
- [ ] VisualEventDetector: AnalysisFrame -> VisualEvents
- [ ] One basic visualization style (wireframe terrain or particle style — something that shows off beat/frequency reactivity)

### UI
- [ ] AppState store (Zustand) with PlaybackState, AnalysisState, UIState slices
- [ ] Basic React UI: transport controls, track info, visualizer canvas
- [ ] File picker and drag-and-drop for loading audio
- [ ] Oscilloscope widget (waveform display, freely resizable)
- [ ] Frequency bars widget (spectrum display, freely resizable)
- [ ] Clean, usable layout — not final "Classic" theme, but something presentable

### Stubs
- [ ] EssentiaWorker stub: interface + no-op (audio-reactive mock replaces its role for now)
- [ ] CaptureBridge stub: interface + no-op

## Phase 1: Foundation
- [ ] All TypeScript interfaces finalized (see `interfaces.md`)
- [ ] Full AnalysisFrame with all derived fields
- [ ] VisualEventDetector: full event translation
- [ ] Additional visualization styles
- [ ] Volume control, shuffle, repeat
- [ ] Seek bar with scrubbing

## Phase 2: Analysis + Visuals
- [ ] MANUAL: Essentia.js WASM integration in Web Worker
- [ ] MANUAL: SQLite setup in Electron main process, IPC bridge
- [ ] TrackStore: track metadata and analysis cache
- [ ] LibraryScanner: directory walking, ID3 tags, indexing
- [ ] PlaylistStore: local playlist CRUD
- [ ] Library browser widget
- [ ] Playlist widget
- [ ] 2-3 styles per category
- [ ] Background layers: rhythmic rattle, geometric shatter, bass pulse
- [ ] PostProcessor: bloom, chromatic aberration, CRT, film grain, pixelation, color grading, motion blur
- [ ] LayerCompositor: multi-layer rendering with blend modes
- [ ] Style selection system (random, pinned, per-playlist)

## Phase 3: UI System
- [ ] LayoutManager: absolute positioning, drag-and-drop, resize, snap, z-order
- [ ] WidgetShell: draggable/resizable wrapper with theme chrome
- [ ] ThemeManager: load theme, apply CSS variables, resolve assets
- [ ] All base widgets as standalone React components
- [ ] ThemePack file format: JSON manifest + asset folder
- [ ] Bundled themes (per DD-03 decision)
- [ ] Theme import/export
- [ ] Widget pop-out to separate Electron windows (per DD-04 decision)
- [ ] Oscilloscope, spectrum, clock, BPM, key, section widgets
- [ ] Equalizer widget (per DD-05 decision)
- [ ] Style picker widget

## Phase 4: Integrations + System Capture
- [ ] IPlaybackIntegration plugin interface and registration system
- [ ] Spotify integration: OAuth PKCE, playback state/control, playlist access
- [ ] Cider integration: local WebSocket/REST API, playback state/control, library access
- [ ] MANUAL: WASAPI loopback capture (Windows native addon)
- [ ] MANUAL: PulseAudio monitor capture (Linux native addon)
- [ ] CaptureBridge: connect native capture to pipeline
- [ ] Latency offset configuration

## Phase 5: Polish
- [ ] Keyboard shortcuts + global hotkeys
- [ ] Mini mode / always-on-top
- [ ] Crossfade for local playback
- [ ] Audio normalization (ReplayGain)
- [ ] Sleep timer
- [ ] Video recording (MediaRecorder API)
- [ ] Last.fm / ListenBrainz scrobbling
- [ ] Album art color palette extraction

## Stretch
- [ ] Plugin API for community styles
- [ ] Community theme/style gallery
- [ ] macOS audio capture docs + guided setup
- [ ] Tab data: parser (Songsterr/MusicXML), traditional tab renderer, Guitar Hero-style note visualizer (notes travel toward hit boundary, burst on contact), theme-editable display style
- [ ] Style transition crossfade (dual render + alpha blend, see DD-08)
- [ ] Mobile companion via WebSocket
