import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // File dialog
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),

  // Platform info
  platform: process.platform,
})
