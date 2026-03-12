# UI System

## Base Widget Registry

| Widget ID | Description | Required | Resizable |
|-----------|------------|----------|-----------|
| transport | Play/pause, skip, prev, shuffle, repeat | Yes | Width only |
| seek-bar | Track progress with scrubbing | Yes | Width only |
| volume | Volume slider or knob (theme-dependent) | Yes | No |
| track-info | Track name, artist, album | Yes | Both |
| album-art | Album artwork | No | Both (aspect) |
| visualizer | Main Three.js canvas | Yes | Both |
| oscilloscope | Real-time waveform (Canvas 2D) | No | Both |
| spectrum | Frequency bars (Canvas 2D) | No | Both |
| playlist | Current queue | No | Both |
| library | Browse by artist/album/genre/folder | No | Both |
| equalizer | Visual EQ, optionally functional for local | No | Both |
| style-picker | Browse/preview/assign viz styles | No | Both |
| clock | Themed time display | No | No |
| track-timer | Elapsed / remaining | No | No |
| bpm-display | Current BPM | No | No |
| key-display | Current musical key | No | No |
| section-display | Current section label | No | No |

## Bundled ThemePacks

### Classic WinAmp
- **Layout:** Stacked horizontal bars. Transport + track info top, small viz middle, playlist bottom. Compact, same-width widgets.
- **Aesthetic:** Pixel-art chrome, beveled borders, green/amber LCD, bitmap fonts, groove borders.
- **Viz defaults:** Oscillograph, spectral waterfall.
- **Window:** 275x580, snaps to classic dimensions.

### Dark Minimal
- **Layout:** Large viz (80%). Thin transport bar bottom. Track info overlaid with transparency. Everything else in slide-out drawer.
- **Aesthetic:** Matte black (#0a0a0a), 1px borders, no textures, flat buttons with hover glow.
- **Viz defaults:** Nebula drift, tidal gradient, ink bloom.
- **Window:** 900x600, freely resizable.

### Retro Radio
- **Layout:** Centered viz "screen" surrounded by physical controls. Knobs below, VU meters flanking, preset buttons at bottom.
- **Aesthetic:** Wood/brushed metal texture, warm amber/green glow, skeuomorphic knobs, heavy bevels, art deco font.
- **Custom widgets:** vu-meter, tuning-dial, preset-buttons, band-selector (AM/FM/SW toggles mapped to library categories).
- **Viz defaults:** Oscillograph (in the "display window"), spectral waterfall.
- **Window:** 800x500, not freely resizable.

### Cyberpunk Terminal
- **Layout:** Left panel file-tree library. Right: data terminal top, small viz middle, playlist log bottom. Transport as status bar.
- **Aesthetic:** Black background, neon cyan/magenta/green, monospace everywhere, scanline overlay, glitch on hover, 1px neon borders with glow.
- **Custom widgets:** data-terminal, file-tree, hex-viewer, system-monitor, glitch-overlay (random glitch artifacts on nearby widgets).
- **Viz defaults:** Wireframe terrain (green/cyan palette), pulse train.
- **Window:** 1100x700, freely resizable.

### Vapor
- **Layout:** Viz fills entire window as background. Widgets float with transparency, frosted glass, rounded corners. Large centered track info. Minimal bottom transport.
- **Aesthetic:** Pastel pink/purple/teal gradients, frosted glass (backdrop-filter blur), retro-futuristic serif font, soft shadows.
- **Custom widgets:** mood-orb, aesthetic-text, lyric-scroller (vaporwave typography lyrics display).
- **Viz defaults:** Tidal gradient, nebula drift (with vapor color palette).
- **Window:** 1000x700, freely resizable.

## Layout Modes

Layouts are designed for two primary use cases:

- **Companion mode:** AmpViz runs alongside an external music app (Spotify, Cider, etc.). Layouts focus on visualization, oscilloscope, spectrum, and analysis readouts. Transport controls are optional (playback is controlled in the music app or via integration). Library/playlist widgets are hidden or minimal.
- **Standalone mode:** AmpViz is the music player. Layouts include the full library browser, playlist manager, transport controls, seek bar, and volume — everything needed to manage local playback without another app.

Themes and layouts can target either mode or offer both as layout presets. The "Classic" theme should ship with at least one layout for each mode.

## Layout Engine

- Widgets positioned via CSS `position: absolute` within a main container
- Drag handles on header/title bar area (defined by theme)
- Resize handles on edges/corners for resizable widgets
- Z-ordering from WidgetPlacement; click-to-front behavior
- Widgets communicate only through AppState — never import each other
- Pop-out to separate Electron BrowserWindow supported

### Key Components
- **LayoutManager:** Container reading LayoutConfig, renders widget shells
- **WidgetShell:** Draggable/resizable wrapper applying chrome from AestheticConfig.widgetChrome
- **ThemeManager:** Loads ThemePack, sets CSS custom properties, caches assets, registers custom widgets

### CSS Variable Approach
```css
:root {
  --ampviz-bg: #0a0a0a;
  --ampviz-surface: #1a1a1a;
  --ampviz-primary: #00ff88;
  --ampviz-text: #ffffff;
  --ampviz-border-radius: 0px;
  --ampviz-font: 'Courier New', monospace;
  /* all AestheticConfig tokens mapped to CSS vars */
}
```
Theme swap = update CSS variables + re-render layout. Textures applied as CSS `background-image`, resolved from asset keys by ThemeManager.

## Custom Theme Widgets

Themes can bundle additional React components as custom widgets.

Example custom widgets per theme:
- **Retro Radio:** vu-meter (animated needle), tuning-dial (seek as radio dial), preset-buttons (playlist shortcuts)
- **Cyberpunk:** data-terminal (scrolling analysis readout), hex-viewer (waveform as hex dump), file-tree (CLI-styled library), system-monitor (actual CPU/GPU metrics)
- **Vapor:** mood-orb (color-shifting gradient sphere), aesthetic-text (fullwidth unicode snippets)
