import { useAppStore } from '../core/state'

export function App() {
  const isPlaying = useAppStore((s) => s.playback.isPlaying)
  const currentTrack = useAppStore((s) => s.playback.currentTrack)

  return (
    <div className="app">
      <header className="app-header">
        <h1>AmpViz</h1>
      </header>
      <main className="app-main">
        <div className="visualizer-placeholder">
          {currentTrack
            ? `${currentTrack.artist} — ${currentTrack.title}`
            : 'No track loaded'}
        </div>
      </main>
      <footer className="app-footer">
        <span className="status">
          {isPlaying ? 'Playing' : 'Stopped'}
        </span>
      </footer>
    </div>
  )
}
