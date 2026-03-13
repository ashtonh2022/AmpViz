import { app, BrowserWindow, dialog, ipcMain, protocol, net } from 'electron'
import * as path from 'path'
import { DatabaseManager } from './database'
import { TrackStore } from './track-store'
import { PlaylistStore } from './playlist-store'
import type { TrackMetadata } from '../types/state'
import type { PrecomputedAnalysis } from '../types/audio'

// Register custom protocol for serving local files to the renderer
protocol.registerSchemesAsPrivileged([{
  scheme: 'ampviz',
  privileges: { bypassCSP: true, stream: true, supportFetchAPI: true },
}])

const isDev = !app.isPackaged

function createWindow() {
  const preloadPath = path.join(__dirname, '..', 'preload', 'index.js')

  const win = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 400,
    minHeight: 300,
    title: 'AmpViz',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
  }
}

// IPC handlers
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'webm', 'opus'] },
    ],
  })
  if (result.canceled) return undefined
  return result.filePaths
})

app.whenReady().then(() => {
  // Handle ampviz:// protocol — serves local files to the renderer
  protocol.handle('ampviz', (request) => {
    const filePath = decodeURIComponent(request.url.slice('ampviz://file/'.length))
    return net.fetch('file://' + filePath)
  })

  // Initialize database and stores
  const dbManager = new DatabaseManager()
  const trackStore = new TrackStore(dbManager)
  const playlistStore = new PlaylistStore(dbManager)

  // Database IPC handlers — tracks
  ipcMain.handle('db:track:get', (_e, id: string) => trackStore.getTrack(id))
  ipcMain.handle('db:track:upsert', (_e, meta: TrackMetadata) => trackStore.upsertTrack(meta))
  ipcMain.handle('db:track:search', (_e, query: string) => trackStore.searchTracks(query))

  // Database IPC handlers — analysis cache
  ipcMain.handle('db:analysis:get', (_e, id: string) => trackStore.getAnalysis(id))
  ipcMain.handle('db:analysis:save', (_e, id: string, data: PrecomputedAnalysis) => trackStore.saveAnalysis(id, data))

  // Database IPC handlers — playlists
  ipcMain.handle('db:playlist:list', () => playlistStore.getPlaylists())
  ipcMain.handle('db:playlist:get', (_e, id: string) => playlistStore.getPlaylist(id))
  ipcMain.handle('db:playlist:create', (_e, name: string) => playlistStore.createPlaylist(name))
  ipcMain.handle('db:playlist:addTrack', (_e, playlistId: string, trackId: string) => playlistStore.addTrack(playlistId, trackId))
  ipcMain.handle('db:playlist:removeTrack', (_e, playlistId: string, trackId: string) => playlistStore.removeTrack(playlistId, trackId))

  // Database IPC handlers — play history
  ipcMain.handle('db:history:add', (_e, trackId: string) => playlistStore.addPlayHistory(trackId))
  ipcMain.handle('db:history:recent', (_e, limit?: number) => playlistStore.getRecentTracks(limit))

  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
