import axios, { AxiosHeaders } from 'axios';
import * as signalR from '@microsoft/signalr';

declare global {
	interface Window {
		api?: {
			getConfig: () => Promise<any>;
			setConfig: (cfg: any) => Promise<void>;
			onConfigChanged?: (cb: (cfg: any) => void) => () => void;
		};
	}
}

let token: string | null = null;
export function setToken(t: string) { token = t; }

async function getApiBase(): Promise<string> {
  // Guard window.api and fall back
  try {
    const cfg = await (window.api?.getConfig?.() ?? Promise.resolve(null));
    const base = cfg?.apiUrl || cfg?.internalApiUrl || 'http://localhost:5000';
    return String(base);
  } catch {
    return 'http://localhost:5000';
  }
}

export const apiClient = axios.create();
apiClient.interceptors.request.use(async (config) => {
  config.baseURL = await getApiBase();
  if (token) {
    // Use AxiosHeaders to avoid type errors in Axios v1
    const headers =
      config.headers instanceof AxiosHeaders
        ? config.headers
        : new AxiosHeaders(config.headers);
    headers.set('Authorization', `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

export async function connectHub() {
  const base = await getApiBase();
  const builder = new signalR.HubConnectionBuilder()
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Information);

  // Fix: choose overload explicitly
  if (token) {
    builder.withUrl(`${base}/hubs/updates`, { accessTokenFactory: () => token! });
  } else {
    builder.withUrl(`${base}/hubs/updates`);
  }

  const hub = builder.build();
  await hub.start();
  return hub;
}

function factorySlug(name: string) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, '-');
}

export async function postWeighBridge(factory: string, body: any): Promise<string | null> {
  const slug = factorySlug(factory);
  const idFrom = (data: any) =>
    data?.id ?? data?.gradingRejectionId ?? data?.weighBridgeId ?? null;

  const paths = [
    `/api/factories/${slug}/weigh-bridge`,
    `/factories/${slug}/weigh-bridge`,
    `/api/${slug}/weigh-bridge`,
    `/${slug}/weigh-bridge`,
    // fallbacks to shared table
    `/api/grading-rejections`,
    `/grading-rejections`,
  ];

  for (const p of paths) {
    try {
      const res = await apiClient.post(p, body);
      if (res.status >= 200 && res.status < 300) {
        const data = res.data ?? {};
        const id = idFrom(data);
        if (id != null) return String(id);
        // if API returns location header only
        const loc = res.headers?.location;
        if (loc) return String(loc.split('/').pop());
        return null;
      }
    } catch {
      // try next
    }
  }
  return null;
}

export async function postFactoryRecord(factory: string, body: any): Promise<boolean> {
  const slug = factorySlug(factory);
  const paths = [
    `/api/factories/${slug}/records`,
    `/factories/${slug}/records`,
    `/api/${slug}/records`,
    `/${slug}/records`,
    // generic fallbacks used earlier
    `/api/batches`,
    `/api/records`,
    `/batches`,
    `/records`,
  ];

  for (const p of paths) {
    try {
      const res = await apiClient.post(p, body);
      if (res.status >= 200 && res.status < 300) return true;
    } catch {
      // try next
    }
  }
  return false;
}
