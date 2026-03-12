import type { PrecomputedAnalysis, Section } from '../types/audio'

/**
 * Audio-reactive fallback: derives beat/BPM data from real-time spectral flux
 * when no precomputed analysis is available. This is the prototype's default mode.
 *
 * Feed it spectralFlux values each frame. It detects onsets via threshold,
 * estimates BPM from onset intervals, and synthesizes beat positions.
 */
export class AudioReactiveMock {
  private onsetTimes: number[] = []
  private fluxHistory: number[] = []
  private estimatedBpm = 120
  private lastOnsetTime = 0
  private lastBeatTime = 0
  private beatInterval = 0.5 // seconds (120 BPM default)

  // Rolling flux average for onset detection
  private readonly FLUX_HISTORY_SIZE = 20
  private readonly ONSET_THRESHOLD_MULTIPLIER = 2.0
  private readonly MIN_ONSET_GAP = 0.08 // seconds, prevent double-triggers
  private readonly BPM_WINDOW = 5 // seconds of onsets to consider for BPM

  /**
   * Call each frame with the current spectral flux and playback time.
   * Returns true if this frame is an onset.
   */
  update(spectralFlux: number, currentTime: number): boolean {
    this.fluxHistory.push(spectralFlux)
    if (this.fluxHistory.length > this.FLUX_HISTORY_SIZE) {
      this.fluxHistory.shift()
    }

    const avg = this.fluxHistory.reduce((a, b) => a + b, 0) / this.fluxHistory.length
    const threshold = avg * this.ONSET_THRESHOLD_MULTIPLIER

    const isOnset = spectralFlux > threshold &&
      (currentTime - this.lastOnsetTime) > this.MIN_ONSET_GAP

    if (isOnset) {
      this.lastOnsetTime = currentTime
      this.onsetTimes.push(currentTime)

      // Trim old onsets outside the BPM window
      const cutoff = currentTime - this.BPM_WINDOW
      while (this.onsetTimes.length > 0 && this.onsetTimes[0] < cutoff) {
        this.onsetTimes.shift()
      }

      this.estimateBpm()
    }

    return isOnset
  }

  private estimateBpm(): void {
    if (this.onsetTimes.length < 4) return

    // Compute intervals between consecutive onsets
    const intervals: number[] = []
    for (let i = 1; i < this.onsetTimes.length; i++) {
      intervals.push(this.onsetTimes[i] - this.onsetTimes[i - 1])
    }

    // Cluster intervals: find the most common interval (quantized to 10ms)
    const buckets = new Map<number, number>()
    for (const interval of intervals) {
      const key = Math.round(interval * 100) // 10ms buckets
      buckets.set(key, (buckets.get(key) ?? 0) + 1)
    }

    // Find dominant interval
    let bestKey = 0
    let bestCount = 0
    for (const [key, count] of buckets) {
      if (count > bestCount) {
        bestCount = count
        bestKey = key
      }
    }

    if (bestKey > 0) {
      const dominantInterval = bestKey / 100
      const bpm = 60 / dominantInterval

      // Clamp to reasonable range, handle double/half time
      let adjusted = bpm
      while (adjusted > 200) adjusted /= 2
      while (adjusted < 60) adjusted *= 2

      // Smooth the estimate
      this.estimatedBpm = this.estimatedBpm * 0.7 + adjusted * 0.3
      this.beatInterval = 60 / this.estimatedBpm
    }
  }

  /**
   * Get the current beat phase (0-1) based on estimated BPM.
   */
  getBeatPhase(currentTime: number): number {
    if (this.beatInterval <= 0) return 0
    // Phase relative to the last onset
    const elapsed = currentTime - this.lastBeatTime
    const phase = (elapsed % this.beatInterval) / this.beatInterval
    return Math.max(0, Math.min(1, phase))
  }

  /**
   * Check if a beat boundary was just crossed.
   */
  isBeat(currentTime: number): boolean {
    if (this.beatInterval <= 0) return false
    const elapsed = currentTime - this.lastBeatTime
    if (elapsed >= this.beatInterval) {
      this.lastBeatTime = currentTime
      return true
    }
    return false
  }

  /**
   * Synthesize a PrecomputedAnalysis from what we've gathered so far.
   * This is a rough approximation for the AnalysisFrameBuilder.
   */
  synthesize(duration: number): PrecomputedAnalysis {
    const bpm = Math.round(this.estimatedBpm)
    const beatInterval = 60 / bpm

    // Generate evenly-spaced beats
    const beats: number[] = []
    for (let t = 0; t < duration; t += beatInterval) {
      beats.push(t)
    }

    // Single section spanning the whole track
    const sections: Section[] = [{
      start: 0,
      end: duration,
      label: 'unknown',
      energy: 0.5,
    }]

    return {
      bpm,
      beats,
      sections,
      key: 'unknown',
      timeSignature: '4/4',
      onsets: this.onsetTimes.slice(),
      onsetStrengths: this.onsetTimes.map(() => 0.5),
    }
  }

  getEstimatedBpm(): number {
    return this.estimatedBpm
  }

  reset(): void {
    this.onsetTimes = []
    this.fluxHistory = []
    this.estimatedBpm = 120
    this.lastOnsetTime = 0
    this.lastBeatTime = 0
    this.beatInterval = 0.5
  }
}
