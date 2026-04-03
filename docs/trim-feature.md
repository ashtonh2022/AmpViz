# Song Trimming

Non-destructive trim system that lets users define custom start/end points for songs, stored as metadata. Original files are never modified. Trims are scoped to a context (playlist, album, favorites) and don't take effect until confirmed.

## Core Data Model: The Measure List

A trim is a single sorted array of measure numbers representing play regions, interpreted as pairs.

### How It Works

When a song begins, the list is initialized as `{0, N}` where `N` is the last measure number. This means "play the whole song." The **Start Here** and **End Here** buttons insert or replace values in this list, maintaining sort order.

Interpretation: consecutive pairs define play regions.
- `(list[0], list[1])` = first play region
- `(list[2], list[3])` = second play region
- Gaps between pairs are skipped sections.

If the list has **odd length** after finalization, the last value is dropped — it would be a dangling start-play point with no end, which is meaningless.

### Input Examples

**Trim the beginning** — Start pressed at measure 16:
- `{0, N}` → `{16, N}` (0 replaced with 16)
- One pair: play measures 16–N.

**Trim the end** — End pressed at measure 16:
- `{0, N}` → `{0, 16, N}` (16 inserted)
- Odd length → drop last → `{0, 16}`
- One pair: play measures 0–16.

**Middle cut** — End at 16, Start at 30:
- `{0, N}` → End at 16 → `{0, 16, N}` → Start at 30 → `{0, 16, 30, N}`
- Two pairs: play 0–16, skip 16–30, play 30–N.

**Highlight clip** — Start at 40, End at 56:
- `{0, N}` → Start at 40 → `{40, N}` → End at 56 → `{40, 56, N}`
- Odd length → drop last → `{40, 56}`
- One pair: play measures 40–56 only.

**Multiple cuts** — End at 16, Start at 30, End at 50, Start at 60:
- `{0, 16, 30, 50, 60, N}` — three pairs: play 0–16, 30–50, 60–N.

### Same-Button Repeat Behavior

Pressing the same button that was last pressed **updates** the most recent timestamp rather than inserting a new one. Example: Start at 15, no other presses, Start at 30 → the marker moves to 30 (not two start markers).

## UI Flow

Two buttons near the transport controls: **Start Here** and **End Here**.

- Buttons capture the current playback timestamp instantly.
- Timestamps are snapped to the nearest measure boundary using audio analysis (see Auto-Snap below).
- Clicking a button does **not** interrupt current playback. The user listens through the song, pressing buttons as they go.
- The trim is built up as a measure list during playback.

### Confirmation Flow

Trims do **not** take effect until confirmed. The confirmation step:

1. **Pause-to-confirm setting (default: on):** When enabled, playback pauses at the end of the song and a confirmation prompt appears.
2. The confirmation screen shows:
   - The trim's measure list visualized on a timeline
   - Controls to adjust individual timestamps (see Nudge below)
   - **Apply options:**
     - Apply to current context only (playlist, album, or favorites — whichever is active)
     - Apply globally (all contexts containing this song)
     - Open picker (choose specific contexts)
   - A name field for the trim
3. If the user skips/dismisses the confirmation, the trim is saved as **unconfirmed**. A status alert is visible every time the song appears in that context until the user confirms or discards it.

### Scrubber Markers

Trim boundaries appear as markers on the playback scrubber (desktop only). These are visual indicators of where the trim points fall. Fine-tuning happens through the nudge controls, not by dragging markers on the scrubber.

### Nudge Controls

Nudge uses **structure snapping only** — no seconds-based nudging. Two levels:

| Nudge Size | Unit | Description |
|------------|------|-------------|
| **Small** | 1 measure | Move the marker forward or back by one measure |
| **Big** | Next sub-phrase boundary | Skip to the next structural grouping boundary (see below) |

Big nudge uses the hierarchical structural analysis (see `structural-analysis.md`). Within a section like a verse, sub-phrases might group as 5+3+3 measures. A big nudge from measure 1 would jump to measure 6, then 9, then 12 — following sub-phrase boundaries rather than fixed intervals.

