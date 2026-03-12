import type { IPlaybackController } from '../types/audio'
import type { TrackMetadata } from '../types/state'
import { AudioPlayer } from './audio-player'
import { RealtimeAnalyzer } from './realtime-analyzer'
import { AnalysisFrameBuilder } from './frame-builder'
import { useAppStore } from '../core/state'

/**
 * Unified playback control API.
 * Routes commands to AudioPlayer for local playback.
 * Drives the analysis loop (RealtimeAnalyzer + FrameBuilder) and pushes
 * AnalysisFrame + position updates into the Zustand store each frame.
 */
export class PlaybackController implements IPlaybackController {
  private player = new AudioPlayer()
  private analyzer: RealtimeAnalyzer | null = null
  private frameBuilder = new AnalysisFrameBuilder()
  private animFrameId: number | null = null

  async play(): Promise<void> {
    const store = useAppStore.getState()
    const track = store.playback.currentTrack
    if (!track?.filePath) return

    await this.player.play(track.filePath)
    this.ensureAnalyzer()
    this.startLoop()
    store.actions.setIsPlaying(true)
  }

  pause(): void {
    this.player.pause()
    this.stopLoop()
    useAppStore.getState().actions.setIsPlaying(false)
  }

  skip(): void {
    const store = useAppStore.getState()
    const { queue, currentTrack } = store.playback
    if (queue.length === 0) return

    const currentIndex = currentTrack
      ? queue.findIndex((t) => t.id === currentTrack.id)
      : -1
    const nextIndex = (currentIndex + 1) % queue.length
    this.loadTrack(queue[nextIndex])
    this.play()
  }

  prev(): void {
    const store = useAppStore.getState()
    const { queue, currentTrack, position } = store.playback

    // If >3 seconds in, restart current track
    if (position > 3) {
      this.seek(0)
      return
    }

    if (queue.length === 0) return
    const currentIndex = currentTrack
      ? queue.findIndex((t) => t.id === currentTrack.id)
      : 0
    const prevIndex = (currentIndex - 1 + queue.length) % queue.length
    this.loadTrack(queue[prevIndex])
    this.play()
  }

  seek(t: number): void {
    this.player.seek(t)
    useAppStore.getState().actions.setPosition(t)
  }

  setVolume(v: number): void {
    this.player.setVolume(v)
    useAppStore.getState().actions.setVolume(v)
  }

  loadTrack(track: TrackMetadata): void {
    this.stopLoop()
    this.player.pause()
    this.frameBuilder.reset()
    useAppStore.getState().actions.setTrack(track)
  }

  setSource(source: 'local' | 'spotify'): void {
    useAppStore.getState().actions.setSource(source)
  }

  private ensureAnalyzer(): void {
    if (!this.analyzer) {
      const ctx = this.player.getAudioContext()
      const analyserNode = this.player.getAnalyserNode()
      this.analyzer = new RealtimeAnalyzer(analyserNode, ctx.sampleRate)
    }
  }

  private startLoop(): void {
    if (this.animFrameId !== null) return

    const loop = () => {
      this.animFrameId = requestAnimationFrame(loop)

      if (!this.analyzer) return

      const rt = this.analyzer.getFrame()
      const position = this.player.getCurrentTime()
      const precomputed = useAppStore.getState().analysis.precomputed
      const frame = this.frameBuilder.buildFrame(rt, precomputed, position)

      const actions = useAppStore.getState().actions
      actions.setCurrentFrame(frame)
      actions.setPosition(position)
    }

    this.animFrameId = requestAnimationFrame(loop)
  }

  private stopLoop(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = null
    }
  }

  dispose(): void {
    this.stopLoop()
    this.player.dispose()
    this.analyzer = null
  }
}
