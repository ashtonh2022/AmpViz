# Visualization Requirements

## Background Layers (Always-On)

### Rhythmic Rattle
- **Trigger:** sub band energy > 0.4
- **Effect:** Translate entire scene by random offset (max 3px) per frame while triggered
- **Intensity:** offset = sub_energy * 3px
- **Heavy bass (>0.8):** Add 1-frame chromatic aberration spike (2px RGB offset)
- **Decay:** Offset lerps to zero over 100ms when sub drops below threshold

### Geometric Shatter
- **Trigger:** bass energy > 0.6 AND isOnset
- **Effect:** Thin white lines (1px, 40% opacity) radiating from 2-4 random edge points toward center, extending 10-30% of screen width
- **Per trigger:** 3-6 new lines, appear instantly, fade out over 800ms
- **Max concurrent:** 5 line sets (oldest culled)
- **Scaling:** Line count and extension scale with bass energy

### Bass Pulse
- **Trigger:** Continuous, driven by sub+bass energy
- **Effect:** Radial vignette darkening on screen edges
- **Vignette radius:** Lerps between 0.9 (quiet) and 0.5 (loud) based on smoothed bass
- **Implementation:** Post-processing pass (radial gradient shader)
- **Smoothing:** EMA with factor 0.2

## Post-Processing Effects

Implement as Three.js EffectComposer passes:

| Effect | Key Parameters | Notes |
|--------|---------------|-------|
| Bloom | threshold 0-1, intensity 0-3, radius 0-1 | UnrealBloomPass |
| Chromatic Aberration | offset 0-10px | Custom shader: offset R/G/B UVs |
| Film Grain | intensity 0-0.5, speed | Animated noise overlay |
| Pixelation | pixel size 1-20 | Downsample + nearest neighbor |
| CRT Scanlines | line spacing, opacity, curvature | Darken every Nth row + barrel distortion |
| Color Grading | hue shift, saturation, brightness, contrast | Custom shader on final output |
| Motion Blur | intensity 0-1 | Accumulation buffer blend |

## Module Boundaries

| Module | Knows About | Does NOT Know About |
|--------|------------|-------------------|
| VisualizationEngine | Three.js, AnalysisFrame, EventDetector, Compositor, PostProcessor, active styles | Audio nodes, playback, UI |
| VisualEventDetector | AnalysisFrame only | Everything else |
| VisualStyle (each) | AnalysisFrame, VisualEvents, Three.js scene, own shaders | Electron, DOM, audio, other styles, UI |
| LayerCompositor | Active VisualStyle instances, Three.js renderer | Audio, UI |
| PostProcessor | Three.js EffectComposer, renderer, pass modules | Audio, playback, UI |
