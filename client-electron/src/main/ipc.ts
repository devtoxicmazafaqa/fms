import type { IpcMain } from 'electron';

export function registerIpc(ipcMain: IpcMain, store: any): void {
  // TODO: Add your IPC handlers here.
  console.log('[ipc] registerIpc called');
}
