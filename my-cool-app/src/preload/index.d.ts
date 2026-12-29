// src/preload/index.d.ts

import { ElectronAPI } from '@electron-toolkit/preload'

export interface ZapApi {
  openFileDialog: () => Promise<{ filePath: string; fileName: string } | null>
  startServer: (filePath: string) => Promise<{ ip: string; port: number; hostname: string }>
  stopServer: () => Promise<void>
  startListening: () => Promise<void>
  stopListening: () => Promise<void>
  receiveFile: (senderIP: string) => Promise<{ success: boolean; savedAt?: string }>
  revealFile: (savedPath: string) => Promise<{ ok: boolean; error?: string }>
  onPeersUpdated: (callback: (peers: { hostname: string; ip: string }[]) => void) => void
  offPeersUpdated: () => void
  onFileGrabbed: (callback: (info: { hostname: string }) => void) => void
  offFileGrabbed: () => void
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: ZapApi
  }
}

