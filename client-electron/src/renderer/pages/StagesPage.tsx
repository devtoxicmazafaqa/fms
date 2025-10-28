import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

type StageParameter = {
  id: number;
  name: string;
  dataType: 'string' | 'date' | 'datetime' | 'decimal' | 'number';
  isRequired: boolean;
};

type Stage = {
  id: number;
  name: string;
  order: number;
  parameters: StageParameter[];
};

export default function StagesPage() {
  const { id: factoryId, productId } = useParams();
  const navigate = useNavigate();
  const [base, setBase] = useState<string>('');
  const [stages, setStages] = useState<Stage[]>([]);
  const [idx, setIdx] = useState<number>(0);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const current = stages[idx];

  useEffect(() => {
    (async () => {
      const wapi = (window as any).api;
      let urlBase = '';
      try {
        if (wapi?.storeGet) urlBase = (await wapi.storeGet('apiUrl')) || '';
        if (!urlBase && wapi?.getConfig) {
          const cfg = (await wapi.getConfig()) ?? {};
          urlBase = cfg.apiUrl || cfg.internalApiUrl || '';
        }
      } catch {
        // ignore
      }
      setBase(urlBase);
      if (!urlBase || !productId) return;

      // Prefer new API
      const urlNew = `${urlBase.replace(/\/+$/, '')}/api/stageprogress/product/${productId}`;
      const urlOld = `${urlBase.replace(/\/+$/, '')}/products/${productId}/stages`;

      try {
        const wapiRes = (wapi?.httpRequest ? await wapi.httpRequest({ url: urlNew }) : null);
        if (wapiRes?.ok) {
          const list = JSON.parse(wapiRes.text || '[]');
          setStages(Array.isArray(list) ? list : []);
          return;
        }
      } catch { /* fall back */ }

      try {
        const r = await fetch(urlNew, { headers: { accept: 'application/json' } });
        if (r.ok) {
          const list = await r.json().catch(() => []);
          setStages(Array.isArray(list) ? list : []);
          return;
        }
      } catch { /* fall back */ }

      // Fallback to old endpoint
      try {
        if (wapi?.httpRequest) {
          const resOld = await wapi.httpRequest({ url: urlOld });
          if (resOld?.ok) {
            setStages(JSON.parse(resOld.text));
            return;
          }
        }
        const rOld = await fetch(urlOld, { headers: { accept: 'application/json' } });
        if (rOld.ok) setStages(await rOld.json());
      } catch { /* ignore */ }
    })();
  }, [productId]);

  useEffect(() => {
    // reset form on stage change
    setForm({});
  }, [idx]);

  const canNext = useMemo(() => {
    if (!current) return false;
    return current.parameters.every(p => {
      if (!p.isRequired) return true;
      const v = form[p.name];
      return v !== undefined && v !== null && String(v).trim() !== '';
    });
  }, [current, form]);

  const inputFor = (p: StageParameter) => {
    const commonProps = {
      value: form[p.name] ?? '',
      onChange: (e: any) => setForm(s => ({ ...s, [p.name]: e.target.value })),
      style: { padding: 8, border: '1px solid #ccc', borderRadius: 6, width: '100%' },
      required: p.isRequired,
    } as any;

    switch (p.dataType) {
      case 'date':
        return <input type="date" {...commonProps} />;
      case 'datetime':
        return <input type="datetime-local" {...commonProps} />;
      case 'decimal':
      case 'number':
        return <input type="number" step="any" {...commonProps} />;
      default:
        return <input type="text" {...commonProps} />;
    }
  };

  async function submitCurrent() {
    if (!current || !base || !factoryId || !productId) return;
    setSaving(true);

    // Build payload for completion record (StageRecord)
    const completion = {
      batchNumber: form['BatchNumber'] || '',
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      enteredBy: (window as any).currentUser?.username || 'operator',
    };

    const wapi = (window as any).api;
    const completeUrl = `${base.replace(/\/+$/, '')}/api/stageprogress/complete/${current.id}`;

    let ok = false;
    let nextStage: { id: number; name: string; stageOrder: number } | null = null;

    try {
      if (wapi?.httpRequest) {
        const res = await wapi.httpRequest({
          url: completeUrl,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(completion),
          timeoutMs: 8000,
        });
        ok = !!res?.ok;
        if (ok) {
          const obj = JSON.parse(res.text || '{}');
          nextStage = obj?.nextStage ?? null;
        }
      } else {
        const r = await fetch(completeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(completion),
        });
        ok = r.ok;
        if (ok) {
          const obj = await r.json().catch(() => ({} as any));
          nextStage = obj?.nextStage ?? null;
        }
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      // Fallback: keep old behavior (queue or step forward)
      try {
        if (wapi?.queueStageProgress) {
          await wapi.queueStageProgress({
            factoryId: Number(factoryId),
            productId: Number(productId),
            stageId: current.id,
            parameterValues: form,
            timestamp: new Date().toISOString(),
          });
        } else {
          const raw = localStorage.getItem('factorytrack_stage_queue') || '[]';
          const arr = JSON.parse(raw);
          arr.push({
            factoryId: Number(factoryId),
            productId: Number(productId),
            stageId: current.id,
            parameterValues: form,
            timestamp: new Date().toISOString(),
          });
          localStorage.setItem('factorytrack_stage_queue', JSON.stringify(arr));
        }
      } catch { /* ignore */ }
    }

    setSaving(false);

    // Auto-advance
    if (ok) {
      if (nextStage && stages.length) {
        const byId = stages.findIndex(s => s.id === nextStage!.id);
        if (byId >= 0) {
          setIdx(byId);
          return;
        }
        // try by order field name mismatch (order/stageOrder)
        const byOrder = stages.findIndex(s => (s as any).order === nextStage!.stageOrder || (s as any).stageOrder === nextStage!.stageOrder);
        if (byOrder >= 0) {
          setIdx(byOrder);
          return;
        }
      }
      // Completed
      if (!nextStage) {
        navigate(`/factory/${factoryId}/products`);
        return;
      }
    }

    // Fallback next
    if (idx < stages.length - 1) setIdx(i => i + 1);
    else navigate(`/factory/${factoryId}/products`);
  }

  if (!current) return <div>Loading stages...</div>;

  return (
    <div>
      <h3>Stage {idx + 1} of {stages.length}: {current.name}</h3>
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
        <button disabled={!canNext || saving} onClick={submitCurrent}>{idx < stages.length - 1 ? 'Next' : 'Finish'}</button>
      </div>
    </div>
  );
}
