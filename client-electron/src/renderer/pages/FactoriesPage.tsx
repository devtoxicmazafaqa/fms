import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type Factory = { id: number; name: string };

export default function FactoriesPage() {
  const navigate = useNavigate();
  const [apiUrl, setApiUrl] = useState<string>('');
  const [factories, setFactories] = useState<Factory[]>([]);

  useEffect(() => {
    (async () => {
      // Read config if available from preload polyfill; otherwise default empty
      const cfg = (await (window as any).api?.getConfig?.()) ?? {};
      const base: string = cfg.apiUrl || cfg.internalApiUrl || '';
      setApiUrl(base);
      if (!base) return;

      const url = `${base.replace(/\/+$/, '')}/factories`;

      try {
        // Prefer Electron IPC proxy if present at runtime
        const wapi = (window as any).api;
        if (wapi?.httpRequest) {
          const res = await wapi.httpRequest({ url });
          if (res?.ok) {
            setFactories(JSON.parse(res.text));
            return;
          }
        }

        // Fallback to direct fetch
        const r = await fetch(url, { method: 'GET', headers: { accept: 'application/json' } });
        if (r.ok) {
          const data = await r.json().catch(() => []);
          setFactories(Array.isArray(data) ? data : []);
        }
      } catch {
        // ignore errors; UI will just show placeholders
      }
    })();
  }, []);

  const items = Array.from({ length: 9 }, (_, i) => {
    const idx = i + 1;
    const found = factories.find(f => f.id === idx);
    return found || { id: idx, name: `Factory ${idx}` };
  });

  return (
    <div>
      {!apiUrl && <p style={{ color: 'crimson' }}>Set API URL via electron-store (key: apiUrl) to load data.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {items.map(f => (
          <div
            key={f.id}
            onDoubleClick={() => navigate(`/factory/${f.id}/products`)}
            style={{ border: '1px solid #ddd', borderRadius: 8, padding: 24, cursor: 'pointer', userSelect: 'none', textAlign: 'center' }}
            title="Double-click to open"
          >
            {f.name}
          </div>
        ))}
      </div>
    </div>
  );
}
