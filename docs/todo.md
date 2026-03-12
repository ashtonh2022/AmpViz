# Implementation Phases

## Phase 0: Prototype (current goal)
Get a working app that plays local audio, analyzes it in real-time, and shows reactive visuals.

### Audio
- [x] Electron shell: main process, preload, basic window
- [x] AudioPlayer: local file playback via Web Audio API
- [x] RealtimeAnalyzer: AnalyserNode wrapper, 7-band split, spectral features
- [x] fft-utils: band splitting, spectral centroid, spectral flux, ZCR, pitch estimate
- [x] Audio-reactive mock: derive beats from spectral flux, estimate BPM from onset intervals
- [x] AnalysisFrameBuilder: merge realtime + mock precomputed, compute derived fields
- [x] PlaybackController: unified control API routing to AudioPlayer

### Visualization
- [x] VisualizationEngine: Three.js scene, render loop consuming AnalysisFrame
- [x] VisualEventDetector: AnalysisFrame -> VisualEvents
- [x] One basic visualization style (wireframe terrain)
- [ ] Tune wireframe terrain: smoothing, better frequency-to-height mapping, beat response

### UI
- [x] AppState store (Zustand) with PlaybackState, AnalysisState, UIState slices
- [x] Basic React UI: transport controls, track info, visualizer canvas
- [x] File picker and drag-and-drop for loading audio
- [x] Oscilloscope widget (waveform display)
- [x] Frequency bars widget (spectrum display)
- [ ] Clean, usable layout — polish spacing, sizing, responsiveness

### Stubs
- [x] EssentiaWorker stub: interface + no-op
- [x] CaptureBridge stub: interface + no-op

### Infrastructure
- [x] Custom ampviz:// protocol for local file access in renderer
- [x] File dialog IPC (main process)

### Remaining for Phase 0
- [ ] Visual quality pass: smooth vertex heights (EMA/lerp), use spectralCentroid/ZCR/pitchContour to drive distinct visual parameters, improve beat impulse feel
- [ ] Track duration: read from decoded AudioBuffer and update store
- [ ] Error handling for file load failures / unsupported formats
- [ ] ID3 tag reading for track metadata (or defer to Phase 2 with LibraryScanner)

## Phase 1: Foundation
- [x] All TypeScript interfaces finalized (see `interfaces.md`)
- [x] Full AnalysisFrame with all derived fields
- [x] VisualEventDetector: full event translation
- [ ] Additional visualization styles (2-3 more styles to prove the style system works)
- [x] Volume control
- [ ] Shuffle, repeat
- [x] Seek bar with scrubbing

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
