import type { IRealtimeAnalyzer, RealtimeFrame } from '../types/audio'
import {
  splitBands,
  spectralCentroid,
  spectralFlux,
  zeroCrossingRate,
  rms,
  pitchEstimate,
} from './fft-utils'

export class RealtimeAnalyzer implements IRealtimeAnalyzer {
  private analyser: AnalyserNode
  private sampleRate: number
  private fftData: Float32Array<ArrayBuffer>
  private waveformData: Float32Array<ArrayBuffer>
  private prevFft: Float32Array<ArrayBuffer>
  private fluxMax = 0.001

  constructor(analyser: AnalyserNode, sampleRate: number) {
    this.analyser = analyser
    this.sampleRate = sampleRate
    const freqBinCount = analyser.frequencyBinCount
    this.fftData = new Float32Array(freqBinCount)
    this.waveformData = new Float32Array(analyser.fftSize)
    this.prevFft = new Float32Array(freqBinCount)
  }

  getFrame(): RealtimeFrame {
    // Read frequency data (byte-scaled 0-255 but into Float32Array)
    const byteData = new Uint8Array(this.analyser.frequencyBinCount)
    this.analyser.getByteFrequencyData(byteData)
    for (let i = 0; i < byteData.length; i++) {
      this.fftData[i] = byteData[i]
    }

    // Read time-domain waveform (-1 to 1)
    this.analyser.getFloatTimeDomainData(this.waveformData)

    const bands = splitBands(this.fftData)
    const centroid = spectralCentroid(this.fftData)
    const rawFlux = spectralFlux(this.fftData, this.prevFft)

    // Normalize flux against rolling max (with slow decay)
    this.fluxMax = Math.max(this.fluxMax * 0.999, rawFlux, 0.001)
    const normalizedFlux = rawFlux / this.fluxMax

    const zcr = zeroCrossingRate(this.waveformData)
    const rmsValue = rms(this.waveformData)
    const pitch = pitchEstimate(this.waveformData, this.sampleRate)

    // Save current FFT as previous for next frame
    this.prevFft.set(this.fftData)

    return {
      waveform: this.waveformData.slice(),
      fft: this.fftData.slice(),
      bands,
      rms: rmsValue,
      spectralCentroid: centroid,
      spectralFlux: normalizedFlux,
      zeroCrossingRate: zcr,
      pitchEstimate: pitch,
    }
  }
}
