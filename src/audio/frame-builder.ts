import type {
  IAnalysisFrameBuilder,
  AnalysisFrame,
  RealtimeFrame,
  PrecomputedAnalysis,
} from '../types/audio'
import { AudioReactiveMock } from './audio-reactive-mock'

/**
 * Merges real-time audio data with precomputed (or mock) analysis,
 * and computes all derived fields for AnalysisFrame.
 */
export class AnalysisFrameBuilder implements IAnalysisFrameBuilder {
  private reactiveMock = new AudioReactiveMock()
  private smoothedEnergy = 0
  private prevBeatPhase = 0

  // Onset tracking for rhythmDensity
  private onsetTimestamps: number[] = []
  private readonly ONSET_WINDOW = 2 // seconds

  // Spectral flux rolling average for onset detection
  private fluxHistory: number[] = []
  private readonly FLUX_HISTORY_SIZE = 20

  // Climax detection: must hold conditions for >2 seconds
  private climaxStartTime: number | null = null
  private readonly CLIMAX_HOLD_TIME = 2 // seconds

  // Pitch tracking for pitchContour
  private pitchHistory: Array<{ pitch: number | null; time: number }> = []
  private readonly PITCH_WINDOW = 0.5 // seconds for contour analysis
  private readonly PITCH_DELTA_WINDOW = 0.1 // seconds for delta calc

  buildFrame(
    rt: RealtimeFrame,
    precomputed: PrecomputedAnalysis | null,
    position: number
  ): AnalysisFrame {
    // Update reactive mock with spectral flux
    this.reactiveMock.update(rt.spectralFlux, position)

    // Use precomputed if available, otherwise synthesize from mock
    const analysis = precomputed ?? this.reactiveMock.synthesize(position + 60)

    // Beat phase
    const beatPhase = precomputed
      ? this.computeBeatPhase(precomputed, position)
      : this.reactiveMock.getBeatPhase(position)

    // Smoothed energy (EMA, factor 0.15)
    this.smoothedEnergy = this.smoothedEnergy * 0.85 + rt.rms * 0.15
    const energy = this.smoothedEnergy

    // isOnset: spectral flux > 2x rolling average of last 20 frames
    this.fluxHistory.push(rt.spectralFlux)
    if (this.fluxHistory.length > this.FLUX_HISTORY_SIZE) {
      this.fluxHistory.shift()
    }
    const fluxAvg = this.fluxHistory.reduce((a, b) => a + b, 0) / this.fluxHistory.length
    const isOnset = rt.spectralFlux > fluxAvg * 2

    // isBeat: beatPhase crosses from >0.9 to <0.1
    const isBeat = precomputed
      ? (this.prevBeatPhase > 0.9 && beatPhase < 0.1)
      : this.reactiveMock.isBeat(position)
    this.prevBeatPhase = beatPhase

    // Track onset timestamps for rhythmDensity
    if (isOnset) {
      this.onsetTimestamps.push(position)
    }
    const onsetCutoff = position - this.ONSET_WINDOW
    while (this.onsetTimestamps.length > 0 && this.onsetTimestamps[0] < onsetCutoff) {
      this.onsetTimestamps.shift()
    }
    const rhythmDensity = this.onsetTimestamps.length / this.ONSET_WINDOW

    // rhythmClass
    let rhythmClass: AnalysisFrame['rhythmClass']
    if (rhythmDensity < 1) rhythmClass = 'sparse'
    else if (rhythmDensity <= 3) rhythmClass = 'steady'
    else if (rhythmDensity <= 6) rhythmClass = 'dense'
    else rhythmClass = 'chaotic'

    // isClimax: energy > 0.8, flux avg > 0.6, onsets/sec > 4, held for >2s
    const climaxConditions = energy > 0.8 && fluxAvg > 0.6 && rhythmDensity > 4
    if (climaxConditions) {
      if (this.climaxStartTime === null) {
        this.climaxStartTime = position
      }
    } else {
      this.climaxStartTime = null
    }
    const isClimax = this.climaxStartTime !== null &&
      (position - this.climaxStartTime) > this.CLIMAX_HOLD_TIME

    // Pitch tracking
    this.pitchHistory.push({ pitch: rt.pitchEstimate, time: position })
    const pitchCutoff = position - this.PITCH_WINDOW
    while (this.pitchHistory.length > 0 && this.pitchHistory[0].time < pitchCutoff) {
      this.pitchHistory.shift()
    }

    // pitchDelta: pitch difference vs 100ms ago
    const pitchDelta = this.computePitchDelta(position)

    // pitchContour
    const pitchContour = this.computePitchContour(position)

    return {
      // Realtime pass-through
      ...rt,

      // Precomputed
      precomputed: precomputed ?? null,
      beatPhase,

      // Derived
      isBeat,
      isOnset,
      isClimax,
      rhythmDensity,
      rhythmClass,
      pitchDelta,
      pitchContour,
      energy,
    }
  }

  private computeBeatPhase(precomputed: PrecomputedAnalysis, position: number): number {
    const beats = precomputed.beats
    if (beats.length < 2) return 0

    // Find surrounding beats
    let prevBeat = beats[0]
    let nextBeat = beats[beats.length - 1]
    for (let i = 0; i < beats.length - 1; i++) {
      if (beats[i] <= position && beats[i + 1] > position) {
        prevBeat = beats[i]
        nextBeat = beats[i + 1]
        break
      }
    }

    const interval = nextBeat - prevBeat
    if (interval <= 0) return 0
    return (position - prevBeat) / interval
  }

  private computePitchDelta(currentTime: number): number | null {
    const current = this.pitchHistory[this.pitchHistory.length - 1]
    if (!current?.pitch) return null

    // Find pitch ~100ms ago
    const targetTime = currentTime - this.PITCH_DELTA_WINDOW
    let past: { pitch: number | null; time: number } | null = null
    for (let i = this.pitchHistory.length - 1; i >= 0; i--) {
      if (this.pitchHistory[i].time <= targetTime) {
        past = this.pitchHistory[i]
        break
      }
    }

    if (!past?.pitch) return null
    const dt = current.time - past.time
    if (dt <= 0) return null

    return (current.pitch - past.pitch) / dt // Hz/s
  }

  private computePitchContour(currentTime: number): AnalysisFrame['pitchContour'] {
    const delta = this.computePitchDelta(currentTime)
    if (delta === null) return 'none'

    // Check for erratic: >3 direction changes in 500ms window
    const windowStart = currentTime - this.PITCH_WINDOW
    const recentPitches = this.pitchHistory.filter(
      (p) => p.time >= windowStart && p.pitch !== null
    )

    if (recentPitches.length >= 3) {
      let directionChanges = 0
      for (let i = 2; i < recentPitches.length; i++) {
        const d1 = recentPitches[i - 1].pitch! - recentPitches[i - 2].pitch!
        const d2 = recentPitches[i].pitch! - recentPitches[i - 1].pitch!
        if ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) {
          directionChanges++
        }
      }
      if (directionChanges > 3) return 'erratic'
    }

    if (delta > 50) return 'rising'
    if (delta < -50) return 'falling'
    return 'sustained'
  }

  reset(): void {
    this.reactiveMock.reset()
    this.smoothedEnergy = 0
    this.prevBeatPhase = 0
    this.onsetTimestamps = []
    this.fluxHistory = []
    this.climaxStartTime = null
    this.pitchHistory = []
  }
}
