import type { ICaptureBridge } from '../types/audio'

/**
 * Stub only — real implementation requires native addons:
 * - Windows: WASAPI loopback capture
 * - Linux: PulseAudio monitor / PipeWire
 * - macOS: Virtual audio device (BlackHole/Soundflower)
 */
export class CaptureBridgeStub implements ICaptureBridge {
  isAvailable(): boolean {
    return false
  }

  startCapture(_sampleRate: number, _bufferSize: number): void {
    // no-op
  }

  stopCapture(): void {
    // no-op
  }

  onData(_callback: (pcmData: Float32Array) => void): void {
    // no-op
  }
}
