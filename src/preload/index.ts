import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // File dialog
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),

  // Platform info
  platform: process.platform,

  // Track store
  getTrack: (id: string) => ipcRenderer.invoke('db:track:get', id),
  upsertTrack: (meta: unknown) => ipcRenderer.invoke('db:track:upsert', meta),
  searchTracks: (query: string) => ipcRenderer.invoke('db:track:search', query),

  // Analysis cache
  getAnalysis: (id: string) => ipcRenderer.invoke('db:analysis:get', id),
  saveAnalysis: (id: string, data: unknown) => ipcRenderer.invoke('db:analysis:save', id, data),

  // Playlists
  getPlaylists: () => ipcRenderer.invoke('db:playlist:list'),
  getPlaylist: (id: string) => ipcRenderer.invoke('db:playlist:get', id),
  createPlaylist: (name: string) => ipcRenderer.invoke('db:playlist:create', name),
  addTrackToPlaylist: (playlistId: string, trackId: string) => ipcRenderer.invoke('db:playlist:addTrack', playlistId, trackId),
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => ipcRenderer.invoke('db:playlist:removeTrack', playlistId, trackId),

  // Play history
  addPlayHistory: (trackId: string) => ipcRenderer.invoke('db:history:add', trackId),
  getRecentTracks: (limit?: number) => ipcRenderer.invoke('db:history:recent', limit),
})
