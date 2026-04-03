# Hierarchical Structural Analysis

## Overview

Structural analysis segments a track into labeled sections that describe its musical form. AmpViz uses a three-level hierarchical labeling scheme: each section receives a **structural ID** encoding its type, variation, and sub-phrase position, alongside a human-readable **label** for display.

This replaces the current flat `sections[]` in `PrecomputedAnalysis`, which uses simple string labels like "intro", "verse", "chorus".

---

## Labeling Scheme

### Level 1 — Major Section Type (digit)

A single digit identifies the broad structural role. Sections with the same digit share the same fundamental musical material (melody, harmony, rhythm pattern).

| ID | Typical Label | Description |
|----|---------------|-------------|
| `0` | Intro / Outro | Non-recurring material — openings, closings, fade-outs |
| `1` | Verse | Primary recurring section, usually carries narrative |
| `2` | Chorus | Secondary recurring section, usually the hook |
| `3` | Bridge | Contrasting section that appears once or twice |
| `4` | Pre-chorus | Transitional buildup into the chorus |
| `5` | Instrumental | Solo, breakdown, or instrumental interlude |
| `6`+ | Other | Additional distinct section types as needed |

The digit assignment is determined by **self-similarity**: sections that sound alike get the same digit, regardless of what a human might call them. The human-readable label is stored separately.

### Level 2 — Variation (digit + letter)

A lowercase letter suffix distinguishes variations of the same section type. `1a` and `1b` are both verses, but with meaningfully different arrangements, instrumentation, or energy levels.

- `1a` — First verse arrangement (e.g., sparse, acoustic)
- `1b` — Second verse arrangement (e.g., full band, added harmonies)
- `2a` — First chorus arrangement
- `2b` — Final chorus (e.g., key change, double-time)

Variations share the same core melodic/harmonic content but differ in texture, dynamics, or orchestration.

### Level 3 — Sub-phrase (digit + letter + digit)

A trailing digit identifies sub-phrases within a section instance. These capture internal structure: the verse's question-and-answer halves, the chorus's build and release.

- `1a1` — First half of verse 1a (e.g., "question" phrase)
- `1a2` — Second half of verse 1a (e.g., "answer" phrase)
- `2a1` — Chorus pre-hook buildup
- `2a2` — Chorus hook payoff

Sub-phrases are typically 2–8 bars long. Not every section needs sub-phrase segmentation — short or uniform sections may only have Level 2 labels.

---

## Concrete Examples

### Example 1: Pop Song (verse-chorus form)

| Time | Structural ID | Label | Notes |
|------|---------------|-------|-------|
| 0:00–0:15 | `0a` | Intro | Guitar riff |
| 0:15–0:45 | `1a` | Verse 1 | Sparse arrangement |
| 0:45–1:00 | `4a` | Pre-chorus | Building tension |
| 1:00–1:30 | `2a` | Chorus | Full band |
| 1:30–2:00 | `1a` | Verse 2 | Same arrangement as Verse 1 |
| 2:00–2:15 | `4a` | Pre-chorus | Same as before |
| 2:15–2:45 | `2a` | Chorus | Repeat |
| 2:45–3:15 | `3a` | Bridge | New chord progression |
| 3:15–3:45 | `2b` | Final Chorus | Key change, louder |
| 3:45–4:00 | `0b` | Outro | Fade out |

With sub-phrases on the first verse:

| Time | Structural ID | Label |
|------|---------------|-------|
| 0:15–0:30 | `1a1` | Verse 1 (first half) |
| 0:30–0:45 | `1a2` | Verse 1 (second half) |

### Example 2: EDM Track (build-drop form)

| Time | Structural ID | Label |
|------|---------------|-------|
| 0:00–0:30 | `0a` | Intro |
| 0:30–1:30 | `1a` | Build 1 |
| 1:30–2:30 | `2a` | Drop 1 |
| 2:30–3:00 | `3a` | Breakdown |
| 3:00–4:00 | `1b` | Build 2 (more intense) |
| 4:00–5:00 | `2b` | Drop 2 (variation) |
| 5:00–5:30 | `0b` | Outro |

