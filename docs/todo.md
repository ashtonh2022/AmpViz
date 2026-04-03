# Implementation Phases

> **Status (2026-04-02):** Phase 0 is functionally complete — local audio plays, real-time analysis runs, wireframe terrain reacts to audio. Remaining Phase 0 items are visual polish (vertex smoothing, beat impulse tuning) and minor fixes (track duration, error handling). All feature specs and architectural docs are written. The next major work is writing the remaining design specs listed in the [Documentation Gaps](#documentation-gaps) section, then beginning Phase 1 implementation.

## Phase 0: Prototype (complete)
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
- [ ] Hierarchical structural analysis (section segmentation + labeling, see `structural-analysis.md`)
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
- [ ] Song trimming: Start Here / End Here buttons, measure-list model, confirmation flow (see `trim-feature.md`)
- [ ] Trim auto-snap: snap to measure boundaries using analysis, auto-fade from section context
- [ ] Trim nudge: small (1 measure) and big (sub-phrase boundary) structure-snapped adjustments
- [ ] Trim as named filters: multiple trims per song-context, dropdown switcher, active filter indicator
- [ ] Trim storage: per-playlist/album/favorites with confirmation screen apply options (current/global/picker)
- [ ] Trim data sync: joint read/write location for desktop + mobile, synced on app start
- [ ] Inter-song crossfade integration with trim boundaries
- [ ] Highlight clip playback modes: play once, x times, duration, loop until skip
- [ ] Album remix: quick-tap reorder with trim preservation, named remix filters
- [ ] TikTok sound import: add short audio clips to library

## Stretch
- [ ] Plugin API for community styles
- [ ] Community theme/style gallery
- [ ] macOS audio capture docs + guided setup
- [ ] Tab data: parser (Songsterr/MusicXML), traditional tab renderer, Guitar Hero-style note visualizer (notes travel toward hit boundary, burst on contact), theme-editable display style
- [ ] Style transition crossfade (dual render + alpha blend, see DD-08)
- [ ] Theme designer: canvas ratio/orientation presets (mobile and desktop)
- [ ] Mobile app: basic player with trim support, on-device/cloud/streamed playback
- [ ] Mobile theme store: publish/browse layouts designed in AmpViz desktop

---

# Documentation Gaps

Features that need deeper design docs before implementation. Grouped by phase.

## Phase 1

| Feature | Current State | Needs |
|---------|---------------|-------|
| Shuffle / repeat | One-liner in todo | State machine: mode transitions (off → repeat-all → repeat-one → off, shuffle toggle), shuffle algorithm (Fisher-Yates vs queue-based), interaction with playlist/album context, persistence |
| Additional viz styles | "2-3 more styles" | Per-style design briefs: which AnalysisFrame fields drive which visual parameters, color mapping, beat response, idle behavior. Enough detail that each style is a self-contained task. |

## Phase 2

| Feature | Current State | Needs |
|---------|---------------|-------|
| TrackStore | Interface in `src/types/`, one-liner in `graph/Data Layer.md` | Full spec: what metadata is cached (ID3 subset, analysis results, user tags), cache invalidation (file hash? mtime?), schema for SQLite tables, query patterns |
| LibraryScanner | Interface defined, brief mention | Spec: directory walking strategy (depth limit? symlinks?), ignore patterns (.git, node_modules, etc.), supported formats list, incremental re-scan behavior, progress reporting |
| PlaylistStore | Interface defined, brief mention | Spec: CRUD operations, ordering (manual drag, sort-by), undo/redo for reorder, smart playlists (auto-filter rules?), import/export format |
| Library browser widget | Listed in ui-system.md | Interaction model: tree vs flat view, search/filter, metadata columns, sort, drag-to-playlist, context menu actions, lazy loading for large libraries |
| Playlist widget | Listed in ui-system.md | Interaction model: drag-drop reorder, multi-select, context menu (remove, move to, trim, info), now-playing indicator, search within playlist |
| Style selection system | "random, pinned, per-playlist" | Algorithm: weighted random (by what? genre? energy?), pinning storage, per-playlist assignment UI, section-reactive style switching logic, transition timing |
| ID3 tag reading | Deferred from Phase 0 | Spec: which tags to read (title, artist, album, year, genre, track#, album art, replay gain), parsing library choice, fallback behavior for missing/corrupt tags, embedded art extraction |
| PostProcessor effects | Listed but no per-effect spec | Per-effect briefs: uniform names, parameter ranges, default values, interaction with style categories, performance budget |

## Phase 3

| Feature | Current State | Needs |
|---------|---------------|-------|
| Widget pop-out | DD-04 decision exists | Implementation spec: Electron BrowserWindow management, state sync between main window and pop-out, resize behavior, close/re-dock, multi-monitor positioning |
| ThemePack format | "JSON manifest + asset folder" | Full format spec: manifest schema, asset resolution paths, required vs optional fields, versioning, backwards compatibility |
| Small display widgets (BPM, key, section, clock) | Listed in registry | Per-widget briefs: data source, update frequency, display format options, edge cases (unknown key, no BPM detected, section label too long) |
| CustomWidgetDef loading | Interface exists in `src/types/ui.ts` | Spec: component path resolution, sandboxing/security, prop validation, error boundaries, hot-reload in dev |
| Equalizer widget | DD-05 decision exists | Spec: band count/frequencies, gain range, preset management, bypass toggle, how EQ nodes integrate with AudioPlayer pipeline |

## Phase 4

| Feature | Current State | Needs |
|---------|---------------|-------|
| IPlaybackIntegration registration | Interface defined | Plugin lifecycle: discovery, registration, config loading, auth flow per integration, state machine for connection status, error/retry |
| Spotify integration | One-liner | Spec: OAuth PKCE flow in Electron, token storage/refresh, API endpoints used, rate limiting, playlist sync strategy, handling of premium-only features |
| Cider integration | One-liner | Spec: WebSocket vs REST discovery, port detection, reconnection strategy, supported Cider versions, feature parity with Spotify integration |
| System audio capture (WASAPI/PulseAudio) | Stub-only | Per-platform spec: buffer format/size, device enumeration, error handling, sample rate negotiation, fallback if capture unavailable |
| Latency offset | Mentioned in prefs | Spec: calibration UI/workflow, storage, per-integration offset vs global, reasonable default range |

## Phase 5

| Feature | Current State | Needs |
|---------|---------------|-------|
| Keyboard shortcuts | One-liner | Keybinding map: default shortcuts for all actions, conflict resolution with OS/Electron, customization UI, global hotkeys (media keys, system-wide) |
| Mini mode | One-liner | Spec: window dimensions, which widgets shown, always-on-top behavior, enter/exit transitions, restore previous layout on exit |
| Crossfade | One-liner + DD-08 | Spec: dual AudioBuffer overlap, fade curve (linear/equal-power/S-curve), duration config, interaction with trim boundaries, gapless vs crossfade toggle |
| Audio normalization | One-liner | Spec: ReplayGain tag reading vs on-the-fly calculation, track gain vs album gain, target loudness (dB), clipping prevention |
| Sleep timer | One-liner | Spec: time selection UI, fade-out before stop, behavior on track boundary, resume behavior |
| Video recording | One-liner | Spec: capture source (canvas only vs canvas+UI), resolution/framerate options, codec (WebM/MP4), output location, audio inclusion |
| Scrobbling | One-liner | Spec: Last.fm + ListenBrainz auth flows, scrobble threshold (50% or 4min), offline queue, duplicate prevention, integration with external playback sources |
| Album art palette | One-liner | Spec: extraction algorithm (k-means? median-cut?), number of colors, integration with color system/ThemeManager, fallback palette |

## Stretch

| Feature | Current State | Needs |
|---------|---------------|-------|
| Plugin API | One-liner | Spec: API surface (which hooks/events), sandboxing model, distribution format, versioning, community submission process |
| Cloud backend & sync | Not started | Architecture decision: cloud DB + API for multi-device sync (trims, playlists, preferences) and theme store. SQLite remains the local replica on each device. Needs: auth system, sync protocol (conflict resolution, offline-first), hosting/infra choice, API design. Prerequisite for theme sharing and mobile sync. |
| Theme/style gallery | One-liner | Spec: backend/hosting, metadata schema, preview generation, rating/sorting, moderation, update mechanism. Depends on cloud backend. |
| Tab data | One-liner | Spec: source selection (Songsterr API? MusicXML files? user-provided?), parser design, traditional renderer layout, Guitar Hero renderer (note speed, hit detection, scoring?), sync with audio |
| Theme designer | One-liner in trim-feature.md | Spec: UI layout for the designer window, device presets (dimensions), landscape/portrait/both, preview mode, export to ThemePack, publish workflow |
| Mobile app | Outlined in trim-feature.md | Architecture decision: native (React Native? Swift/Kotlin?) vs web (PWA? Capacitor?), sync protocol with desktop, storage backend, streaming endpoint design, platform-specific UX |

