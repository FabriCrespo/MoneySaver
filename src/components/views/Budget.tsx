import { useState } from 'react';
import { useStore } from '../../store/store';
import { spentInCategory } from '../../lib/finance';
import { money, pct, uid } from '../../lib/format';
import type { CategoryKind } from '../../types';
import { Button, Input, NumInput, Progress, Section, Select, cell, th } from '../ui/ui';

export default function Budget() {
  const { data, update, month } = useStore();
  const [name, setName] = useState('');
  const cats = data.categories.filter(c => c.kind !== 'income');
  const totalLimit = cats.reduce((a, c) => a + (data.budgets[c.id] ?? 0), 0);
  const totalSpent = cats.reduce((a, c) => a + spentInCategory(data, c.id, month), 0);

  const used = (id: string) => data.transactions.some(t => t.categoryId === id) || data.subscriptions.some(s => s.categoryId === id);
  const patch = (id: string, p: Partial<{ name: string; kind: CategoryKind }>) =>
    update(d => ({ ...d, categories: d.categories.map(c => c.id === id ? { ...c, ...p } : c) }));

  return (
    <div>
      <Section title="Presupuesto mensual por categoría">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Categoría</th><th className={th}>Tipo</th><th className={`${th} w-32`}>Límite (Bs)</th><th className={`${th} text-right`}>Gastado</th><th className={`${th} w-40`}>Uso</th><th /></tr></thead>
            <tbody>
              {cats.map(c => {
                const spent = spentInCategory(data, c.id, month); const lim = data.budgets[c.id] ?? 0; const p = lim ? (spent / lim) * 100 : 0;
                return (
                  <tr key={c.id} className="border-t border-slate-100">
                    <td className={cell}><Input value={c.name} onChange={e => patch(c.id, { name: e.target.value })} className="!border-transparent hover:!border-slate-300" /></td>
                    <td className={cell}><Select value={c.kind} onChange={e => patch(c.id, { kind: e.target.value as CategoryKind })}><option value="fixed">Fijo</option><option value="variable">Variable</option></Select></td>
                    <td className={cell}><NumInput value={lim} onChange={v => update(d => ({ ...d, budgets: { ...d.budgets, [c.id]: v } }))} /></td>
                    <td className={`${cell} text-right tabular-nums`}>{money(spent)}</td>
                    <td className={cell}>{lim ? <><Progress value={p} /><div className="mt-1 text-xs text-slate-500">{pct(p)}</div></> : <span className="text-xs text-slate-400">sin límite</span>}</td>
                    <td className={cell}>{!used(c.id) && <button className="text-red-500" onClick={() => update(d => ({ ...d, categories: d.categories.filter(x => x.id !== c.id) }))}>✕</button>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr className="border-t border-slate-300 font-medium"><td className={cell} colSpan={2}>Total</td><td className={`${cell} tabular-nums`}>{money(totalLimit)}</td><td className={`${cell} text-right tabular-nums`}>{money(totalSpent)}</td><td colSpan={2} /></tr></tfoot>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Alertas al 80% y al superar el límite (se muestran también en Overview). Las categorías con movimientos no se pueden borrar.</p>
        <div className="mt-4 flex max-w-sm gap-2">
          <Input placeholder="Nueva categoría" value={name} onChange={e => setName(e.target.value)} />
          <Button onClick={() => { if (name.trim()) { update(d => ({ ...d, categories: [...d.categories, { id: 'c-' + uid(), name: name.trim(), kind: 'variable' }] })); setName(''); } }}>Agregar</Button>
        </div>
      </Section>
    </div>
  );
}
