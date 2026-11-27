import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppData } from '../types';
import { getRepository, onSync, type SyncState } from '../services/repository';
import { seedData } from '../data/seed';
import { todayISO } from '../lib/format';
import { monthOf } from '../lib/finance';

interface Store {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  month: string;
  setMonth: (m: string) => void;
  reset: () => void;
  sync: SyncState;
  today: string;
}
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [month, setMonth] = useState(monthOf(todayISO()));
  const [sync, setSync] = useState<SyncState>('idle');
  const repo = getRepository();

  useEffect(() => { onSync(setSync); repo.load().then(d => setData(d ?? seedData())); }, []);
  useEffect(() => { if (data) repo.save(data); }, [data]);

  if (!data) return <div className="p-8 text-slate-500">Cargando…</div>;
  const update = (fn: (d: AppData) => AppData) => setData(d => fn(d!));
  const reset = () => { repo.reset().then(() => setData(seedData())); };
  return <Ctx.Provider value={{ data, update, month, setMonth, reset, sync, today: todayISO() }}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider ausente');
  return s;
};
