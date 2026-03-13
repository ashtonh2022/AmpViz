import type { TrackMetadata } from './state'
import type { PrecomputedAnalysis } from './audio'
import type { Playlist } from './data'

export interface ElectronAPI {
  // File dialog
  openFileDialog: () => Promise<string[] | undefined>

  // Platform info
  platform: string

  // Track store
  getTrack: (id: string) => Promise<TrackMetadata | null>
  upsertTrack: (meta: TrackMetadata) => Promise<void>
  searchTracks: (query: string) => Promise<TrackMetadata[]>

  // Analysis cache
  getAnalysis: (id: string) => Promise<PrecomputedAnalysis | null>
  saveAnalysis: (id: string, data: PrecomputedAnalysis) => Promise<void>

  // Playlists
  getPlaylists: () => Promise<Playlist[]>
  getPlaylist: (id: string) => Promise<Playlist | null>
  createPlaylist: (name: string) => Promise<Playlist>
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>

  // Play history
  addPlayHistory: (trackId: string) => Promise<void>
  getRecentTracks: (limit?: number) => Promise<string[]>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
