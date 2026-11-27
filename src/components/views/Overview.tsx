import { useStore } from '../../store/store';
import { accountBalance, alerts, goalPlannedRemaining, goalSaved, goalTarget, monthOf, summarize, addMonths } from '../../lib/finance';
import { money, pct, todayISO, uid, round2 } from '../../lib/format';
import { Alert, Button, Progress, Section, Stat } from '../ui/ui';

export default function Overview() {
  const { data, month, update } = useStore();
  const s = summarize(month, data);
  const prev = summarize(addMonths(month, -1), data);
  const al = alerts(month, data);
  const saved = round2(data.goals.reduce((a, g) => a + goalSaved(g, data.transactions), 0));
  const planned = round2(data.goals.filter(g => g.status !== 'done').reduce((a, g) => a + goalPlannedRemaining(g, month) - 0, 0));
  const cash = round2(data.accounts.reduce((a, x) => a + accountBalance(x.id, data), 0));
  const free = round2(cash - saved);
  const delta = prev.expenses ? ((s.expenses - prev.expenses) / prev.expenses) * 100 : null;

  const addSalary = () => update(d => ({
    ...d, transactions: [...d.transactions, {
      id: uid(), type: 'income', description: 'Salario neto', amount: s.salary,
      date: month === monthOf(todayISO()) ? todayISO() : `${month}-01`, categoryId: 'c-salario', accountId: d.accounts[0].id,
    }],
  }));

  // Distribución del ingreso esperado del mes
  const base = Math.max(s.salary + s.extraIncome, 1);
  const parts = [
    { label: 'Gastos fijos', v: s.fixedExpected, c: 'bg-slate-800' },
    { label: 'Aportes a metas (plan)', v: s.planned, c: 'bg-emerald-600' },
    { label: 'Libre para variables', v: Math.max(0, s.leftoverAfterPlan), c: 'bg-slate-300' },
  ];
  const top = [...data.goals].filter(g => g.status !== 'done').sort((a, b) => a.priority - b.priority).slice(0, 3);

  return (
    <div>
      {al.length > 0 && <div className="mb-6 space-y-2">{al.map((a, i) => <Alert key={i} level={a.level}>{a.text}</Alert>)}</div>}

      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        <Stat label="Saldo del mes" value={money(s.balance)} tone={s.balance < 0 ? 'bad' : undefined} sub="ingresos − gastos − aportes" />
        <Stat label="Ingresos recibidos" value={money(s.incomeReceived)} sub={s.salaryReceived ? 'salario registrado' : <button className="underline" onClick={addSalary}>Registrar salario {money(s.salary)}</button>} />
        <Stat label="Gastos acumulados" value={money(s.expenses)} sub={`Fijos ${money(s.fixedActual)} · Variables ${money(s.variableActual)}`} />
        <Stat label="Presupuesto consumido" value={pct(s.consumedPct)} sub={delta === null ? 'sin mes anterior' : `${delta >= 0 ? '+' : ''}${pct(delta)} gastos vs. mes anterior`} tone={s.consumedPct > 100 ? 'bad' : undefined} />
      </div>
      <div className="mt-2 max-w-md"><Progress value={s.consumedPct} /></div>

      <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Stat label="Ahorrado realmente" value={money(saved)} sub="aportes − retiros registrados" tone="good" />
        <Stat label="Planificado (aún no ahorrado)" value={money(planned)} sub="aportes futuros del plan" />
        <Stat label="Dinero en cuentas" value={money(cash)} />
        <Stat label="Realmente disponible" value={money(free)} sub="cuentas − ahorro asignado a metas" tone={free < 0 ? 'bad' : undefined} />
      </div>

      <Section title="Distribución del salario esperado">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          {parts.map(p => <div key={p.label} className={p.c} style={{ width: `${(p.v / base) * 100}%` }} title={p.label} />)}
        </div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
          {parts.map(p => (
            <div key={p.label} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${p.c}`} />
              <span className="text-slate-600">{p.label}</span>
              <span className="ml-auto tabular-nums">{money(p.v)}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Salario neto {money(s.salary)} − fijos {money(s.fixedExpected)} = {money(s.availableAfterFixed)} disponibles tras fijos
          (transporte: {s.workdays} días × {money(data.settings.transportPerDay)}). Ese dinero aún debe cubrir comida, salidas, ahorro y otros variables.
        </p>
        <p className="mt-1 text-xs text-slate-500">Proyección de saldo al cierre del mes: <b className="tabular-nums">{money(s.projectedEnd)}</b></p>
      </Section>

      <Section title="Metas prioritarias">
        <div className="space-y-4">
          {top.map(g => {
            const sv = goalSaved(g, data.transactions); const t = goalTarget(g);
            return (
              <div key={g.id}>
                <div className="flex items-baseline justify-between text-sm">
                  <span>{g.icon} {g.name}</span>
                  <span className="tabular-nums text-slate-500">{money(sv)} / {t ? money(t) : 'sin monto'}</span>
                </div>
                <div className="mt-1.5"><Progress value={t ? (sv / t) * 100 : 0} tone="plain" /></div>
              </div>
            );
          })}
        </div>
      </Section>
      {!s.salaryReceived && <div className="mt-6"><Button variant="ghost" onClick={addSalary}>Registrar salario neto del mes</Button></div>}
    </div>
  );
}
