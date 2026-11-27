import type { AppData } from '../types';

/**
 * Capa de persistencia. La UI solo conoce esta interfaz.
 * Hoy: localStorage. Para Supabase, implementar `SupabaseRepository`
 * (ver supabase/schema.sql) y devolverlo en `getRepository()`.
 */
export interface Repository {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  reset(): Promise<void>;
}

const KEY = 'moneysaver:v2';

export class LocalRepository implements Repository {
  async load() {
    try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as AppData) : null; } catch { return null; }
  }
  async save(data: AppData) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* sin espacio / modo privado */ } }
  async reset() { try { localStorage.removeItem(KEY); } catch { /* noop */ } }
}

// export class SupabaseRepository implements Repository { ... }  // TODO: createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY)

let repo: Repository | null = null;
export const getRepository = (): Repository => (repo ??= new LocalRepository());
