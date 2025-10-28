import React, { useEffect, useState } from 'react';
import { apiClient, connectHub } from '../services/api';

export default function Dashboard() {
  const [batches, setBatches] = useState<any[]>([]);
  const [factoryId, setFactoryId] = useState<number|undefined>(undefined);

  useEffect(() => {
    const url = new URL(window.location.href);
    const fid = url.searchParams.get('factoryId');
    if (fid) setFactoryId(parseInt(fid));
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!factoryId) return;
      const r = await apiClient.get(`/api/batches/factory/${factoryId}`);
      setBatches(r.data);
      const hub = await connectHub();
      await hub.invoke('JoinFactoryGroup', factoryId);
      hub.on('batch_created', (b:any) => setBatches(prev => [b, ...prev]));
      hub.on('batch_updated', (b:any) => setBatches(prev => prev.map(x => x.id===b.id?b:x)));
      return () => hub.stop();
    };
    load();
  }, [factoryId]);

  return (
    <div className="panel">
      <h2>{factoryId ? `Factory ${factoryId} Dashboard` : 'Global Dashboard'}</h2>
      <table>
        <thead><tr><th>Code</th><th>Product</th><th>Status</th><th>Start</th><th>End</th></tr></thead>
        <tbody>
          {batches.map(b => <tr key={b.id}><td>{b.code}</td><td>{b.productId}</td><td>{b.status}</td><td>{b.startTime}</td><td>{b.endTime}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}
