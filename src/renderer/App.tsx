import { useMemo } from 'react'
import { PlaybackController } from '../audio/playback-controller'
import { Transport } from './widgets/Transport'
import { TrackInfo } from './widgets/TrackInfo'
import { Visualizer } from './widgets/Visualizer'
import { Oscilloscope } from './widgets/Oscilloscope'
import { FrequencyBars } from './widgets/FrequencyBars'
import { FileDrop, OpenFileButton } from './widgets/FileDrop'

export function App() {
  const controller = useMemo(() => new PlaybackController(), [])

  return (
    <FileDrop controller={controller}>
      <div className="app">
        <header className="app-header">
          <h1>AmpViz</h1>
          <div className="header-actions">
            <OpenFileButton controller={controller} />
          </div>
        </header>

        <div className="app-header-info">
          <TrackInfo />
        </div>

        <main className="app-main">
          <Visualizer />
        </main>

        <div className="app-analysis">
          <div className="analysis-panel">
            <Oscilloscope />
          </div>
          <div className="analysis-panel">
            <FrequencyBars />
          </div>
        </div>

        <footer className="app-footer">
          <Transport controller={controller} />
        </footer>
      </div>
    </FileDrop>
  )
}
