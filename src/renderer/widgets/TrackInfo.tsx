import { useAppStore } from '../../core/state'

export function TrackInfo() {
  const track = useAppStore((s) => s.playback.currentTrack)

  if (!track) {
    return (
      <div className="track-info track-info--empty">
        Drop an audio file or click Open to begin
      </div>
    )
  }

  return (
    <div className="track-info">
      <span className="track-info-title">{track.title}</span>
      <span className="track-info-artist">{track.artist}</span>
      {track.album && <span className="track-info-album">{track.album}</span>}
    </div>
  )
}
