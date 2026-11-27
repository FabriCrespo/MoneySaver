import { useState } from 'react';
import { useStore } from '../../store/store';
import { spentInCategory } from '../../lib/finance';
import { money, pct, uid } from '../../lib/format';
import type { CategoryKind } from '../../types';
import { Button, Input, NumInput, Progress, Select } from '../ui/ui';

export default function Budget() {
  const { data, update, month } = useStore();
  const [name, setName] = useState('');
  const cats = data.categories.filter(c => c.kind !== 'income');
  const totalLimit = cats.reduce((a, c) => a + (data.budgets[c.id] ?? 0), 0);
  const totalSpent = cats.reduce((a, c) => a + spentInCategory(data, c.id, month), 0);
  const used = (id: string) => data.transactions.some(t => t.categoryId === id) || data.subscriptions.some(s => s.categoryId === id);
  const patch = (id: string, p: Partial<{ name: string; kind: CategoryKind }>) => update(d => ({ ...d, categories: d.categories.map(c => c.id === id ? { ...c, ...p } : c) }));

  return (
    <div className="space-y-3">
      <div className="flex justify-between rounded-xl bg-white p-4 text-sm"><span className="text-slate-500">Gastado / límites</span><b className="tabular-nums">{money(totalSpent)} / {money(totalLimit)}</b></div>
      {cats.map(c => {
        const spent = spentInCategory(data, c.id, month); const lim = data.budgets[c.id] ?? 0; const p = lim ? (spent / lim) * 100 : 0;
        return (
          <div key={c.id} className="rounded-xl bg-white p-4">
            <div className="flex items-center gap-2">
              <Input value={c.name} onChange={e => patch(c.id, { name: e.target.value })} className="!border-transparent !px-0 font-medium" />
              {!used(c.id) && <button className="px-2 text-red-500" onClick={() => update(d => ({ ...d, categories: d.categories.filter(x => x.id !== c.id) }))}>✕</button>}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Select value={c.kind} onChange={e => patch(c.id, { kind: e.target.value as CategoryKind })}><option value="fixed">Fijo</option><option value="variable">Variable</option></Select>
              <NumInput inputMode="decimal" placeholder="Límite" value={lim} onChange={v => update(d => ({ ...d, budgets: { ...d.budgets, [c.id]: v } }))} />
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Gastado {money(spent)}</span><span>{lim ? pct(p) : 'sin límite'}</span></div>
            {lim > 0 && <div className="mt-1"><Progress value={p} /></div>}
          </div>
        );
      })}
      <div className="flex gap-2">
        <Input placeholder="Nueva categoría" value={name} onChange={e => setName(e.target.value)} />
        <Button onClick={() => { if (name.trim()) { update(d => ({ ...d, categories: [...d.categories, { id: 'c-' + uid(), name: name.trim(), kind: 'variable' }] })); setName(''); } }}>Agregar</Button>
      </div>
      <p className="text-xs text-slate-400">Alertas al 80% y al superar el límite. Las categorías con movimientos no se pueden borrar.</p>
    </div>
  );
}
