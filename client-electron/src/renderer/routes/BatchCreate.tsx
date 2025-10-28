import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function BatchCreate() {
  const [factories, setFactories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [factoryId, setFactoryId] = useState<number>();
  const [productId, setProductId] = useState<number>();
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  useEffect(() => { 
    apiClient.get('/api/factories').then(r => setFactories(r.data));
    apiClient.get('/api/products').then(r => setProducts(r.data));
  }, []);

  const create = async () => {
    if (!factoryId || !productId) return;
    const payload = { factoryId, productId, code: code || null };
    try {
      await apiClient.post('/api/batches', payload);
      await (window as any).api?.syncNow?.();
      alert('Batch created');
    } catch {
      const wapi = (window as any).api;
      if (wapi?.queue) {
        await wapi.queue({ type: 'batch_create', payload });
      } else {
        const raw = localStorage.getItem('factorytrack_pending') || '[]';
        const arr = JSON.parse(raw);
        arr.push({ type: 'batch_create', payload });
        localStorage.setItem('factorytrack_pending', JSON.stringify(arr));
      }
      alert('Offline: queued batch creation');
    }
  };

  return (
    <div className="panel">
      <h2>Create New Batch</h2>
      <p>Placeholder for batch creation form</p>
      <button onClick={() => navigate('/workflow')}>Back to Workflow</button>
    </div>
  );
}
