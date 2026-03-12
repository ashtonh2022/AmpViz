import type { FrequencyBands } from '../types/audio'

// Band definitions at 44.1kHz, FFT size 2048 (bin resolution ~21.5 Hz)
// Each band: [startBin, endBin] (inclusive)
const BAND_BINS = {
  sub: [0, 2],        // 20-60 Hz
  bass: [2, 11],      // 60-250 Hz
  lowMid: [11, 23],   // 250-500 Hz
  mid: [23, 92],      // 500-2000 Hz
  highMid: [92, 185], // 2000-4000 Hz
  presence: [185, 278], // 4000-6000 Hz
  brilliance: [278, 929], // 6000-20000 Hz
} as const

// dB normalization: -30dB floor (0.0), 0dB ceiling (1.0)
const DB_FLOOR = -30
const DB_RANGE = -DB_FLOOR // 30

/**
 * Normalize a magnitude (0-255 from getByteFrequencyData) to 0-1 using dB scale.
 * AnalyserNode byte data is already dB-scaled: 0 = minDecibels, 255 = maxDecibels.
 */
function normalizeBin(value: number): number {
  return value / 255
}

/**
 * Average magnitude of bins in a range, normalized 0-1.
 */
function bandAverage(fft: Float32Array, start: number, end: number): number {
  if (start >= end || start >= fft.length) return 0
  const clampedEnd = Math.min(end, fft.length)
  let sum = 0
  for (let i = start; i < clampedEnd; i++) {
    sum += normalizeBin(fft[i])
  }
  return sum / (clampedEnd - start)
}

/**
 * Split FFT data into 7 frequency bands.
 * Expects byte frequency data (Uint8Array-like values in Float32Array, 0-255).
 */
export function splitBands(fft: Float32Array): FrequencyBands {
  return {
    sub: bandAverage(fft, BAND_BINS.sub[0], BAND_BINS.sub[1]),
    bass: bandAverage(fft, BAND_BINS.bass[0], BAND_BINS.bass[1]),
    lowMid: bandAverage(fft, BAND_BINS.lowMid[0], BAND_BINS.lowMid[1]),
    mid: bandAverage(fft, BAND_BINS.mid[0], BAND_BINS.mid[1]),
    highMid: bandAverage(fft, BAND_BINS.highMid[0], BAND_BINS.highMid[1]),
    presence: bandAverage(fft, BAND_BINS.presence[0], BAND_BINS.presence[1]),
    brilliance: bandAverage(fft, BAND_BINS.brilliance[0], BAND_BINS.brilliance[1]),
  }
}

/**
 * Spectral centroid: weighted average of frequencies by magnitude.
 * Returns 0-1, normalized against Nyquist.
 */
export function spectralCentroid(fft: Float32Array): number {
  let weightedSum = 0
  let magSum = 0
  for (let i = 0; i < fft.length; i++) {
    const mag = normalizeBin(fft[i])
    weightedSum += i * mag
    magSum += mag
  }
  if (magSum === 0) return 0
  return (weightedSum / magSum) / fft.length
}

/**
 * Spectral flux: sum of positive magnitude changes from previous frame.
 * Caller maintains prevFft and fluxMax for normalization.
 */
export function spectralFlux(fft: Float32Array, prevFft: Float32Array): number {
  const len = Math.min(fft.length, prevFft.length)
  let flux = 0
  for (let i = 0; i < len; i++) {
    const diff = normalizeBin(fft[i]) - normalizeBin(prevFft[i])
    if (diff > 0) flux += diff
  }
  return flux
}

/**
 * Zero crossing rate of time-domain waveform.
 */
export function zeroCrossingRate(waveform: Float32Array): number {
  if (waveform.length < 2) return 0
  let crossings = 0
  for (let i = 1; i < waveform.length; i++) {
    if ((waveform[i] >= 0 && waveform[i - 1] < 0) ||
        (waveform[i] < 0 && waveform[i - 1] >= 0)) {
      crossings++
    }
  }
  return crossings / waveform.length
}

/**
 * Root mean square of time-domain samples.
 */
export function rms(waveform: Float32Array): number {
  if (waveform.length === 0) return 0
  let sum = 0
  for (let i = 0; i < waveform.length; i++) {
    sum += waveform[i] * waveform[i]
  }
  return Math.sqrt(sum / waveform.length)
}

/**
 * RMS to decibels.
 */
export function rmsToDb(rmsValue: number): number {
  if (rmsValue <= 0) return -Infinity
  return 20 * Math.log10(rmsValue)
}

/**
 * Pitch estimate via autocorrelation.
 * Returns frequency in Hz, or null if below confidence threshold.
 * Rough estimate for driving visuals only.
 */
export function pitchEstimate(
  waveform: Float32Array,
  sampleRate: number
): number | null {
  const len = waveform.length
  if (len < 2) return null

  // Min/max lag: 50Hz-2000Hz range
  const minLag = Math.floor(sampleRate / 2000)
  const maxLag = Math.min(Math.floor(sampleRate / 50), len - 1)

  if (minLag >= maxLag) return null

  // Compute autocorrelation for each lag
  let bestCorrelation = 0
  let bestLag = 0

  // Normalize: autocorrelation at lag 0
  let rms0 = 0
  for (let i = 0; i < len; i++) {
    rms0 += waveform[i] * waveform[i]
  }
  if (rms0 < 0.001) return null // too quiet

  for (let lag = minLag; lag <= maxLag; lag++) {
    let correlation = 0
    for (let i = 0; i < len - lag; i++) {
      correlation += waveform[i] * waveform[i + lag]
    }
    // Normalize
    correlation /= rms0

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation
      bestLag = lag
    }
  }

  // Confidence threshold
  if (bestCorrelation < 0.3 || bestLag === 0) return null

  return sampleRate / bestLag
}
