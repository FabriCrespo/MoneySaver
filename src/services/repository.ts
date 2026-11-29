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

export class LocalRepository implements Repository {
  async load() { return readLocal(); }
  async save(data: AppData) { writeLocal(data); listener('saved'); }
  async reset() { try { localStorage.removeItem(KEY); } catch { /* noop */ } }
}

let repo: Repository | null = null;
export const getRepository = (): Repository => (repo ??= new LocalRepository());
