import { app, BrowserWindow, dialog, ipcMain, protocol, net } from 'electron'
import * as path from 'path'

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
