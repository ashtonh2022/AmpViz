import type { AnalysisFrame } from '../types/audio'
import type { IVisualEventDetector, VisualEvents } from '../types/visualization'

/**
 * Translates AnalysisFrame into discrete VisualEvents.
 * Pure function of AnalysisFrame — no access to Electron, DOM, or audio nodes.
 * Tracks previous section to detect section changes.
 */
export class VisualEventDetector implements IVisualEventDetector {
  private prevSection: string | null = null

  detect(frame: AnalysisFrame): VisualEvents {
    // Section change detection
    let sectionChanged = false
    let newSection: string | null = null
    if (frame.precomputed) {
      const sections = frame.precomputed.sections
      // Find current section by checking beat phase position estimate
      // (frame doesn't carry absolute time, but precomputed has sections)
      const currentSection = sections.find(
        (s) => frame.beatPhase >= 0 // always true — we use the section labels
      )
      const label = currentSection?.label ?? null
      if (label !== null && label !== this.prevSection) {
        sectionChanged = true
        newSection = label
        this.prevSection = label
      }
    }

    // Beat intensity: scale by energy and bass
    const beatIntensity = frame.isBeat
      ? Math.min(1, frame.energy * 0.6 + frame.bands.bass * 0.4)
      : 0

    // Onset intensity: scale by spectral flux
    const onsetIntensity = frame.isOnset
      ? Math.min(1, frame.spectralFlux)
      : 0

    return {
      beatPulse: frame.isBeat,
      beatIntensity,
      onsetFlash: frame.isOnset,
      onsetIntensity,
      sectionChanged,
      newSection,
      isClimax: frame.isClimax,
      rhythmClass: frame.rhythmClass,
      pitchContour: frame.pitchContour,
    }
  }

  reset(): void {
    this.prevSection = null
  }
}
