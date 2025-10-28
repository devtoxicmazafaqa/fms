import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
	httpRequest: (opts: any) => ipcRenderer.invoke('http:request', opts),
	storeGet: (key: string) => ipcRenderer.invoke('store:get', key),
	storeSet: (key: string, value: any) => ipcRenderer.invoke('store:set', key, value),
	queueStageProgress: (payload: any) => ipcRenderer.invoke('queue:stage-progress', payload),
	queueFlush: (baseUrl?: string, insecure?: boolean) => ipcRenderer.invoke('queue:flush', baseUrl, insecure),
});

type ElectronAPI = {
	invoke: (channel: string, ...args: unknown[]) => Promise<unknown>;
	send: (channel: string, ...args: unknown[]) => void;
	on: (channel: string, listener: (...args: unknown[]) => void) => () => void;

	// 👇 New: helper to notify main process when login succeeds
	loginSuccess: () => void;
	logout: () => void;

	// NEW: HTTP proxy request via main (bypasses CORS/self-signed)
	request: (opts: {
		url: string;
		method?: string;
		headers?: Record<string, string>;
		body?: any;
		insecure?: boolean;
		timeoutMs?: number; // added
	}) => Promise<{ ok: boolean; status: number; headers?: any; text?: string; error?: string }>;
};

// Only run in renderer/preload context; no-op when imported in the main process.
if (typeof process !== 'undefined' && (process as any).type === 'renderer') {
	(async () => {
		const api: ElectronAPI = {
			invoke: (channel: string, ...args: unknown[]) => ipcRenderer.invoke(channel, ...args),
			send: (channel: string, ...args: unknown[]) => ipcRenderer.send(channel, ...args),
			on: (channel: string, listener: (...args: unknown[]) => void) => {
				const wrapped = (_event: unknown, ...rest: unknown[]) => listener(...rest);
				ipcRenderer.on(channel, wrapped);
				return () => ipcRenderer.removeListener(channel, wrapped);
			},

			// 🔐 new channels for auth flow
			loginSuccess: () => ipcRenderer.send('auth:login-success'),
			logout: () => ipcRenderer.send('auth:logout'),
			// NEW
			request: (opts) => ipcRenderer.invoke('http:request', opts),
		};

		try {
			contextBridge.exposeInMainWorld('electronAPI', api);
		} catch {
			(window as any).electronAPI = api;
		}
	})();
}

declare global {
	interface Window { electronAPI?: ElectronAPI }
}

export default {};
