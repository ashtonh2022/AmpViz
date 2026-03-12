import type { TrackMetadata } from './state'
import type { PrecomputedAnalysis } from './audio'

export interface IDatabaseManager {
  query<T>(sql: string, params?: unknown[]): T[]
  run(sql: string, params?: unknown[]): void
  transaction<T>(fn: () => T): T
}

export interface ITrackStore {
  getTrack(id: string): TrackMetadata | null
  upsertTrack(meta: TrackMetadata): void
  getAnalysis(id: string): PrecomputedAnalysis | null
  saveAnalysis(id: string, data: PrecomputedAnalysis): void
  searchTracks(query: string): TrackMetadata[]
}

export interface ILibraryScanner {
  scan(directories: string[]): Promise<void>
  getProgress(): { scanned: number; total: number; done: boolean }
}

export interface IPlaylistStore {
  getPlaylist(id: string): Playlist | null
  createPlaylist(name: string): Playlist
  addTrack(playlistId: string, trackId: string): void
  removeTrack(playlistId: string, trackId: string): void
  getPlaylists(): Playlist[]
}

export interface Playlist {
  id: string
  name: string
  tracks: string[] // track IDs
  createdAt: number
  updatedAt: number
}
