import { useStore } from '../../store/store';
import { addMonths, monthlyEquivalent, subsExpected } from '../../lib/finance';
import { fmtDate, money, todayISO, uid } from '../../lib/format';
import type { Period, Subscription } from '../../types';
import { Button, Input, NumInput, Section, Select, cell, th } from '../ui/ui';

function nextAfter(s: Subscription): string {
  const [y, m, d] = s.nextDate.split('-').map(Number);
  if (s.period === 'weekly') { const t = new Date(Date.UTC(y, m - 1, d + 7)); return t.toISOString().slice(0, 10); }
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
  const fixedCats = data.categories.filter(c => c.kind !== 'income');
  const total = subsExpected(data.subscriptions);

  return (
    <Section title="Pagos recurrentes" action={<Button variant="ghost" onClick={add}>+ Agregar</Button>}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className={th}>Nombre</th><th className={th}>Importe</th><th className={th}>Periodicidad</th><th className={th}>Categoría</th><th className={th}>Próximo cobro</th><th className={`${th} text-right`}>Mensual</th><th className={th}>Activa</th><th /></tr></thead>
          <tbody>
            {data.subscriptions.map(s => (
              <tr key={s.id} className={`border-t border-slate-100 ${s.active ? '' : 'opacity-50'}`}>
                <td className={cell}><Input value={s.name} onChange={e => patch(s.id, { name: e.target.value })} /></td>
                <td className={`${cell} w-28`}><NumInput value={s.amount} onChange={amount => patch(s.id, { amount })} /></td>
                <td className={cell}><Select value={s.period} onChange={e => patch(s.id, { period: e.target.value as Period })}><option value="weekly">Semanal</option><option value="monthly">Mensual</option><option value="yearly">Anual</option></Select></td>
                <td className={cell}><Select value={s.categoryId} onChange={e => patch(s.id, { categoryId: e.target.value })}>{fixedCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></td>
                <td className={cell}><Input type="date" value={s.nextDate} onChange={e => patch(s.id, { nextDate: e.target.value })} /><div className="mt-0.5 text-xs text-slate-400">{fmtDate(s.nextDate)}</div></td>
                <td className={`${cell} text-right tabular-nums`}>{money(monthlyEquivalent(s))}</td>
                <td className={cell}><input type="checkbox" checked={s.active} onChange={e => patch(s.id, { active: e.target.checked })} /></td>
                <td className={`${cell} whitespace-nowrap`}>
                  <button className="text-slate-600 hover:text-slate-900" onClick={() => pay(s)}>Registrar pago</button>
                  <button className="ml-3 text-red-500" onClick={() => confirm('¿Eliminar?') && update(d => ({ ...d, subscriptions: d.subscriptions.filter(x => x.id !== s.id) }))}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t border-slate-300 font-medium"><td className={cell} colSpan={5}>Total mensual activo</td><td className={`${cell} text-right tabular-nums`}>{money(total)}</td><td colSpan={2} /></tr></tfoot>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">"Registrar pago" crea el gasto de hoy en la cuenta principal y avanza el próximo cobro. El transporte laboral se calcula aparte según los días laborales (Settings).</p>
    </Section>
  );
}
