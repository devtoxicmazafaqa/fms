import React, { useEffect, useState } from 'react';

export default function ConfigDialog({ onClose }: { onClose: () => void }) {
  const [apiUrl, setApiUrl] = useState('http://localhost:5000');
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cfg = await (window.api?.getConfig?.() ?? Promise.resolve(null));
        if (mounted) setApiUrl(cfg?.apiUrl ?? 'http://localhost:5000');
      } catch {
        const raw = localStorage.getItem('factorytrack_config');
        const cfg = raw ? JSON.parse(raw) : {};
        if (mounted) setApiUrl(cfg?.apiUrl ?? 'http://localhost:5000');
      }
    })();
    return () => { mounted = false; };
  }, []);
  const save = async () => {
    try {
      await (window.api?.setConfig?.({ apiUrl }) ??
        (async () => localStorage.setItem('factorytrack_config', JSON.stringify({ apiUrl })))());
    } finally {
      onClose();
    }
  };
  return (
    <div className="dialog-backdrop">
      <div className="dialog">
        <h3>Configure Server (MSSQL) API URL</h3>
        <input value={apiUrl} onChange={e => setApiUrl(e.target.value)} placeholder="http://internal-server:5000" />
        <div className="row">
          <button onClick={save}>Save</button>
          <button onClick={onClose} className="secondary">Cancel</button>
        </div>
        <p className="hint">The desktop app talks to this internal API. The API connects to MSSQL.</p>
      </div>
    </div>
  );
}
