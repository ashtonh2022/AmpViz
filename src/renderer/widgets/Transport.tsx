import { useAppStore } from '../../core/state'
import type { PlaybackController } from '../../audio/playback-controller'

interface TransportProps {
  controller: PlaybackController
}

export function Transport({ controller }: TransportProps) {
  const isPlaying = useAppStore((s) => s.playback.isPlaying)
  const position = useAppStore((s) => s.playback.position)
  const duration = useAppStore((s) => s.playback.duration)

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="transport">
      <button className="transport-btn" onClick={() => controller.prev()} title="Previous">
        &#9198;
      </button>
      <button
        className="transport-btn transport-btn--play"
        onClick={() => isPlaying ? controller.pause() : controller.play()}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '\u23F8' : '\u25B6'}
      </button>
      <button className="transport-btn" onClick={() => controller.skip()} title="Next">
        &#9197;
      </button>
      <div className="transport-seek">
        <input
          type="range"
          className="seek-bar"
          min={0}
          max={duration || 1}
          step={0.1}
          value={position}
          onChange={(e) => controller.seek(Number(e.target.value))}
        />
        <span className="transport-time">
          {formatTime(position)} / {formatTime(duration)}
        </span>
      </div>
      <div className="transport-volume">
        <VolumeControl controller={controller} />
      </div>
    </div>
  )
}

function VolumeControl({ controller }: { controller: PlaybackController }) {
  const volume = useAppStore((s) => s.playback.volume)

  return (
    <input
      type="range"
      className="volume-slider"
      min={0}
      max={1}
      step={0.01}
      value={volume}
      onChange={(e) => controller.setVolume(Number(e.target.value))}
      title={`Volume: ${Math.round(volume * 100)}%`}
    />
  )
}
