# TypeScript Interfaces

All interfaces are defined as `.ts` files in `src/types/`:

| File | Contents |
|------|----------|
| `state.ts` | AppState, PlaybackState, AnalysisState, UIState, PreferencesState, TrackMetadata, WidgetState |
| `audio.ts` | AnalysisFrame, RealtimeFrame, FrequencyBands, PrecomputedAnalysis, Section + module interfaces: IAudioPlayer, IRealtimeAnalyzer, IAnalysisFrameBuilder, IEssentiaWorker, ICaptureBridge, IPlaybackController |
| `visualization.ts` | VisualStyle, VisualEvents, StyleConfig, EffectConfig + module interfaces: IVisualEventDetector, IVisualizationEngine, ILayerCompositor, IPostProcessor |
| `ui.ts` | ThemePack, LayoutConfig, WidgetPlacement, AestheticConfig, CustomWidgetDef + module interface: IThemeManager |
| `data.ts` | Playlist + module interfaces: IDatabaseManager, ITrackStore, ILibraryScanner, IPlaylistStore |
| `spotify.ts` | SpotifyPlaylist + module interface: ISpotifyClient |
| `integrations.ts` | IPlaybackIntegration (common interface for all playback plugins), IntegrationPlaybackState, IntegrationPlaylist, SpotifyConfig, CiderConfig |
| `index.ts` | Re-exports everything |