The **clock-timestamp display** is the primary indicator for the user in concise view. A detailed visual showing measures and section structure is a separate feature that belongs in more places than just trim editing (e.g., the Song Structure Timeline widget).

## Trim Use Cases

### 1. Trim Ends — Normal Song Structure
Cut an unwanted intro or outro. Song still feels like a complete track in a playlist. Examples: skipping a long fade-in, cutting silence/noise at the end.

### 2. Multi-Section Trim — Selective Editing
Remove any combination of beginning, middle, and end sections. Multiple cut regions. Still meant to sound like a cohesive song in a normal playlist.

### 3. Highlight Clip — Short Extraction
Select a small portion (typically 30–60 seconds). Designed for purpose-built playlists, e.g., gym motivation where you want only the peak energy section without skipping around. Pairs well with imported TikTok sounds (see below) for building curated short-clip playlists.

### Playback Options for Clips

| Option | Behavior |
|--------|----------|
| **Play once** (default) | Play the trimmed regions, then advance to next track |
| **Play x times** | Repeat the trim x times before advancing |
| **Play for duration** | Repeat the trim for a set amount of time (e.g., 2 minutes) |
| **Loop until skip** | Repeat the trim indefinitely until the user manually skips. Distinct from the playlist/album loop toggle, which loops from the last track back to the first. |

## Fade Behavior

### Auto-Fade (Default)

Fades are automatic at every trim boundary (region starts, region ends, and splice points between regions).

The auto-fade system uses audio analysis (beat positions, bar boundaries, section/structure data from `structural-analysis.md`) to:
1. **Snap** the user's raw click timestamp to the nearest measure boundary.
2. **Choose fade duration** based on section and structure context — a cut at a verse/chorus boundary uses a shorter crossfade than a cut mid-phrase.

### Manual Override

Users can set a **global manual fade duration** (in seconds) that overrides auto-fade for all trim boundaries. Per-boundary fade configuration is not supported — too tedious to be practical.

### Crossfade Between Songs

Trim boundaries integrate with the inter-song crossfade system. When a trimmed song ends at its final play-region boundary, the crossfade into the next track begins from that point.

## Trims as Named Filters

A song within a given context can have **multiple saved trims**, functioning like filters. Each trim has a name.

- When a song is playing, a box in the UI shows the currently active trim name.
- A dropdown lets the user quickly switch between saved trims for that song-context.
- Creating a new trim adds it to the filter list; it doesn't overwrite the existing one unless explicitly chosen.

This means a user could have "Full Song", "No Intro", and "Chorus Only" as three named trims for the same song in the same playlist, switching between them freely.

## Trim Storage & Context

### Default Save Location (User Preference)

Where a trim is saved by default is controlled by a global preference:

| Option | Behavior |
|--------|----------|
| **Playlist** (default) | Trim is scoped to the current playlist. Same song in other playlists is unaffected. |
| **Album** | Trim is associated with the song's album entry. |
| **Favorites** | Trim is saved to the user's favorites list. |

The confirmation screen overrides this default per-trim with its three apply options (current context / global / picker).

### Editing Trims for Non-Playing Songs

Users can select any song-context and edit its trim without the song currently playing. This enables deliberate, offline curation — useful for tailoring album remixes or batch-editing a playlist's trims.

### Data Sync (Desktop + Mobile)

Trim data is stored in a joint location readable and writable by both desktop and mobile apps. Synced on each app start.

## Data Model

```typescript
interface Trim {
  id: string;
  name: string;                    // user-assigned name ("No Intro", "Gym Drop", etc.)
  trackId: string;
  measures: number[];              // sorted measure list — pairs define play regions
  confirmed: boolean;              // false until user confirms
  playbackMode: PlaybackMode;
  createdAt: number;
  updatedAt: number;
}

type PlaybackMode =
  | { type: 'once' }
  | { type: 'repeat'; count: number }
  | { type: 'duration'; seconds: number }
  | { type: 'loop' }              // loop until skip

// A trim is associated with a context
interface TrimBinding {
  trimId: string;
  contextType: 'playlist' | 'album' | 'favorites';
  contextId: string;
  active: boolean;                 // is this the currently selected filter?
}
```

