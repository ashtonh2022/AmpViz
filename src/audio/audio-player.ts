import type { IAudioPlayer } from '../types/audio'

export class AudioPlayer implements IAudioPlayer {
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private gainNode: GainNode | null = null
  private sourceNode: AudioBufferSourceNode | null = null
  private buffer: AudioBuffer | null = null
  private startTime = 0
  private pauseOffset = 0
  private playing = false

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.8
      this.analyser.minDecibels = -90
      this.analyser.maxDecibels = -10
      this.gainNode = this.ctx.createGain()
      this.gainNode.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)
    }
    return this.ctx
  }

  async play(file: string): Promise<void> {
    const ctx = this.ensureContext()

    // If resuming from pause with same buffer
    if (this.buffer && this.pauseOffset > 0 && !this.playing) {
      this.startSource(ctx, this.buffer, this.pauseOffset)
      return
    }

    // Load new file
    const response = await fetch(file)
    const arrayBuffer = await response.arrayBuffer()
    this.buffer = await ctx.decodeAudioData(arrayBuffer)
    this.pauseOffset = 0
    this.startSource(ctx, this.buffer, 0)
  }

  private startSource(ctx: AudioContext, buffer: AudioBuffer, offset: number): void {
    this.stopSource()

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.gainNode!)
    source.start(0, offset)
    source.onended = () => {
      if (this.playing) {
        this.playing = false
        this.pauseOffset = 0
      }
    }

    this.sourceNode = source
    this.startTime = ctx.currentTime - offset
    this.playing = true
  }

  private stopSource(): void {
    if (this.sourceNode) {
      try { this.sourceNode.stop() } catch { /* already stopped */ }
      this.sourceNode.disconnect()
      this.sourceNode = null
    }
  }

  pause(): void {
    if (!this.playing || !this.ctx) return
    this.pauseOffset = this.ctx.currentTime - this.startTime
    this.stopSource()
    this.playing = false
  }

  seek(t: number): void {
    if (!this.buffer || !this.ctx) return
    const wasPlaying = this.playing
    this.stopSource()
    this.playing = false
    this.pauseOffset = Math.max(0, Math.min(t, this.buffer.duration))
    if (wasPlaying) {
      this.startSource(this.ctx, this.buffer, this.pauseOffset)
    }
  }

  setVolume(v: number): void {
    this.ensureContext()
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(1, v))
    }
  }

  getAudioContext(): AudioContext {
    return this.ensureContext()
  }

  getAnalyserNode(): AnalyserNode {
    this.ensureContext()
    return this.analyser!
  }

  getCurrentTime(): number {
    if (!this.ctx) return 0
    if (this.playing) return this.ctx.currentTime - this.startTime
    return this.pauseOffset
  }

  getDuration(): number {
    return this.buffer?.duration ?? 0
  }

  isPlaying(): boolean {
    return this.playing
  }

  dispose(): void {
    this.stopSource()
    if (this.ctx) {
      this.ctx.close()
      this.ctx = null
      this.analyser = null
      this.gainNode = null
    }
  }
}
