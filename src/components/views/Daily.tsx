import { useStore } from '../../store/store';
import { monthOf, projection } from '../../lib/finance';
import { money } from '../../lib/format';

/** Planilla diaria: gasto variable por día contra el presupuesto diario permitido. */
export default function Daily() {
  const { data, month, today } = useStore();
  const p = projection(month, data, today);
  const kind = (id?: string) => data.categories.find(c => c.id === id)?.kind;
  const perDay = p.N ? p.variableBudget / p.N : 0;
  const days = Array.from({ length: p.N }, (_, i) => {
    const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
    const txs = data.transactions.filter(t => t.date === iso && t.type === 'expense');
    const variable = txs.filter(t => kind(t.categoryId) !== 'fixed').reduce((a, t) => a + t.amount, 0);
    const fixed = txs.filter(t => kind(t.categoryId) === 'fixed').reduce((a, t) => a + t.amount, 0);
    return { iso, d: i + 1, variable, fixed, wd: new Date(`${iso}T00:00`).toLocaleDateString('es', { weekday: 'short' }) };
  });
  let acc = 0;

  return (
    <div>
      <div className="mb-4 rounded-xl bg-white p-4 text-sm">
        <div className="flex justify-between"><span className="text-slate-500">Presupuesto variable del mes</span><b className="tabular-nums">{money(p.variableBudget)}</b></div>
        <div className="mt-1 flex justify-between"><span className="text-slate-500">Equivale a por día</span><b className="tabular-nums">{money(perDay)}</b></div>
        <p className="mt-2 text-xs text-slate-400">Ingreso − fijos − aportes a metas. Toca un día para ver el detalle en Movimientos.</p>
      </div>
      <ul className="overflow-hidden rounded-xl bg-white">
        {days.map(x => {
          acc += x.variable;
          const future = month === monthOf(today) && x.iso > today;
          const over = x.variable > perDay && perDay > 0;
          const accBudget = perDay * x.d;
          const behind = acc > accBudget;
          return (
            <li key={x.iso} className={`flex items-center gap-3 border-b border-slate-100 px-4 py-2.5 last:border-0 ${x.iso === today ? 'bg-emerald-50' : future ? 'opacity-50' : ''}`}>
              <div className="w-12 text-xs text-slate-500"><div className="text-sm font-medium text-slate-800">{String(x.d).padStart(2, '0')}</div>{x.wd}</div>
              <div className="min-w-0 flex-1">
                <div className={`tabular-nums ${over ? 'text-red-600' : ''}`}>{x.variable ? money(x.variable) : <span className="text-slate-300">—</span>}{x.fixed > 0 && <span className="ml-2 text-xs text-slate-400">+ fijo {money(x.fixed)}</span>}</div>
              </div>
              <div className={`text-right text-xs tabular-nums ${behind && !future ? 'text-red-600' : 'text-slate-400'}`}>acum. {money(acc)}</div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-slate-400">Los días en rojo superan el presupuesto diario.</p>
    </div>
  );
}
