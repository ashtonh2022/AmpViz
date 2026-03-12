# AmpViz

A WinAmp-inspired desktop music visualizer and player with deep audio-reactive visuals, extensive customization, and support for streaming services and local media libraries.

## Audio Pipeline

### Sources
- **Local files:** Web Audio API AudioContext + AnalyserNode (direct PCM access) 
- **Spotify/external:** OS-level system audio capture routed into AnalyserNode
  - Windows: WASAPI Loopback (native addon)
  - Linux: PulseAudio monitor / PipeWire
  - macOS: Virtual audio device (BlackHole/Soundflower required)

### Unified AnalysisFrame
Every frame (~16ms at 60fps), real-time and pre-computed data merge into a single state object:
- **Real-time:** waveform, FFT spectrum, 7-band frequency split (sub through brilliance), RMS, spectral centroid, spectral flux, zero-crossing rate, pitch estimate 
- **Pre-computed (Essentia.js, cached per track):** BPM, beat positions, beat phase, current section, key, time signature, onset strength 
- **Derived:** isBeat, isOnset, isClimax, rhythmDensity, pitchDelta, smoothed energy 

## Visualization System

### Rendering Pipeline
```
[AnalysisFrame] -> [Visual Event Detector] -> [Layer Compositor] -> [Post-Processing] -> [Screen] 
```

Styles are composable layer stacks with z-order, blend modes, and opacity. The event detector translates analysis into discrete visual events (beat pulse, onset flash, section transition, climax detection). 

### Style Categories
- **Graph-Plot:** Oscillograph Sweep, Spectral Waterfall, Beat Staircase, Pulse Train 
- **Ambient/Gradient:** Tidal Gradient, Nebula Drift, Ink Bloom 
- **Particle/Explosion:** Eruption Field, Shatter Burst, Streak Swarm 
- **Geometric:** Ping-Pong Grid, Kaleidoscope, Wireframe Terrain 
- **Background (always-on):** Rhythmic Rattle, Geometric Shatter, Bass Pulse 

### Audio-to-Visual Mapping

| Audio Property | Visual Response |
|---------------|----------------|
| Low freq | Large shapes, slow movement, deep colors, screen shake |
| High freq | Fine shapes, fast movement, bright accents, shimmer |
| Smooth timbre | Rounded shapes, soft edges, blur |
| Harsh timbre | Angular shapes, sharp edges, noise |
| Beat hit | Impulse: flash, burst, expansion |
| Section change | Palette shift, style morph/swap |
| Climax | Max intensity across all parameters |

### Style Selection
Random (default, genre-weighted), playlist-assigned, genre-mapped, section-reactive, manual pin, or style queue.

### Color System
Mood presets, album art palette extraction, custom/per-playlist palettes, adaptive brightness scaling.

## UI/UX

### Widgets
Transport Controls, Track Info, Visualizer Canvas, Playlist, Library Browser, Equalizer, Style Picker, Mini Mode (always-on-top), Oscilloscope, Spectrum, Clock, BPM/Key/Section displays.

### Layout Modes
- **Companion:** Runs alongside Spotify/Cider/etc. Focuses on visualization and analysis. Transport optional.
- **Standalone:** Full music player with library, playlists, transport, seek, volume.

### Layout & Theming
- Drag-and-drop widget positioning with snap alignment
- Save/load/export custom layouts; widgets can pop out to separate windows
- ThemePacks define complete experiences: layout + aesthetic + viz defaults + assets
- Layouts can target companion mode, standalone mode, or offer presets for both

## Playback Integrations

Audio from all external sources comes through system audio capture. Playback control integrations are modular — each is an optional plugin that implements a common interface.

**Built-in integrations:**
- **Spotify:** OAuth 2.0 PKCE via Electron BrowserWindow. Reads playback state, controls playback, accesses playlists/library.
- **Cider (Apple Music):** Connects to Cider's local WebSocket/REST API. Reads playback state, controls playback, accesses library. No auth required (local connection).

**Plugin architecture:** Third-party playback integrations (e.g., MusicKit JS for native Apple Music, Tidal, YouTube Music) can be added as modules implementing the same IPlaybackIntegration interface. Users provide their own auth/API credentials where required.

## Build & Distribution
electron-builder targeting .exe/.zip (Windows), .AppImage/.deb/.rpm (Linux), .dmg (macOS). Auto-update via electron-updater, releases on GitHub.

## Resolved Questions

**Essentia.js performance:** Users can download pre-computed analyses per track. For tracks without a cached analysis, the user can enable or disable on-the-fly analysis (background queue). When disabled, the audio-reactive mock (spectral flux beat detection) handles visualization.

**Capture latency offset:** Yes — user-adjustable offset in settings for system audio capture sync.

**Style transitions:** Hard cut. Crossfade as stretch goal (see DD-08).

**Tab data:** Stretch goal. Two display modes planned: traditional tablature rendering (numbers on strings) and a Guitar Hero-style visualization where notes travel toward a hit boundary and burst on contact. Tab display would be its own visualization module with a theme-editable style.
