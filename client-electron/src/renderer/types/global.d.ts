export {};

declare global {
  // Loose bridge type for reference; do not augment Window here to avoid conflicts
  type BridgeApi = {
    // Config (polyfill/preload)
    getConfig?: () => Promise<any>;
    setConfig?: (cfg: any) => Promise<void>;
    onConfigChanged?: (cb: (cfg: any) => void) => () => void;

    // IPC HTTP proxy and store
    httpRequest?: (o: any) => Promise<{ ok: boolean; status: number; text: string; error?: string }>;
    storeGet?: (k: string) => Promise<any>;
    storeSet?: (k: string, v: any) => Promise<boolean>;

    // Offline queue helpers
    queueStageProgress?: (p: any) => Promise<number>;
    queueFlush?: (baseUrl?: string, insecure?: boolean) => Promise<{ ok: boolean; error?: string }>;
  };
}