The measure list stores measure numbers (integers). Conversion to timestamps uses the analysis data (BPM, beat grid). Without analysis data, measures fall back to a fixed-duration approximation.

---

# Album Remix

A feature that lets users reorder songs within an album while retaining any trims applied in that album context.

## Flow

1. User enters remix mode for an album.
2. Songs are displayed in their current order.
3. User taps songs in the desired new order (quick-tap reordering).
4. Trims previously applied to songs in that album context are preserved through the reorder.
5. The remix is saved as a named filter on the album, just like trims are named filters on songs.

An album can have multiple named remixes. Users can switch between them via dropdown, same pattern as song-level trim filters.

## Relationship to Trims

Remixes and trims are both "filters" in the same system. A remix is an album-level filter (reorders tracks), while a trim is a song-level filter (redefines play regions). They compose naturally — a remix references the album's songs, each of which may have its own active trim.

---

# TikTok Sound Import

Allow users to import short audio clips (TikTok sounds, viral audio snippets) into their library, similar to Spotify's "add TikTok sound" feature. These imported clips live alongside regular library tracks and can be added to playlists.

This pairs naturally with the highlight clip use case — a playlist mixing imported TikTok sounds with trimmed highlight clips from the user's library creates a curated short-form listening experience.

Users with local file libraries can store their own copy of imported sounds. Implementation details (source API, storage, DRM) TBD.

---

# Mobile App

Separate application, not an Electron build. Starts simple and expands to adopt AmpViz features over time.

## Starting Point
A basic, polished mobile music player with the same input source support as AmpViz desktop:
- On-device file storage
- Cloud storage subscription (through AmpViz service)
- Streamed via endpoint (API/server TBD)

No visualizations or advanced analysis at launch — just clean playback with trim support and the same theme aesthetic as AmpViz.

## Evolution Path
1. **Basic player** — playback, playlists, trims, clean UI
2. **Gesture navigation** — swipe between panes (now playing, library, playlists, etc.)
3. **Visualization** — adapted for mobile performance
4. **Analysis features** — progressively adopt desktop analysis capabilities

## Theme System on Mobile

### User-Designed Layouts
Users design mobile layouts and publish them to a theme store. Mobile users browse the store to grab a layout and get started immediately.

### Design Workflow
Designing a mobile theme happens in AmpViz desktop, inside a dedicated theme designer window:
- **Aspect ratio presets** for common mobile devices
- **Orientation support:** design for landscape, portrait, or both
- The same canvas ratio and orientation options should also be available for desktop theme design — this is a general enhancement to the theme designer, not mobile-specific

### Theme Portability
A theme designed on desktop for a mobile aspect ratio can be published to the mobile theme store. Users on mobile can also use themes designed within AmpViz desktop for their own device.

---

# Settings Summary

Defaults and configurable behaviors collected across this feature set:

| Setting | Default | Alternatives |
|---------|---------|-------------|
| Auto-fade at trim boundaries | On (analysis-driven) | Off; manual global duration (seconds) |
| Auto-snap to measure | On | Off (use raw timestamps) |
| Pause for trim confirmation at end of song | On | Off (saves as unconfirmed with status alert) |
| Trim save location | Current playlist | Album; Favorites |
| Highlight clip playback mode | Play once | Play x times; play for duration; loop until skip |
| Nudge small increment | 1 measure | — (not configurable) |
| Nudge big increment | Next sub-phrase boundary | — (not configurable, determined by analysis) |

---

# Dependencies

- **Audio analysis (Phase 2):** Auto-snap, intelligent fade duration, and structure-aware nudging all depend on beat/bar/section data from Essentia.js. Without it, trims still work but snap to a fixed-duration grid and use a default fade.
- **Structural analysis (Phase 2):** Sub-phrase boundaries for big nudge, section-context fade lengths. See `structural-analysis.md`.
- **Playlist system (Phase 2):** Per-playlist trim storage and album remix require PlaylistStore.
- **Crossfade engine (Phase 5):** Inter-song crossfade at trim boundaries.
- **Mobile app:** Requires shared trim data format and sync infrastructure.
- **TikTok import:** Requires source API integration and storage strategy (TBD).
