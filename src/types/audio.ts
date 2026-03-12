// -- Data types --

export interface Section {
  start: number
  end: number
  label: string
  energy: number
}

export interface PrecomputedAnalysis {
  bpm: number
  beats: number[] // timestamps in seconds
  sections: Section[]
  key: string // e.g. "C major", "F# minor"
  timeSignature: string // e.g. "4/4", "3/4"
  onsets: number[] // timestamps
  onsetStrengths: number[] // parallel array, 0-1
}

export interface RealtimeFrame {
  waveform: Float32Array
  fft: Float32Array
  bands: FrequencyBands
  rms: number
  spectralCentroid: number // 0-1
  spectralFlux: number // 0-1
  zeroCrossingRate: number
  pitchEstimate: number | null // Hz, null if below confidence
}

export interface FrequencyBands {
  sub: number // 20-60 Hz
  bass: number // 60-250 Hz
  lowMid: number // 250-500 Hz
  mid: number // 500-2000 Hz
  highMid: number // 2000-4000 Hz
  presence: number // 4000-6000 Hz
  brilliance: number // 6000-20000 Hz
}

export interface AnalysisFrame extends RealtimeFrame {
  // Pre-computed (from cache, null if not yet analyzed)
  precomputed: PrecomputedAnalysis | null
  beatPhase: number // 0-1, position within current beat

  // Derived
  isBeat: boolean
  isOnset: boolean
  isClimax: boolean
  rhythmDensity: number // onsets/second
  rhythmClass: 'sparse' | 'steady' | 'dense' | 'chaotic'
  pitchDelta: number | null
  pitchContour: 'rising' | 'falling' | 'sustained' | 'erratic' | 'none'
  energy: number // smoothed RMS (EMA, factor 0.15)
}

// -- Module interfaces --

export interface IAudioPlayer {
  play(file: string): void
  pause(): void
  seek(t: number): void
  setVolume(v: number): void
  getAudioContext(): AudioContext
  getAnalyserNode(): AnalyserNode
}

export interface IRealtimeAnalyzer {
  /** Extract per-frame data from AnalyserNode. Called every requestAnimationFrame. */
  getFrame(): RealtimeFrame
}

export interface IAnalysisFrameBuilder {
  buildFrame(
    realtimeFrame: RealtimeFrame,
    precomputed: PrecomputedAnalysis | null,
    position: number
  ): AnalysisFrame
}

export interface IEssentiaWorker {
  /** Stub only — real implementation is manual (WASM + Web Worker). */
  analyze(buffer: ArrayBuffer): Promise<PrecomputedAnalysis>
}

export interface ICaptureBridge {
  isAvailable(): boolean
  startCapture(sampleRate: number, bufferSize: number): void
  stopCapture(): void
  onData(callback: (pcmData: Float32Array) => void): void
}

export interface IPlaybackController {
  play(): void
  pause(): void
  skip(): void
  prev(): void
  seek(t: number): void
  setVolume(v: number): void
  loadTrack(track: import('./state').TrackMetadata): void
  setSource(source: 'local' | 'spotify'): void
}
