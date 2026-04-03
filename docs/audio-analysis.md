# Audio Analysis Requirements

## Frequency Band Definitions

7-band split for RealtimeAnalyzer (at 44.1kHz, FFT size 2048):

| Band | Range (Hz) | Musical Content | FFT Bins |
|------|-----------|----------------|----------|
| sub | 20-60 | 808s, deep bass | 0-2 |
| bass | 60-250 | kick, bass guitar | 2-11 |
| low_mid | 250-500 | body of vocals/guitar | 11-23 |
| mid | 500-2000 | vocal presence, snare | 23-92 |
| high_mid | 2000-4000 | vocal clarity, guitar bite | 92-185 |
| presence | 4000-6000 | definition, edge | 185-278 |
| brilliance | 6000-20000 | cymbals, air, sibilance | 278-929 |

Each band: average magnitude of its bin range, normalized 0-1 (default: -30dB floor, 0dB ceiling).

## Spectral Feature Calculations

Implement in `fft-utils.ts`:

**Spectral Centroid:** `sum(f[i] * mag[i]) / sum(mag[i])`. Normalize to 0-1 against Nyquist frequency.

**Spectral Flux:** `sum(max(0, mag[i] - prevMag[i]))`. Normalize against rolling max.

**Zero Crossing Rate:** Sign changes in time-domain waveform / buffer length.

**RMS:** `sqrt(mean(samples^2))`. Display as dB: `20 * log10(rms)`.

**Pitch Estimate:** Autocorrelation on time-domain buffer. Highest correlation lag above confidence threshold. Frequency = `sampleRate / lag`. Return null below threshold. Rough estimate for driving visuals only.

## Derived Fields

Implement in `frame-builder.ts`:

**isBeat:** True when beatPhase crosses from >0.9 to <0.1. Requires precomputed beat positions. Falls back to onset detection if unavailable.

**isOnset:** True when spectralFlux exceeds 2x the rolling average of the last 20 frames.

**isClimax:** True when all three conditions hold for >2 seconds: energy > 0.8, spectralFlux rolling avg > 0.6, onsets/second > 4.

**rhythmDensity:** Onsets/second over 2-second window. sparse (<1), steady (1-3), dense (3-6), chaotic (>6).

**pitchDelta:** Pitch difference vs 100ms ago. rising (>50 Hz/s), falling (<-50 Hz/s), sustained (within +/-50 Hz/s), erratic (>3 direction changes in 500ms), none (no valid pitch).

**smoothed energy:** EMA of RMS, factor 0.15: `smoothed = smoothed * 0.85 + rms * 0.15`.

## PrecomputedAnalysis Strategy

Three tiers, depending on what's available for a track:

1. **Downloaded analysis (best):** User can download/cache full Essentia.js analysis per track. Stored locally. Provides accurate BPM, beat positions, sections, key, onsets.
2. **On-the-fly analysis (optional):** If no cached analysis exists, Essentia.js runs in a background queue. User can enable or disable this in settings (it uses CPU).
3. **Audio-reactive fallback (always available):** When no pre-computed data exists (or while analysis is in progress), derive beats from real-time spectral flux and estimate BPM from onset intervals. This is the prototype's default mode.

## PrecomputedAnalysis Mock Spec

For prototype development, the audio-reactive fallback replaces the mock. The original mock spec (for unit testing or offline dev):
- BPM: random 80-140
- Beats: evenly spaced at BPM intervals
- Sections: 4-6 sections covering track duration (verse/chorus/bridge/intro/outro)
- Key: random from common keys
- Onsets: beats + random offbeats

## Structural Analysis

Section segmentation and hierarchical labeling are specified in [`structural-analysis.md`](structural-analysis.md). That spec covers the three-level labeling scheme, boundary detection algorithms, and proposed `Section` interface changes.

## Module Boundaries

| Module | Knows About | Does NOT Know About |
|--------|------------|-------------------|
| AudioPlayer | File system, AudioContext API | UI, visualization, state store |
| RealtimeAnalyzer | AnalyserNode, FFT math utils | File playback, Essentia, viz, UI |
| AnalysisFrameBuilder | RealtimeFrame, PrecomputedAnalysis, playback position | Visualization, UI |
| PlaybackController | AudioPlayer, SpotifyClient, AppState | Visualization, UI |
