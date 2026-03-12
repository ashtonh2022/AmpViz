import type { TrackMetadata } from './state'

/**
 * Common interface for all playback integrations (Spotify, Cider, future plugins).
 * Each integration is a module that implements this interface.
 * Audio always comes through system capture — these handle metadata and playback control.
 */
export interface IPlaybackIntegration {
  id: string
  name: string
  isAvailable(): Promise<boolean>
  connect(): Promise<void>
  disconnect(): void

  // Playback state
  getCurrentTrack(): Promise<TrackMetadata | null>
  getPlaybackState(): Promise<IntegrationPlaybackState>

  // Playback control
  play(): Promise<void>
  pause(): Promise<void>
  skip(): Promise<void>
  prev(): Promise<void>
  seek(t: number): Promise<void>

  // Library (optional — not all integrations expose this)
  getPlaylists?(): Promise<IntegrationPlaylist[]>
  getPlaylistTracks?(playlistId: string): Promise<TrackMetadata[]>
}

export interface IntegrationPlaybackState {
  isPlaying: boolean
  position: number // seconds
  duration: number
}

export interface IntegrationPlaylist {
  id: string
  name: string
  trackCount: number
  imageUrl?: string
}

/** Spotify-specific config */
export interface SpotifyConfig {
  clientId: string
  redirectUri: string
}

/** Cider connects to a local API — no auth needed */
export interface CiderConfig {
  host?: string // default: localhost
  port?: number // default: 10769
}
