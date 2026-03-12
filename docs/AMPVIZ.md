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

### Layout & Theming
- Drag-and-drop widget positioning with snap alignment
- Save/load/export custom layouts; widgets can pop out to separate windows
- ThemePacks define complete experiences: layout + aesthetic + viz defaults + assets
- Bundled themes: Classic WinAmp, Dark Minimal, Retro Radio, Cyberpunk Terminal, Vapor

## Spotify Integration
OAuth 2.0 PKCE via Electron BrowserWindow. Reads playback state, controls playback, accesses playlists/library. Audio via system capture + Essentia.js (Spotify's Audio Analysis endpoints are deprecated).

## Build & Distribution
electron-builder targeting .exe/.zip (Windows), .AppImage/.deb/.rpm (Linux), .dmg (macOS). Auto-update via electron-updater, releases on GitHub.

## Open Questions
- Tab data sources: Legal API-accessible guitar tab / MusicXML databases?
- Essentia.js perf: Benchmark offline analysis blocking time vs. background queue?
- Capture latency: WASAPI/PulseAudio loopback ~20-50ms delay. Configurable offset needed?
- Style transitions: Hard cut, crossfade, or parameter interpolation on section boundaries?
