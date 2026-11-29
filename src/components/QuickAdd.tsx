import { useState } from 'react';
import { useStore } from '../store/store';
import { uid } from '../lib/format';
import type { TxType } from '../types';

/** Hoja inferior para registrar rápido un gasto diario (o ingreso) con una mano. */
export default function QuickAdd({ onClose }: { onClose: () => void }) {
  const { data, update, today } = useStore();
  const [type, setType] = useState<Extract<TxType, 'expense' | 'income'>>('expense');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('c-alim');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState(today);
  const [acc, setAcc] = useState(data.accounts[0]?.id ?? '');

  const cats = data.categories.filter(c => (type === 'income' ? c.kind === 'income' : c.kind !== 'income'));
  const n = parseFloat(amount.replace(',', '.'));
  const valid = n > 0;

  const save = (again: boolean) => {
    if (!valid) return;
    const catName = data.categories.find(c => c.id === cat)?.name ?? '';
    update(d => ({ ...d, transactions: [...d.transactions, { id: uid(), type, description: desc.trim() || catName, amount: n, date, categoryId: cat, accountId: acc }] }));
    if (again) { setAmount(''); setDesc(''); } else onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div className="mx-auto max-h-[92vh] w-full md:max-w-xl overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
        <div className="mb-3 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
          {(['expense', 'income'] as const).map(t => (
            <button key={t} onClick={() => { setType(t); setCat(t === 'income' ? 'c-salario' : 'c-alim'); }} className={`rounded-md py-2 ${type === t ? 'bg-white font-medium shadow-sm' : 'text-slate-500'}`}>{t === 'expense' ? 'Gasto' : 'Ingreso'}</button>
          ))}
        </div>

        <div className="flex items-baseline justify-center gap-2 py-3">
          <span className="text-xl text-slate-400">Bs</span>
          <input autoFocus inputMode="decimal" placeholder="0" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
            className="w-44 bg-transparent text-center text-5xl font-semibold tabular-nums outline-none placeholder:text-slate-300" />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3">
          {cats.map(c => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm ${cat === c.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{c.name}</button>
          ))}
        </div>

        <input placeholder="Descripción (opcional)" value={desc} onChange={e => setDesc(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-3 text-base" />
        <div className="mb-4 grid grid-cols-2 gap-2">
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-3 text-base" />
          <select value={acc} onChange={e => setAcc(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-base">{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>

        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <button disabled={!valid} onClick={() => save(true)} className="rounded-xl border border-slate-300 py-3.5 text-sm font-medium disabled:opacity-40">Guardar y otro</button>
          <button disabled={!valid} onClick={() => save(false)} className="rounded-xl bg-slate-900 py-3.5 text-base font-medium text-white disabled:opacity-40">Guardar</button>
        </div>
      </div>
    </div>
  );
}
