import type { AppData } from '../types';

/**
 * Capa de persistencia. La UI solo conoce esta interfaz.
 * - ApiRepository: guarda en data/db.json vía /api/db (la BDD real), con caché en localStorage.
 * - Para Supabase: implementar otra clase (ver supabase/schema.sql) y devolverla en getRepository().
 */
export interface Repository {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  reset(): Promise<void>;
}

const KEY = 'moneysaver:v2';
const readLocal = (): AppData | null => { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch { return null; } };
const writeLocal = (d: AppData) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* noop */ } };

export type SyncState = 'idle' | 'saving' | 'saved' | 'offline';
let listener: (s: SyncState) => void = () => {};
export const onSync = (f: (s: SyncState) => void) => { listener = f; };

export class ApiRepository implements Repository {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private latest: AppData | null = null;

  async load() {
    try {
      const r = await fetch('/api/db', { cache: 'no-store' });
      if (r.ok) {
        const remote = (await r.json()) as AppData | null;
        if (remote) { writeLocal(remote); return remote; }
        // El servidor aún no tiene archivo: si hay datos locales previos, se migran.
        const local = readLocal();
        if (local) { await this.flush(local); return local; }
        return null;
      }
    } catch { /* sin servidor */ }
    listener('offline');
    return readLocal();
  }

  save(data: AppData): Promise<void> {
    writeLocal(data);
    this.latest = data;
    listener('saving');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.latest) this.flush(this.latest); }, 400);
    return Promise.resolve();
  }

  private async flush(data: AppData) {
    try {
      const r = await fetch('/api/db', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      listener(r.ok ? 'saved' : 'offline');
    } catch { listener('offline'); }
  }

  async reset() {
    try { localStorage.removeItem(KEY); } catch { /* noop */ }
    this.latest = null; clearTimeout(this.timer);
  }
}

let repo: Repository | null = null;
export const getRepository = (): Repository => (repo ??= new ApiRepository());
