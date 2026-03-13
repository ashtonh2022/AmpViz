import * as crypto from 'crypto'
import type { DatabaseManager } from './database'
import type { IPlaylistStore, Playlist } from '../types/data'

interface PlaylistRow {
  id: string
  name: string
  created_at: number
  updated_at: number
}

interface PlaylistTrackRow {
  track_id: string
  position: number
}

export class PlaylistStore implements IPlaylistStore {
  constructor(private db: DatabaseManager) {}

  getPlaylists(): Playlist[] {
    const rows = this.db.query<PlaylistRow>(
      'SELECT * FROM playlists ORDER BY updated_at DESC'
    )
    return rows.map((row) => this.hydratePlaylist(row))
  }

  getPlaylist(id: string): Playlist | null {
    const rows = this.db.query<PlaylistRow>(
      'SELECT * FROM playlists WHERE id = ?',
      [id]
    )
    if (rows.length === 0) return null
    return this.hydratePlaylist(rows[0])
  }

  createPlaylist(name: string): Playlist {
    const id = crypto.randomUUID()
    this.db.run(
      'INSERT INTO playlists (id, name) VALUES (?, ?)',
      [id, name]
    )
    return this.getPlaylist(id)!
  }

  addTrack(playlistId: string, trackId: string): void {
    const rows = this.db.query<{ max_pos: number | null }>(
      'SELECT MAX(position) as max_pos FROM playlist_tracks WHERE playlist_id = ?',
      [playlistId]
    )
    const nextPos = (rows[0]?.max_pos ?? -1) + 1
    this.db.run(
      'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)',
      [playlistId, trackId, nextPos]
    )
    this.db.run(
      'UPDATE playlists SET updated_at = unixepoch() WHERE id = ?',
      [playlistId]
    )
  }

  removeTrack(playlistId: string, trackId: string): void {
    this.db.run(
      'DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?',
      [playlistId, trackId]
    )
    // Reorder remaining positions
    this.db.run(
      `UPDATE playlist_tracks SET position = (
        SELECT COUNT(*) FROM playlist_tracks pt2
        WHERE pt2.playlist_id = playlist_tracks.playlist_id
          AND pt2.position < playlist_tracks.position
      ) WHERE playlist_id = ?`,
      [playlistId]
    )
    this.db.run(
      'UPDATE playlists SET updated_at = unixepoch() WHERE id = ?',
      [playlistId]
    )
  }

  addPlayHistory(trackId: string): void {
    this.db.run(
      'INSERT INTO play_history (track_id) VALUES (?)',
      [trackId]
    )
  }

  getRecentTracks(limit: number = 50): string[] {
    const rows = this.db.query<{ track_id: string }>(
      'SELECT track_id FROM play_history ORDER BY played_at DESC LIMIT ?',
      [limit]
    )
    return rows.map((r) => r.track_id)
  }

  private hydratePlaylist(row: PlaylistRow): Playlist {
    const trackRows = this.db.query<PlaylistTrackRow>(
      'SELECT track_id, position FROM playlist_tracks WHERE playlist_id = ? ORDER BY position',
      [row.id]
    )
    return {
      id: row.id,
      name: row.name,
      tracks: trackRows.map((t) => t.track_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }
}