### Example 3: Progressive Rock (through-composed elements)

| Time | Structural ID | Label |
|------|---------------|-------|
| 0:00–1:00 | `0a` | Intro |
| 1:00–2:30 | `1a` | Theme A |
| 2:30–4:00 | `2a` | Theme B |
| 4:00–5:00 | `5a` | Guitar Solo |
| 5:00–6:30 | `1b` | Theme A (reharmonized) |
| 6:30–8:00 | `3a` | Development |
| 8:00–9:30 | `2b` | Theme B (heavy) |
| 9:30–10:00 | `0b` | Outro |

---

## Algorithm Design

### Level 1 — Major Section Boundaries

**Goal:** Segment the track into large sections that share or contrast in musical material.

**Features:**
- Chroma vectors (12-dimensional pitch class profile) per beat or per 0.5s hop
- MFCC vectors (13 coefficients) per beat — captures timbral texture
- RMS energy contour — smoothed, per beat

**Method:**
1. Compute a **self-similarity matrix (SSM)** from chroma vectors using cosine distance. Each cell `(i, j)` measures how similar beat `i` sounds to beat `j`.
2. Apply **checkerboard kernel convolution** along the SSM diagonal (Foote 2000). Peaks in the novelty curve mark boundaries where the musical material changes.
3. Threshold the novelty curve to select boundary candidates. Enforce a minimum section length (e.g., 4 bars at detected BPM).
4. **Cluster** the resulting segments by averaging their chroma and MFCC features, then grouping with agglomerative clustering (Ward linkage, distance threshold tuned to merge only highly similar segments). Each cluster becomes a Level 1 digit.
5. Assign digits in order of first appearance: the first cluster encountered is `1`, the second is `2`, etc. Intro/outro detection: if the first or last segment doesn't cluster with any other, assign `0`.

**Essentia.js features used:** `ChromaCens`, `MFCC`, `RMS`, `BeatTrackerDegara`

### Level 2 — Variation Detection

**Goal:** Distinguish arrangement variations within the same section type.

**Features (computed per section instance):**
- Mean spectral centroid — brightness
- Mean RMS energy — loudness
- Instrument activity profile — derived from band energy ratios (sub/bass for bass presence, brilliance for cymbals/hats)
- Onset density — events per second

**Method:**
1. For each Level 1 cluster, gather all instances.
2. Compute a feature vector per instance: `[mean_centroid, mean_rms, band_ratios[7], onset_density]` (11 dimensions).
3. If instances are sufficiently similar (cosine similarity > 0.92), assign the same letter.
4. Otherwise, sub-cluster with k-means or agglomerative clustering. Assign letters `a`, `b`, `c` in order of first appearance.
5. Common pattern: first occurrence is `a`, a later occurrence with higher energy or added instruments becomes `b`.

### Level 3 — Sub-phrase Segmentation

**Goal:** Find internal phrase boundaries within a section instance.

**Features:**
- Chroma vectors at fine resolution (per beat or finer)
- Melodic contour (pitch estimates, smoothed)
- Harmonic rhythm — chord change rate

**Method:**
1. Within each section instance's time span, compute a local SSM from beat-level chroma.
2. Apply checkerboard kernel at smaller scale (minimum sub-phrase: 2 bars).
3. If no internal novelty peaks exceed threshold, the section has no sub-phrases (Level 2 only).
4. If 1–3 internal boundaries are found, assign sub-phrase digits `1`, `2`, `3` sequentially.
5. Cap at 4 sub-phrases per section. If more are detected, raise the threshold and re-segment.

### Human-Readable Label Assignment

Labels are assigned heuristically after structural IDs are determined:

