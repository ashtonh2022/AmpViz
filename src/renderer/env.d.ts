/// <reference types="vite/client" />

interface ElectronAPI {
  openFileDialog: () => Promise<string[] | undefined>
  platform: NodeJS.Platform
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
