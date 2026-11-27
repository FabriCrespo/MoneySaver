import { useStore } from '../../store/store';
import { addMonths, monthlyEquivalent, subsExpected } from '../../lib/finance';
import { fmtDate, money, todayISO, uid } from '../../lib/format';
import type { Period, Subscription } from '../../types';
import { Button, Field, Input, NumInput, Select } from '../ui/ui';

function nextAfter(s: Subscription): string {
  const [y, m, d] = s.nextDate.split('-').map(Number);
  if (s.period === 'weekly') return new Date(Date.UTC(y, m - 1, d + 7)).toISOString().slice(0, 10);
  const nm = addMonths(`${y}-${String(m).padStart(2, '0')}`, s.period === 'yearly' ? 12 : 1);
  const last = new Date(+nm.slice(0, 4), +nm.slice(5), 0).getDate();
  return `${nm}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

export default function Subscriptions() {
  const { data, update } = useStore();
  const patch = (id: string, p: Partial<Subscription>) => update(d => ({ ...d, subscriptions: d.subscriptions.map(s => s.id === id ? { ...s, ...p } : s) }));
  const pay = (s: Subscription) => update(d => ({
    ...d,
    transactions: [...d.transactions, { id: uid(), type: 'expense', description: s.name, amount: s.amount, date: todayISO(), categoryId: s.categoryId, accountId: d.accounts[0].id, notes: 'Pago recurrente' }],
    subscriptions: d.subscriptions.map(x => x.id === s.id ? { ...x, nextDate: nextAfter(x) } : x),
  }));
  const add = () => update(d => ({ ...d, subscriptions: [...d.subscriptions, { id: uid(), name: 'Nueva suscripción', amount: 0, period: 'monthly', nextDate: todayISO(), active: true, categoryId: 'c-subs' }] }));
  const cats = data.categories.filter(c => c.kind !== 'income');

  return (
    <div className="space-y-3">
      <div className="flex justify-between rounded-xl bg-white p-4 text-sm"><span className="text-slate-500">Total mensual activo</span><b className="tabular-nums">{money(subsExpected(data.subscriptions))}</b></div>
      {data.subscriptions.map(s => (
        <div key={s.id} className={`rounded-xl bg-white p-4 ${s.active ? '' : 'opacity-50'}`}>
          <div className="flex items-center gap-2">
            <Input value={s.name} onChange={e => patch(s.id, { name: e.target.value })} className="!border-transparent !px-0 font-medium" />
            <label className="flex shrink-0 items-center gap-1 text-xs text-slate-500"><input type="checkbox" className="h-5 w-5" checked={s.active} onChange={e => patch(s.id, { active: e.target.checked })} />Activa</label>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Field label="Importe (Bs)"><NumInput inputMode="decimal" value={s.amount} onChange={amount => patch(s.id, { amount })} /></Field>
            <Field label="Periodicidad"><Select value={s.period} onChange={e => patch(s.id, { period: e.target.value as Period })}><option value="weekly">Semanal</option><option value="monthly">Mensual</option><option value="yearly">Anual</option></Select></Field>
            <Field label="Categoría"><Select value={s.categoryId} onChange={e => patch(s.id, { categoryId: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label={`Próximo cobro · ${fmtDate(s.nextDate)}`}><Input type="date" value={s.nextDate} onChange={e => patch(s.id, { nextDate: e.target.value })} /></Field>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">Equivale a {money(monthlyEquivalent(s))}/mes</span>
            <div className="flex gap-2"><Button variant="ghost" onClick={() => pay(s)}>Registrar pago</Button><Button variant="danger" onClick={() => confirm('¿Eliminar?') && update(d => ({ ...d, subscriptions: d.subscriptions.filter(x => x.id !== s.id) }))}>✕</Button></div>
          </div>
        </div>
      ))}
      <Button variant="ghost" className="w-full" onClick={add}>+ Agregar suscripción</Button>
      <p className="text-xs text-slate-400">"Registrar pago" crea el gasto de hoy y avanza el próximo cobro. El transporte laboral se calcula aparte (Ajustes).</p>
    </div>
  );
}
