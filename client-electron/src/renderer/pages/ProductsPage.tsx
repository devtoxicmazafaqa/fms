import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

type Product = { id: number; name: string; factoryId: number };

export default function ProductsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);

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
      if (!base || !id) return;

      const url = `${base.replace(/\/+$/, '')}/factories/${id}/products`;

      try {
        if (wapi?.httpRequest) {
          const res = await wapi.httpRequest({ url });
          if (res?.ok) {
            setProducts(JSON.parse(res.text));
            return;
          }
        }
        const r = await fetch(url, { method: 'GET', headers: { accept: 'application/json' } });
        if (r.ok) {
          const data = await r.json().catch(() => []);
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch {
        // ignore; leave empty list
      }
    })();
  }, [id]);

  return (
    <div>
      <h3>Factory {id} Products</h3>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {products.map(p => (
          <li key={p.id} style={{ padding: '8px 0', borderBottom: '1px solid #eee', cursor: 'pointer' }}
              onDoubleClick={() => navigate(`/factory/${p.factoryId}/product/${p.id}/stages`)}>
            {p.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
