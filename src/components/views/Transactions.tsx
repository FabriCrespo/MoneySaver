import { useState } from 'react';
import { useStore } from '../../store/store';
import { monthOf } from '../../lib/finance';
import { fmtDate, money, todayISO, uid } from '../../lib/format';
import type { Transaction, TxType } from '../../types';
import { Button, Field, Input, NumInput, Section, Select, cell, th } from '../ui/ui';

const TYPES: Record<TxType, string> = {
  expense: 'Gasto', income: 'Ingreso', transfer: 'Transferencia', goal_contribution: 'Aporte a meta', goal_withdrawal: 'Retiro de meta',
};

export default function Transactions() {
  const { data, update, month } = useStore();
  const blank = (): Transaction => ({ id: '', type: 'expense', description: '', amount: 0, date: todayISO(), accountId: data.accounts[0]?.id ?? '', categoryId: 'c-alim' });
  const [f, setF] = useState<Transaction>(blank());
  const [typeFilter, setTypeFilter] = useState('');
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const [err, setErr] = useState('');

  const set = (p: Partial<Transaction>) => setF(x => ({ ...x, ...p }));
  const changeType = (type: TxType) => set({
    type,
    categoryId: type === 'income' ? 'c-salario' : type === 'expense' ? 'c-alim' : undefined,
    goalId: type.startsWith('goal') ? data.goals[0]?.id : undefined,
    toAccountId: type === 'transfer' ? data.accounts.find(a => a.id !== f.accountId)?.id : undefined,
  });

  const submit = () => {
    if (!(f.amount > 0)) return setErr('El importe debe ser mayor a 0.');
    if (!f.description.trim()) return setErr('Agrega una descripción.');
    if (f.type === 'transfer' && (!f.toAccountId || f.toAccountId === f.accountId)) return setErr('Elige una cuenta destino distinta.');
    setErr('');
    const tx = { ...f, id: f.id || uid() };
    update(d => ({ ...d, transactions: f.id ? d.transactions.map(t => t.id === f.id ? tx : t) : [...d.transactions, tx] }));
    setF({ ...blank(), type: f.type, categoryId: f.categoryId, goalId: f.goalId, accountId: f.accountId, toAccountId: f.toAccountId });
  };
  const del = (id: string) => confirm('¿Eliminar movimiento?') && update(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== id) }));

  const cats = data.categories.filter(c => (f.type === 'income' ? c.kind === 'income' : c.kind !== 'income'));
  const rows = data.transactions
    .filter(t => (all || monthOf(t.date) === month) && (!typeFilter || t.type === typeFilter) && (!q || t.description.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date));
  const name = (list: { id: string; name: string }[], id?: string) => list.find(x => x.id === id)?.name ?? '';

  return (
    <div>
      <Section title={f.id ? 'Editar movimiento' : 'Nuevo movimiento'}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Field label="Tipo"><Select value={f.type} onChange={e => changeType(e.target.value as TxType)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          <Field label="Importe (Bs)"><NumInput value={f.amount} onChange={amount => set({ amount })} /></Field>
          <Field label="Fecha"><Input type="date" value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
          <Field label={f.type === 'transfer' ? 'Cuenta origen' : 'Cuenta'}>
            <Select value={f.accountId} onChange={e => set({ accountId: e.target.value })}>{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
          </Field>
          <Field label="Descripción" className="col-span-2"><Input value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
          {(f.type === 'income' || f.type === 'expense') && (
            <Field label="Categoría"><Select value={f.categoryId} onChange={e => set({ categoryId: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          )}
          {f.type === 'transfer' && (
            <Field label="Cuenta destino"><Select value={f.toAccountId ?? ''} onChange={e => set({ toAccountId: e.target.value })}>{data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
          )}
          {f.type.startsWith('goal') && (
            <Field label="Meta"><Select value={f.goalId} onChange={e => set({ goalId: e.target.value })}>{data.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
          )}
          <Field label="Notas (opcional)" className="col-span-2"><Input value={f.notes ?? ''} onChange={e => set({ notes: e.target.value })} /></Field>
        </div>
        {(f.type === 'transfer' || f.type.startsWith('goal')) && (
          <p className="mt-2 text-xs text-slate-500">
            {f.type === 'transfer' ? 'Se registra una sola vez y mueve saldo entre cuentas; no es gasto.' : 'Es una reasignación de dinero: no cuenta como gasto de consumo y el dinero sigue en la cuenta, reservado para la meta.'}
          </p>
        )}
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        <div className="mt-3 flex gap-2">
          <Button onClick={submit}>{f.id ? 'Guardar cambios' : 'Agregar'}</Button>
          {f.id && <Button variant="ghost" onClick={() => setF(blank())}>Cancelar</Button>}
        </div>
      </Section>

      <Section title="Movimientos" action={
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} className="!w-36" />
          <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="!w-40"><option value="">Todos los tipos</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <label className="flex items-center gap-1 text-xs text-slate-500"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} />Todos los meses</label>
        </div>}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Fecha</th><th className={th}>Descripción</th><th className={th}>Tipo</th><th className={th}>Categoría / Meta</th><th className={th}>Cuenta</th><th className={`${th} text-right`}>Importe</th><th /></tr></thead>
            <tbody>
              {rows.map(t => {
                const out = t.type === 'expense' || t.type === 'goal_contribution';
                return (
                  <tr key={t.id} className="border-t border-slate-100">
                    <td className={`${cell} whitespace-nowrap`}>{fmtDate(t.date)}</td>
                    <td className={cell}>{t.description}{t.notes && <div className="text-xs text-slate-400">{t.notes}</div>}</td>
                    <td className={`${cell} text-slate-500`}>{TYPES[t.type]}</td>
                    <td className={`${cell} text-slate-500`}>{t.goalId ? name(data.goals, t.goalId) : name(data.categories, t.categoryId)}</td>
                    <td className={`${cell} text-slate-500`}>{name(data.accounts, t.accountId)}{t.toAccountId && ` → ${name(data.accounts, t.toAccountId)}`}</td>
                    <td className={`${cell} text-right tabular-nums ${t.type === 'income' ? 'text-emerald-700' : ''}`}>{t.type === 'income' ? '+' : out ? '-' : ''}{money(t.amount).replace('-', '')}</td>
                    <td className={`${cell} whitespace-nowrap text-right`}>
                      <button className="text-slate-500 hover:text-slate-900" onClick={() => { setF(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Editar</button>
                      <button className="ml-3 text-red-500 hover:text-red-700" onClick={() => del(t.id)}>Eliminar</button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={7} className="py-8 text-center text-sm text-slate-400">Sin movimientos.</td></tr>}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
