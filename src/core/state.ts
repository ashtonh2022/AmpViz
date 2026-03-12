import { create } from 'zustand'
import type {
  PlaybackState,
  AnalysisState,
  UIState,
  PreferencesState,
  TrackMetadata,
  WidgetState,
} from '../types/state'
import type { AnalysisFrame, FrequencyBands } from '../types/audio'
import type { LayoutConfig } from '../types/ui'

// -- Default values --

const emptyBands: FrequencyBands = {
  sub: 0,
  bass: 0,
  lowMid: 0,
  mid: 0,
  highMid: 0,
  presence: 0,
  brilliance: 0,
}

const emptyFrame: AnalysisFrame = {
  waveform: new Float32Array(0),
  fft: new Float32Array(0),
  bands: emptyBands,
  rms: 0,
  spectralCentroid: 0,
  spectralFlux: 0,
  zeroCrossingRate: 0,
  pitchEstimate: null,
  precomputed: null,
  beatPhase: 0,
  isBeat: false,
  isOnset: false,
  isClimax: false,
  rhythmDensity: 0,
  rhythmClass: 'sparse',
  pitchDelta: null,
  pitchContour: 'none',
  energy: 0,
}

const defaultLayout: LayoutConfig = {
  windowSize: { width: 900, height: 600 },
  resizable: true,
  widgets: [],
  snapToGrid: null,
  snapToWidgets: true,
  snapToEdges: true,
}

// -- Slice actions --

interface PlaybackActions {
  setTrack: (track: TrackMetadata | null) => void
  setQueue: (queue: TrackMetadata[]) => void
  setPosition: (position: number) => void
  setIsPlaying: (isPlaying: boolean) => void
  setVolume: (volume: number) => void
  setShuffle: (shuffle: boolean) => void
  setRepeat: (repeat: PlaybackState['repeat']) => void
  setSource: (source: PlaybackState['source']) => void
}

interface AnalysisActions {
  setCurrentFrame: (frame: AnalysisFrame) => void
  setIsAnalyzing: (isAnalyzing: boolean) => void
}

interface UIActions {
  setActiveThemePack: (themeId: string) => void
  setActiveLayout: (layout: LayoutConfig) => void
  setActiveVisualStyle: (styleId: string) => void
  setFullscreen: (isFullscreen: boolean) => void
  setMiniMode: (isMiniMode: boolean) => void
  setWidgetState: (widgetId: string, state: Partial<WidgetState>) => void
}

interface PreferencesActions {
  setLibraryPaths: (paths: string[]) => void
  setCaptureLatencyOffset: (offset: number) => void
}

// -- Store type --

export interface AppStore {
  playback: PlaybackState
  analysis: AnalysisState
  ui: UIState
  preferences: PreferencesState
  actions: PlaybackActions & AnalysisActions & UIActions & PreferencesActions
}

export const useAppStore = create<AppStore>((set) => ({
  // -- Playback slice --
  playback: {
    currentTrack: null,
    queue: [],
    position: 0,
    duration: 0,
    isPlaying: false,
    volume: 0.8,
    shuffle: false,
    repeat: 'off',
    source: 'local',
  },

  // -- Analysis slice --
  analysis: {
    currentFrame: emptyFrame,
    precomputed: null,
    isAnalyzing: false,
  },

  // -- UI slice --
  ui: {
    activeThemePack: 'dark-minimal',
    activeLayout: defaultLayout,
    activeVisualStyle: 'wireframe-terrain',
    isFullscreen: false,
    isMiniMode: false,
    widgetStates: {},
  },

  // -- Preferences slice --
  preferences: {
    libraryPaths: [],
    lastFmEnabled: false,
    scrobbleThreshold: 0.5,
    captureLatencyOffset: 0,
  },

  // -- Actions --
  actions: {
    // Playback
    setTrack: (track) =>
      set((s) => ({
        playback: {
          ...s.playback,
          currentTrack: track,
          position: 0,
          duration: track?.duration ?? 0,
        },
      })),
    setQueue: (queue) =>
      set((s) => ({ playback: { ...s.playback, queue } })),
    setPosition: (position) =>
      set((s) => ({ playback: { ...s.playback, position } })),
    setIsPlaying: (isPlaying) =>
      set((s) => ({ playback: { ...s.playback, isPlaying } })),
    setVolume: (volume) =>
      set((s) => ({ playback: { ...s.playback, volume } })),
    setShuffle: (shuffle) =>
      set((s) => ({ playback: { ...s.playback, shuffle } })),
    setRepeat: (repeat) =>
      set((s) => ({ playback: { ...s.playback, repeat } })),
    setSource: (source) =>
      set((s) => ({ playback: { ...s.playback, source } })),

    // Analysis
    setCurrentFrame: (frame) =>
      set((s) => ({ analysis: { ...s.analysis, currentFrame: frame } })),
    setIsAnalyzing: (isAnalyzing) =>
      set((s) => ({ analysis: { ...s.analysis, isAnalyzing } })),

    // UI
    setActiveThemePack: (themeId) =>
      set((s) => ({ ui: { ...s.ui, activeThemePack: themeId } })),
    setActiveLayout: (layout) =>
      set((s) => ({ ui: { ...s.ui, activeLayout: layout } })),
    setActiveVisualStyle: (styleId) =>
      set((s) => ({ ui: { ...s.ui, activeVisualStyle: styleId } })),
    setFullscreen: (isFullscreen) =>
      set((s) => ({ ui: { ...s.ui, isFullscreen } })),
    setMiniMode: (isMiniMode) =>
      set((s) => ({ ui: { ...s.ui, isMiniMode } })),
    setWidgetState: (widgetId, partial) =>
      set((s) => ({
        ui: {
          ...s.ui,
          widgetStates: {
            ...s.ui.widgetStates,
            [widgetId]: { ...s.ui.widgetStates[widgetId], ...partial } as WidgetState,
          },
        },
      })),

    // Preferences
    setLibraryPaths: (paths) =>
      set((s) => ({ preferences: { ...s.preferences, libraryPaths: paths } })),
    setCaptureLatencyOffset: (offset) =>
      set((s) => ({ preferences: { ...s.preferences, captureLatencyOffset: offset } })),
  },
}))
