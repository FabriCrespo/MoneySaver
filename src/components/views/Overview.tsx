import { useStore } from '../../store/store';
import { accountBalance, addMonths, alerts, goalPlannedRemaining, goalSaved, goalTarget, monthOf, projection, summarize } from '../../lib/finance';
import { money, pct, round2, uid } from '../../lib/format';
import { Alert, Progress } from '../ui/ui';

const Row = ({ l, v, sub, tone }: { l: string; v: string; sub?: string; tone?: 'bad' | 'good' }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-2.5 last:border-0">
    <div><div className="text-sm">{l}</div>{sub && <div className="text-xs text-slate-400">{sub}</div>}</div>
    <div className={`text-base font-medium tabular-nums ${tone === 'bad' ? 'text-red-600' : tone === 'good' ? 'text-emerald-700' : ''}`}>{v}</div>
  </div>
);

export default function Overview() {
  const { data, month, update, today } = useStore();
  const s = summarize(month, data);
  const p = projection(month, data, today);
  const prev = summarize(addMonths(month, -1), data);
  const al = alerts(month, data);
  const isCur = month === monthOf(today);
  const saved = round2(data.goals.reduce((a, g) => a + goalSaved(g, data.transactions), 0));
  const planned = round2(data.goals.filter(g => g.status !== 'done').reduce((a, g) => a + goalPlannedRemaining(g, month), 0));
  const cash = round2(data.accounts.reduce((a, x) => a + accountBalance(x.id, data), 0));
  const delta = prev.expenses ? ((s.expenses - prev.expenses) / prev.expenses) * 100 : null;
  const top = [...data.goals].filter(g => g.status !== 'done').sort((a, b) => a.priority - b.priority).slice(0, 3);

  const addSalary = () => update(d => ({ ...d, transactions: [...d.transactions, {
    id: uid(), type: 'income', description: 'Salario neto', amount: s.salary, date: isCur ? today : `${month}-01`, categoryId: 'c-salario', accountId: d.accounts[0].id }] }));

  const base = Math.max(p.income, 1);
  const parts = [
    { l: 'Fijos', v: p.fixed, c: 'bg-[#257de0]' }, { l: 'Aportes', v: p.planned, c: 'bg-[#00b894]' },
    { l: 'Variables', v: Math.max(0, p.variableBudget), c: 'bg-[#f47230]' },
  ];
  const onTrack = p.gap >= 0;

  return (
    <div className="space-y-5">
      {al.length > 0 && <div className="space-y-2">{al.map((a, i) => <Alert key={i} level={a.level}>{a.text}</Alert>)}</div>}

      {isCur && (
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 p-6 text-white shadow-lg">
          <div className="text-xs text-slate-400">Puedes gastar hoy</div>
          <div className={`mt-1 text-4xl font-semibold tabular-nums ${p.leftToday < 0 ? 'text-red-400' : ''}`}>{money(Math.max(p.leftToday, 0))}</div>
          <div className="mt-1 text-xs text-slate-400">
            Hoy llevas {money(p.spentToday)} de {money(Math.max(p.allowanceToday, 0))} · {p.daysLeft} días restantes
          </div>
        </section>
      )}

      <section className="card rounded-3xl bg-white p-5">
        <div className="text-xs text-slate-500">Ahorro proyectado a fin de mes</div>
        <div className={`mt-1 text-3xl font-semibold tabular-nums ${p.projectedSavings < 0 ? 'text-red-600' : ''}`}>{money(p.projectedSavings)}</div>
        <div className={`mt-1 text-sm ${onTrack ? 'text-emerald-700' : 'text-red-600'}`}>
          {onTrack ? `${money(p.gap)} sobre tu meta de aportes (${money(p.planned)})` : `${money(-p.gap)} por debajo de tu meta de aportes (${money(p.planned)})`}
        </div>
        <p className="mt-2 text-xs text-slate-400">Al ritmo actual de {money(p.avgDaily)}/día en gastos variables (día {p.t} de {p.N}) llegarías a {money(p.projectedVariable)} de gasto variable. Cada gasto que registras ajusta esta proyección.</p>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">{parts.map(x => <div key={x.l} className={x.c} style={{ width: `${(x.v / base) * 100}%` }} />)}</div>
        <div className="mt-2 flex justify-between text-xs text-slate-500">{parts.map(x => <span key={x.l}><i className={`mr-1 inline-block h-2 w-2 rounded-full ${x.c}`} />{x.l} {money(x.v)}</span>)}</div>
      </section>

      <section className="card rounded-3xl bg-white px-5 py-2">
        <Row l="Saldo del mes" v={money(s.balance)} sub="ingresos − gastos − aportes" tone={s.balance < 0 ? 'bad' : undefined} />
        <Row l="Ingresos recibidos" v={money(s.incomeReceived)} sub={s.salaryReceived ? undefined : `Falta registrar salario ${money(s.salary)}`} />
        <Row l="Gastos acumulados" v={money(s.expenses)} sub={`Fijos ${money(s.fixedActual)} · Variables ${money(s.variableActual)}`} />
        <Row l="Presupuesto consumido" v={pct(s.consumedPct)} sub={delta === null ? undefined : `${delta >= 0 ? '+' : ''}${pct(delta)} gasto vs. mes anterior`} tone={s.consumedPct > 100 ? 'bad' : undefined} />
        {!s.salaryReceived && <button onClick={addSalary} className="my-3 w-full rounded-lg border border-slate-300 py-2.5 text-sm">Registrar salario neto {money(s.salary)}</button>}
      </section>

      <section className="card rounded-3xl bg-white px-5 py-2">
        <Row l="Ahorrado realmente" v={money(saved)} tone="good" sub="aportes − retiros registrados" />
        <Row l="Planificado (aún no ahorrado)" v={money(planned)} />
        <Row l="Dinero en cuentas" v={money(cash)} />
        <Row l="Realmente disponible" v={money(round2(cash - saved))} sub="cuentas − ahorro asignado a metas" tone={cash - saved < 0 ? 'bad' : undefined} />
      </section>

      <section className="space-y-4 rounded-2xl bg-white p-5">
        <div className="text-xs text-slate-500">Metas prioritarias</div>
        {top.map(g => { const sv = goalSaved(g, data.transactions); const t = goalTarget(g); return (
          <div key={g.id}>
            <div className="flex justify-between text-sm"><span>{g.icon} {g.name}</span><span className="tabular-nums text-slate-500">{t ? pct((sv / t) * 100) : '—'}</span></div>
            <div className="mt-1.5"><Progress value={t ? (sv / t) * 100 : 0} tone="plain" /></div>
            <div className="mt-1 text-xs text-slate-400">{money(sv)} / {t ? money(t) : 'sin monto'}</div>
          </div>
        ); })}
      </section>
    </div>
  );
}
