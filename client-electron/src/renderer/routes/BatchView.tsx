import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { useNavigate, useParams } from 'react-router-dom';

export default function BatchView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [batch, setBatch] = useState<any>(null);
  const [measurements, setMeasurements] = useState<any[]>([]);
  const [temp, setTemp] = useState<string>('');
  const [yieldV, setYieldV] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [stageId, setStageId] = useState<number>(0);

  useEffect(() => {
    if (!id) return;
    apiClient.get(`/api/batches/${id}`).then(r => setBatch(r.data));
    apiClient.get(`/api/measurements/batch/${id}`).then(r => setMeasurements(r.data));
  }, [id]);

  const add = async () => {
    if (!id || !stageId) return;
    const payload = { batchId: parseInt(id), productStageId: stageId, temp: temp?parseFloat(temp):null, finalYield: yieldV?parseFloat(yieldV):null, note };
    try {
      await apiClient.post('/api/measurements', payload);
      const r = await apiClient.get(`/api/measurements/batch/${id}`);
      setMeasurements(r.data);
    } catch {
      const wapi = (window as any).api;
      if (wapi?.queue) {
        await wapi.queue({ type: 'measurement_add', payload });
      } else {
        const raw = localStorage.getItem('factorytrack_pending') || '[]';
        const arr = JSON.parse(raw);
        arr.push({ type: 'measurement_add', payload });
        localStorage.setItem('factorytrack_pending', JSON.stringify(arr));
      }
      alert('Offline: queued measurement');
    }
  };

  return (
    <div className="panel">
      <h2>Batch Details</h2>
      <p>Viewing batch ID: {id}</p>
      <button onClick={() => navigate('/workflow')}>Back to Workflow</button>
      <button onClick={() => navigate(`/audit/${id}`)}>View Audit Log</button>
      {/* ...existing code... */}
      <div className="row">
        <input placeholder="StageId" value={stageId || ''} onChange={e=>setStageId(parseInt(e.target.value || '0'))}/>
        <input placeholder="Temp" value={temp} onChange={e=>setTemp(e.target.value)} />
        <input placeholder="Final Yield" value={yieldV} onChange={e=>setYieldV(e.target.value)} />
        <input placeholder="Note" value={note} onChange={e=>setNote(e.target.value)} />
        <button onClick={add}>Add</button>
      </div>
      <ul className="list">
        {measurements.map(m => <li key={m.id}>{m.timestamp}: stage {m.productStageId} T={m.temp} Y={m.finalYield} {m.note}</li>)}
      </ul>
    </div>
  );
}