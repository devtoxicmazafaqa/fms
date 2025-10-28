// @ts-ignore
import axios from 'axios';
import { getDb } from './db';

export async function runSync(apiUrl: string) {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM queue ORDER BY id ASC LIMIT 100').all();
  for (const r of rows) {
    const op = { type: r.type as string, payload: JSON.parse(r.payload as string) };
    try {
      if (op.type === 'batch_create') {
        await axios.post(`${apiUrl}/api/batches`, op.payload, await authCfg());
      } else if (op.type === 'batch_start') {
        await axios.post(`${apiUrl}/api/batches/${op.payload.id}/start`, {}, await authCfg());
      } else if (op.type === 'measurement_add') {
        await axios.post(`${apiUrl}/api/measurements`, op.payload, await authCfg());
      }
      db.prepare('DELETE FROM queue WHERE id = ?').run(r.id);
    } catch {
      break; // stop on first failure; retry next time
    }
  }
}

async function authCfg() {
  // In a real app, fetch token from secure storage. For starter, none needed for initial sync until login sets header in renderer.
  return {};
}
