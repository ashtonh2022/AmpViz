# Open Design Decisions

Resolve before or during Phase 1.

---

## DD-01: State Management Library

**Status:** Resolved
**Decision:** Zustand.
**Rationale:** Granular selectors prevent re-renders from 60fps analysis frame updates by default. Minimal boilerplate, tiny bundle (~1KB), no provider wrapper needed.

---

## DD-02: ThemePack Distribution Format

**Status:** Resolved
**Decision:** Both — zip for distribution, folder for editing and profiles.
**Rationale:** Themes ship and share as .ampviz-theme zips. Users can unpack a zip into a profiles directory to inspect, edit, or customize it. Edited profiles are saved as loose folders alongside the originals. ThemeManager loads both formats (check dir vs file, unzip if file). This gives users a full edit-and-save workflow without needing dev tools.

---

## DD-03: Bundled Themes for MVP

**Status:** Resolved
**Decision:** One "Classic" theme — a clean, pleasing default with its own signature layout. Additional themes deferred to post-MVP.
**Rationale:** Since layouts are modular, even a single theme has a distinct look and feel. Focus effort on making one theme polished rather than spreading across multiple half-finished ones. The theming engine still gets built and validated — community/additional themes come later.

---

## DD-04: Widget Pop-Out Windows

**Status:** Resolved
**Decision:** Phase 3.
**Rationale:** Forces container-agnostic widget rendering from the start. Cleaner than retrofitting later.

---

## DD-05: Functional EQ

**Status:** Resolved
**Decision:** Two separate widgets. A read-only frequency band display, and a functional EQ adjuster for local playback only (BiquadFilterNode chain).
**Rationale:** Separates concerns cleanly. The frequency display is always useful; the functional EQ only applies where we control the audio chain. The EQ adjuster should follow a UI-agnostic pattern: the underlying model is a set of band gain values, and the visual control (sliders, knobs, up/down arrows) is determined by the theme. This UI-agnostic pattern applies broadly — interactive widgets should separate their data model from their control presentation so themes can render them differently.

---

## DD-06: Oscilloscope/Spectrum — Widgets vs Styles

**Status:** Resolved
**Decision:** Widgets only, not available as full-screen visualization styles. No artificial size limits — widgets can be resized freely and should look good at any size.
**Rationale:** They're monitoring tools, not the main show. But they shouldn't degrade at larger sizes — use WebGL rendering if Canvas 2D doesn't hold up at scale, or make the rendering approach adaptive.

---

## DD-07: AnalysisFrame Mock Quality

**Status:** Resolved
**Decision:** B — audio-reactive mock. Derive beat detection from real-time spectral flux, estimate BPM from onset intervals, detect sections from energy shifts.
**Rationale:** ~200 lines of code, visuals sync to actual music from day one. Worth it for dev experience.

---

## DD-08: Style Transition Behavior

**Status:** Resolved
**Decision:** Hard cut. Crossfade as a stretch goal.
**Rationale:** Hard cut is simple and reliable. Crossfade (dual render + alpha blend) is a nice-to-have but doubles GPU load during transitions — defer until the core style library is solid.
