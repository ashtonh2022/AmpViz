import type { DatabaseManager } from './database'
import type { ITrackStore } from '../types/data'
import type { TrackMetadata } from '../types/state'
import type { PrecomputedAnalysis } from '../types/audio'

interface TrackRow {
  id: string
  title: string
  artist: string
  album: string
  duration: number
  file_path: string | null
  artwork_path: string | null
  genre: string | null
  created_at: number
  updated_at: number
}

function rowToMeta(row: TrackRow): TrackMetadata {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    duration: row.duration,
    filePath: row.file_path ?? undefined,
    artworkPath: row.artwork_path ?? undefined,
    genre: row.genre ?? undefined,
  }
}

export class TrackStore implements ITrackStore {
  constructor(private db: DatabaseManager) {}

  getTrack(id: string): TrackMetadata | null {
    const rows = this.db.query<TrackRow>(
      'SELECT * FROM tracks WHERE id = ?',
      [id]
    )
    return rows.length > 0 ? rowToMeta(rows[0]) : null
  }

  upsertTrack(meta: TrackMetadata): void {
    this.db.run(
      `INSERT INTO tracks (id, title, artist, album, duration, file_path, artwork_path, genre, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, unixepoch())
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         artist = excluded.artist,
         album = excluded.album,
         duration = excluded.duration,
         file_path = excluded.file_path,
         artwork_path = excluded.artwork_path,
         genre = excluded.genre,
         updated_at = unixepoch()`,
      [meta.id, meta.title, meta.artist, meta.album, meta.duration,
       meta.filePath ?? null, meta.artworkPath ?? null, meta.genre ?? null]
    )
  }

  getAnalysis(id: string): PrecomputedAnalysis | null {
    const rows = this.db.query<{ data: string }>(
      'SELECT data FROM analysis_cache WHERE track_id = ?',
      [id]
    )
    if (rows.length === 0) return null
    return JSON.parse(rows[0].data) as PrecomputedAnalysis
  }

  saveAnalysis(id: string, data: PrecomputedAnalysis): void {
    this.db.run(
      `INSERT INTO analysis_cache (track_id, data)
       VALUES (?, ?)
       ON CONFLICT(track_id) DO UPDATE SET
         data = excluded.data,
         created_at = unixepoch()`,
      [id, JSON.stringify(data)]
    )
  }

  searchTracks(query: string): TrackMetadata[] {
    const pattern = `%${query}%`
    const rows = this.db.query<TrackRow>(
      `SELECT * FROM tracks
       WHERE title LIKE ? OR artist LIKE ? OR album LIKE ?
       ORDER BY updated_at DESC
       LIMIT 100`,
      [pattern, pattern, pattern]
    )
    return rows.map(rowToMeta)
  }
}
