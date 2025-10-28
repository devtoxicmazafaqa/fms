import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

type Product = { id: number, name: string, factoryId: number };
type StageParameter = {
  id: number,
  name: string,
  dataType: 'string' | 'date' | 'datetime' | 'decimal' | 'number',
  isRequired: boolean,
};
type Stage = { id: number, name: string, order: number, parameters: StageParameter[] };

export default function ProductsOrStages() {
  const navigate = useNavigate();
  const { id: factoryId, productId } = useParams();
  const [apiBase, setApiBase] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [idx, setIdx] = useState<number>(0);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const current = stages[idx];

  // Load API base
  useEffect(() => {
    (async () => {
      const wapi = (window as any).api;
      let base = '';
      try {
        if (wapi?.storeGet) base = (await wapi.storeGet('apiUrl')) || '';
        if (!base && wapi?.getConfig) {
          const cfg = (await wapi.getConfig()) ?? {};
          base = cfg.apiUrl || cfg.internalApiUrl || '';
        }
      } catch {
        // ignore
      }
      setApiBase(base);
    })();
  }, []);

  // Load products or stages
  useEffect(() => {
    if (!apiBase || !factoryId) return;
    (async () => {
      const wapi = (window as any).api;
      if (!productId) {
        const url = `${apiBase.replace(/\/+$/, '')}/factories/${factoryId}/products`;
        try {
          if (wapi?.httpRequest) {
            const res = await wapi.httpRequest({ url });
            if (res?.ok) {
              setProducts(JSON.parse(res.text));
              return;
            }
          }
          const r = await fetch(url, { method: 'GET', headers: { accept: 'application/json' } });
          if (r.ok) setProducts(await r.json());
        } catch {
          // ignore
        }
      } else {
        const url = `${apiBase.replace(/\/+$/, '')}/products/${productId}/stages`;
        try {
          if (wapi?.httpRequest) {
            const res = await wapi.httpRequest({ url });
            if (res?.ok) {
              setStages(JSON.parse(res.text));
              return;
            }
          }
          const r = await fetch(url, { method: 'GET', headers: { accept: 'application/json' } });
          if (r.ok) setStages(await r.json());
        } catch {
          // ignore
        }
      }
    })();
  }, [apiBase, factoryId, productId]);

  // Reset form on stage change
  useEffect(() => setForm({}), [idx]);

  const canNext = useMemo(() => {
    if (!current) return false;
    return current.parameters.every(p => {
      if (!p.isRequired) return true;
      const v = form[p.name];
      return v !== undefined && v !== null && String(v).trim() !== '';
    });
  }, [current, form]);

  function inputFor(p: StageParameter) {
    const common: any = {
      value: form[p.name] ?? '',
      onChange: (e: any) => setForm(s => ({ ...s, [p.name]: e.target.value })),
      style: { padding: 8, border: '1px solid #ccc', borderRadius: 6, width: '100%' },
      required: p.isRequired,
    };
    switch (p.dataType) {
      case 'date': return <input type="date" {...common} />;
      case 'datetime': return <input type="datetime-local" {...common} />;
      case 'decimal':
      case 'number': return <input type="number" step="any" {...common} />;
      default: return <input type="text" {...common} />;
    }
  }

  async function submitCurrent() {
    if (!current || !apiBase || !factoryId || !productId) return;
    setSaving(true);
    const payload = {
      factoryId: Number(factoryId),
      productId: Number(productId),
      stageId: current.id,
      parameterValues: form,
      timestamp: new Date().toISOString(),
    };

    const wapi = (window as any).api;
    let ok = false;

    try {
      if (wapi?.httpRequest) {
        const res = await wapi.httpRequest({
          url: `${apiBase.replace(/\/+$/, '')}/stage-progress`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          timeoutMs: 8000,
        });
        ok = !!res?.ok;
      } else {
        const r = await fetch(`${apiBase.replace(/\/+$/, '')}/stage-progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        ok = r.ok;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        if (wapi?.queueStageProgress) {
          await wapi.queueStageProgress(payload);
        } else {
          const raw = localStorage.getItem('factorytrack_stage_queue') || '[]';
          const arr = JSON.parse(raw);
          arr.push(payload);
          localStorage.setItem('factorytrack_stage_queue', JSON.stringify(arr));
        }
      } catch {
        // ignore
      }
    }

    setSaving(false);
    if (idx < stages.length - 1) setIdx(i => i + 1);
    else navigate(`/factory/${factoryId}/products`);
  }

  // Products list route: /factory/:id/products
  if (!productId) {
    return (
      <div className="panel">
        <h2>Factory {factoryId} Products</h2>
        {!apiBase && <p style={{ color: 'crimson' }}>Set API URL in electron-store key "apiUrl".</p>}
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {products.map(p => (
            <li
              key={p.id}
              onDoubleClick={() => navigate(`/factory/${factoryId}/product/${p.id}/stages`)}
              style={{ padding: '8px 0', borderBottom: '1px solid #eee', cursor: 'pointer' }}
              title="Double-click to open"
            >
              {p.name}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // Stages route: /factory/:id/product/:productId/stages
  if (!current) return <div className="panel"><h2>Loading stages...</h2></div>;

  return (
    <div className="panel">
      <h2>Stage {idx + 1} of {stages.length}: {current.name}</h2>
      <div style={{ display: 'grid', gap: 12, maxWidth: 640 }}>
        {current.parameters.map(p => (
          <label key={p.id} style={{ display: 'grid', gap: 6 }}>
            <span>{p.name}{p.isRequired ? ' *' : ''}</span>
            {inputFor(p)}
          </label>
        ))}
      </div>
      <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
        <button disabled={idx === 0 || saving} onClick={() => setIdx(i => Math.max(0, i - 1))}>Previous</button>
        <button disabled={!canNext || saving} onClick={submitCurrent}>
          {idx < stages.length - 1 ? 'Next' : 'Finish'}
        </button>
      </div>
    </div>
  );
}