1. **`0` sections:** "Intro" if at track start, "Outro" if at track end, "Interlude" otherwise.
2. **Most frequent section type:** "Chorus" (assumption: the hook repeats most).
3. **Second most frequent:** "Verse".
4. **Single-occurrence sections:** "Bridge" if between two chorus instances, "Breakdown" if energy drops significantly, "Solo" if onset density is high but vocal MFCC features are absent.
5. **Pre-chorus:** A short section (< 8 bars) that consistently precedes the chorus.
6. Labels can be overridden by the user in a future UI.

These are best-effort guesses. The structural ID is the authoritative identifier; the label is for display convenience.

---

## Proposed Type Changes

### Current Interface

```typescript
interface Section {
  start: number
  end: number
  label: string
  energy: number
}
```

### Proposed Interface

```typescript
interface Section {
  /** Time span in seconds */
  start: number
  end: number

  /**
   * Hierarchical structural ID.
   * Level 1: "1", "2", "3" (major section type)
   * Level 2: "1a", "1b", "2a" (variation)
   * Level 3: "1a1", "1a2" (sub-phrase)
   */
  structuralId: string

  /** Granularity level of this section entry (1, 2, or 3). */
  level: 1 | 2 | 3

  /** Human-readable label for display ("Verse 1", "Chorus", "Bridge"). */
  label: string

  /** Average RMS energy of this section, normalized 0–1. */
  energy: number

  /** Average spectral centroid, normalized 0–1. Indicates brightness. */
  brightness: number

  /** Onset density (onsets per second). Indicates rhythmic activity. */
  onsetDensity: number
}
```

### Key Changes

- **`structuralId`** — The hierarchical label (e.g., `"2b1"`). This is the primary identifier for structural comparison and visual event detection.
- **`level`** — Explicit granularity marker. Consumers can filter to the level they need (e.g., visualization styles may only care about Level 1 for palette shifts, while a section widget shows Level 2).
- **`label`** — Retained for human-readable display. No longer the primary identifier.
- **`brightness`** and **`onsetDensity`** — Added to support variation detection at Level 2 and to give visualization styles richer per-section metadata without re-analyzing.

### Sections Array Layout

`PrecomputedAnalysis.sections` contains entries at **all three levels**, sorted by `start` time with finer levels nested within coarser ones:

```
[
  { structuralId: "0a",  level: 2, start: 0,    end: 15,  label: "Intro", ... },
  { structuralId: "1a",  level: 2, start: 15,   end: 45,  label: "Verse 1", ... },
  { structuralId: "1a1", level: 3, start: 15,   end: 30,  label: "Verse 1 (first half)", ... },
  { structuralId: "1a2", level: 3, start: 30,   end: 45,  label: "Verse 1 (second half)", ... },
  { structuralId: "2a",  level: 2, start: 45,   end: 75,  label: "Chorus", ... },
  ...
]
```

Consumers filter by `level`:
- **Visualization styles** — Level 1 or 2 for broad palette/mood changes.
- **Section display widget** — Level 2 for the section timeline bar.
- **Detailed analysis view** — All levels.

### VisualEventDetector Impact

`VisualEventDetector` currently compares `section.label` strings. After this change, it should compare `structuralId` at the desired level. A Level 1 change (digit changes) triggers a major visual shift; a Level 2 change (letter changes) triggers a subtle variation; Level 3 changes are available for fine-grained animation cues.

---

## Dependencies

- **Essentia.js WASM worker** — Provides the raw features (chroma, MFCC, beats, onsets). Must be implemented before structural analysis can run.
- **Analysis cache (SQLite)** — Structural analysis is expensive. Results must be cached per track.
- This spec is a Phase 2 deliverable. See `todo.md`.

## References

- Foote, J. (2000). "Automatic Audio Segmentation Using a Measure of Audio Novelty." *ICME*.
- Serra, J. et al. (2012). "Unsupervised Detection of Music Boundaries by Time Series Structure Features." *AAAI*.
- McFee, B. & Ellis, D. (2014). "Analyzing Song Structure with Spectral Clustering." *ISMIR*.
