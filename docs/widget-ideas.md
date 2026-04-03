# Widget Ideas

## Existing (Built)
- **Transport** — play/pause, skip, prev, seek bar, volume
- **Track Info** — title, artist, album
- **Visualizer** — Three.js canvas wrapper
- **Oscilloscope** — waveform display
- **Frequency Bars** — spectrum bars
- **File Drop** — drag-and-drop file loader

## Existing (Planned in Specs)
- **Clock** — time display
- **BPM** — BPM readout
- **Key** — musical key display
- **Section** — current section label
- **Equalizer** — functional EQ
- **Style Picker** — select visualization style
- **Library Browser** — browse scanned music library
- **Playlist** — playlist CRUD

## New Ideas

### Metronome
Visual beat indicator with multiple display modes (theme-selectable):
- **Dot row** — one dot per beat in the time signature, active dot lights up. First beat distinguished (e.g., larger or different color).
- **Clock face** — marks around a circle for beats, single spinning hand sweeping at BPM. Hand position = beat phase.
- **Pulse dot** — single dot that flashes red on beat 1, green on beats 2–4 (or however many beats the time signature has).

Driven by `beatPhase` and time signature from `PrecomputedAnalysis`.

### Queue
Up-next track list. Drag to reorder. Shows what's coming, what just played. Click to jump to a track. Integrates with PlaylistStore.

### Now-Playing History
Recently played tracks in reverse chronological order. Click to replay. Related to Queue — could be a tab or section within the same widget.

### Lyrics
Synced lyrics display with current line highlighted and auto-scrolling. This is the default behavior — always karaoke-style when timed lyrics are available. Falls back to static full-text display for untimed lyrics. Source: embedded metadata or external lyric APIs (Phase 5).

### Album Cover
Album art display. Pulled from ID3 tags or external metadata. Could extract dominant colors to influence theme palette.

### Similar Songs
Recommendations based on the current track. Source: Last.fm, MusicBrainz, or local analysis similarity (spectral fingerprint matching against library). Click to queue or play.

### Spinning Record
Vinyl record animation. Rotates during playback, stops on pause. Tonearm tracks playback position across the record surface, lifts on pause. Album art visible in the label area. Rotation speed could subtly respond to BPM.

### Music Video Window
Embedded video player for an accompanying video. User selects the video file manually (e.g., an MTV recording, a live performance, a fan-made video). Syncs playback position with the audio transport. Separate from the visualizer — this is a media window.

### Song Structure Timeline
Horizontal bar spanning track duration, divided into color-coded sections (intro=blue, verse=green, chorus=orange, bridge=purple, etc.). Playhead position shown. Uses the hierarchical structural analysis data. Click to seek to a section. Could overlay on the seek bar or be a standalone widget.

### Waveform Seek Bar
Not a separate widget — a display style for the playback seek bar. Renders the full track waveform as the scrub track instead of a plain line. Playback position shown as a filled/unfilled split. Section colors could tint the waveform regions.

### Audio Stats
Technical metadata readout: bitrate, sample rate, format/codec, file size, duration, channel count. Small, informational.

### Beat Grid
Detailed rhythmic display showing beat subdivisions (quarter notes, eighths, sixteenths) in real time. Could be horizontal (scrolling) or circular (rotating). More granular than the metronome — shows subdivision activity via onset detection.
