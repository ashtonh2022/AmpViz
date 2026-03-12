import type { AnalysisFrame, PrecomputedAnalysis } from './audio'
import type { LayoutConfig } from './ui'

// -- Placeholder types (define fully when implementing) --

export interface TrackMetadata {
  id: string
  title: string
  artist: string
  album: string
  duration: number // seconds
  filePath?: string
  artworkPath?: string
  genre?: string
}

export interface WidgetState {
  open: boolean
  position?: { x: number; y: number }
  size?: { width: number; height: number }
}

// -- State slices --

export interface PlaybackState {
  currentTrack: TrackMetadata | null
  queue: TrackMetadata[]
  position: number // seconds
  duration: number
  isPlaying: boolean
  volume: number // 0-1
  shuffle: boolean
  repeat: 'off' | 'one' | 'all'
  source: 'local' | 'spotify'
}

export interface AnalysisState {
  currentFrame: AnalysisFrame
  precomputed: PrecomputedAnalysis | null
  isAnalyzing: boolean
}

export interface UIState {
  activeThemePack: string
  activeLayout: LayoutConfig
  activeVisualStyle: string
  isFullscreen: boolean
  isMiniMode: boolean
  widgetStates: Record<string, WidgetState>
}

export interface PreferencesState {
  audioOutputDevice?: string
  libraryPaths: string[]
  lastFmEnabled: boolean
  scrobbleThreshold: number // 0-1, fraction of track to play before scrobbling
  captureLatencyOffset: number // ms offset for system audio capture
}

// -- Composite app state --

export interface AppState {
  playback: PlaybackState
  analysis: AnalysisState
  ui: UIState
  preferences: PreferencesState
}
