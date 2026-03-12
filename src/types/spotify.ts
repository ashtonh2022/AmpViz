import type { TrackMetadata } from './state'

/** Stub only — Phase 4. Real implementation involves OAuth PKCE + Electron BrowserWindow. */
export interface ISpotifyClient {
  auth(): Promise<void>
  getCurrentTrack(): Promise<TrackMetadata | null>
  play(): Promise<void>
  pause(): Promise<void>
  skip(): Promise<void>
  seek(t: number): Promise<void>
  getPlaylists(): Promise<SpotifyPlaylist[]>
}

export interface SpotifyPlaylist {
  id: string
  name: string
  trackCount: number
  imageUrl?: string
}
