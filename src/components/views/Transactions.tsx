import { useState } from 'react';
import { useStore } from '../../store/store';
import { monthOf } from '../../lib/finance';
import { fmtDate, money, todayISO, uid } from '../../lib/format';
import type { Transaction, TxType } from '../../types';
import { Button, Field, Input, NumInput, Select } from '../ui/ui';

const TYPES: Record<TxType, string> = {
  expense: 'Gasto', income: 'Ingreso', transfer: 'Transferencia', goal_contribution: 'Aporte a meta', goal_withdrawal: 'Retiro de meta',
};

export default function Transactions() {
  const { data, update, month } = useStore();
  const blank = (): Transaction => ({ id: '', type: 'expense', description: '', amount: 0, date: todayISO(), accountId: data.accounts[0]?.id ?? '', categoryId: 'c-alim' });
  const [f, setF] = useState<Transaction | null>(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  const set = (p: Partial<Transaction>) => setF(x => (x ? { ...x, ...p } : x));
  const changeType = (type: TxType) => f && set({
    type,
    categoryId: type === 'income' ? 'c-salario' : type === 'expense' ? 'c-alim' : undefined,
    goalId: type.startsWith('goal') ? data.goals[0]?.id : undefined,
    toAccountId: type === 'transfer' ? data.accounts.find(a => a.id !== f.accountId)?.id : undefined,
  });

  const submit = () => {
    if (!f) return;
    if (!(f.amount > 0)) return setErr('El importe debe ser mayor a 0.');
    if (!f.description.trim()) return setErr('Agrega una descripción.');
    if (f.type === 'transfer' && (!f.toAccountId || f.toAccountId === f.accountId)) return setErr('Elige una cuenta destino distinta.');
    setErr('');
    const tx = { ...f, id: f.id || uid() };
    update(d => ({ ...d, transactions: f.id ? d.transactions.map(t => t.id === f.id ? tx : t) : [...d.transactions, tx] }));
    setF(null);
  };
  const del = (id: string) => confirm('¿Eliminar movimiento?') && (update(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== id) })), setF(null));

  const cats = f ? data.categories.filter(c => (f.type === 'income' ? c.kind === 'income' : c.kind !== 'income')) : [];
  const rows = data.transactions
    .filter(t => monthOf(t.date) === month && (!typeFilter || t.type === typeFilter) && (!q || t.description.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date));
  const groups = rows.reduce<Record<string, Transaction[]>>((a, t) => ((a[t.date] ??= []).push(t), a), {});
  const name = (list: { id: string; name: string }[], id?: string) => list.find(x => x.id === id)?.name ?? '';

  if (f) return (
    <div className="space-y-3 rounded-2xl bg-white p-4">
      <h2 className="font-medium">{f.id ? 'Editar movimiento' : 'Nuevo movimiento'}</h2>
      <Field label="Tipo"><Select value={f.type} onChange={e => changeType(e.target.value as TxType)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
      <Field label="Importe (Bs)"><NumInput inputMode="decimal" value={f.amount} onChange={amount => set({ amount })} /></Field>
      <Field label="Descripción"><Input value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
      <Field label="Fecha"><Input type="date" value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
      <Field label={f.type === 'transfer' ? 'Cuenta origen' : 'Cuenta'}><Select value={f.accountId} onChange={e => set({ accountId: e.target.value })}>{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
      {(f.type === 'income' || f.type === 'expense') && <Field label="Categoría"><Select value={f.categoryId} onChange={e => set({ categoryId: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>}
      {f.type === 'transfer' && <Field label="Cuenta destino"><Select value={f.toAccountId ?? ''} onChange={e => set({ toAccountId: e.target.value })}>{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>}
      {f.type.startsWith('goal') && <Field label="Meta"><Select value={f.goalId} onChange={e => set({ goalId: e.target.value })}>{data.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>}
      <Field label="Notas (opcional)"><Input value={f.notes ?? ''} onChange={e => set({ notes: e.target.value })} /></Field>
      {(f.type === 'transfer' || f.type.startsWith('goal')) && <p className="text-xs text-slate-500">{f.type === 'transfer' ? 'Se registra una sola vez; no es gasto.' : 'Reasignación de dinero: no es gasto de consumo; el dinero sigue en la cuenta, reservado para la meta.'}</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex gap-2"><Button onClick={submit}>Guardar</Button><Button variant="ghost" onClick={() => setF(null)}>Cancelar</Button>{f.id && <Button variant="danger" className="ml-auto" onClick={() => del(f.id)}>Eliminar</Button>}</div>
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex gap-2">
        <Input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} />
        <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="!w-36"><option value="">Todos</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      </div>
      <Button variant="ghost" className="mb-4 w-full" onClick={() => setF(blank())}>+ Movimiento completo (transferencia, aporte…)</Button>

      {Object.entries(groups).map(([date, list]) => {
        const total = list.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
        return (
          <section key={date} className="mb-4">
            <div className="mb-1 flex justify-between px-1 text-xs text-slate-500"><span>{fmtDate(date)}</span>{total > 0 && <span className="tabular-nums">Gastado {money(total)}</span>}</div>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-white">
              {list.map(t => {
                const out = t.type === 'expense';
                return (
                  <li key={t.id}><button className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" onClick={() => setF(t)}>
                    <div className="min-w-0"><div className="truncate text-sm">{t.description}</div>
                      <div className="truncate text-xs text-slate-400">{TYPES[t.type]} · {t.goalId ? name(data.goals, t.goalId) : name(data.categories, t.categoryId)} · {name(data.accounts, t.accountId)}{t.toAccountId && ` → ${name(data.accounts, t.toAccountId)}`}</div></div>
                    <div className={`shrink-0 text-sm tabular-nums ${t.type === 'income' ? 'text-emerald-700' : ''}`}>{t.type === 'income' ? '+' : out ? '-' : ''}{money(t.amount).replace('-', '')}</div>
                  </button></li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!rows.length && <p className="py-12 text-center text-sm text-slate-400">Sin movimientos este mes. Toca + para agregar.</p>}
    </div>
  );
}
